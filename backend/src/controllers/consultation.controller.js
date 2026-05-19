import { generateLiveKitToken } from '../services/livekit.service.js';
import { supabase } from '../services/supabase.service.js';

export const getSlots = async (req, res, next) => {
  try {
    const { consultantId, date } = req.query;

    let query = supabase
      .from('consultation_slots')
      .select('*, consultant:profiles!consultant_id(first_name, last_name, role)')
      .eq('is_booked', false);

    if (consultantId) query = query.eq('consultant_id', consultantId);
    if (date) query = query.gte('start_time', `${date}T00:00:00Z`).lte('start_time', `${date}T23:59:59Z`);

    const { data, error } = await query.order('start_time', { ascending: true });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const bookConsultation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { slotId, notes } = req.body;

    // 1. Get slot details and check if available
    const { data: slot, error: slotError } = await supabase
      .from('consultation_slots')
      .select('*')
      .eq('id', slotId)
      .single();

    if (slotError || !slot || slot.is_booked) {
      return res.status(400).json({ success: false, message: 'Slot unavailable' });
    }

    // 2. Create booking
    const { data: booking, error: bookingError } = await supabase
      .from('consultations')
      .insert([
        {
          patient_id: userId,
          consultant_id: slot.consultant_id,
          slot_id: slotId,
          start_time: slot.start_time,
          end_time: slot.end_time,
          notes,
          status: 'scheduled',
        },
      ])
      .select()
      .single();

    if (bookingError) return next(bookingError);

    // 3. Mark slot as booked
    await supabase
      .from('consultation_slots')
      .update({ is_booked: true })
      .eq('id', slotId);

    res.status(201).json({
      success: true,
      message: 'Consultation booked successfully',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export const joinSession = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { consultationId } = req.params;

    // 1. Verify consultation and user participation
    const { data: consultation, error } = await supabase
      .from('consultations')
      .select('*')
      .eq('id', consultationId)
      .single();

    if (error || !consultation) {
      return res.status(404).json({ success: false, message: 'Consultation not found' });
    }

    // Fetch user's profile to check if they have clinical roles
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    const isClinicalSpecialist = profile && ['admin', 'super_admin', 'doctor', 'nutritionist'].includes(profile.role);
    const isPatient = consultation.patient_id === userId;
    const isAssignedConsultant = consultation.consultant_id === userId;

    console.log('🔍 [JOIN SESSION DEBUG]:', {
      userId,
      patientId: consultation.patient_id,
      consultantId: consultation.consultant_id,
      profileRole: profile?.role,
      isClinicalSpecialist,
      isPatient,
      isAssignedConsultant
    });

    if (!isPatient && !isAssignedConsultant && !isClinicalSpecialist) {
      return res.status(403).json({ success: false, message: 'Unauthorized to join this session' });
    }

    // 2. Generate LiveKit Token
    const roomName = `consultation_${consultationId}`;
    const identity = userId;
    const { token, url } = await generateLiveKitToken(roomName, identity, { 
      role: isPatient ? 'patient' : 'consultant' 
    });

    res.status(200).json({
      success: true,
      data: {
        token,
        room_name: roomName,
        identity,
        url,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyConsultations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // 1. Fetch user role to determine clinical scoping
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    let query = supabase.from('consultations');

    if (profile.role === 'patient') {
      // Patient queries bookings they scheduled
      query = query
        .select(`
          *,
          consultant:profiles!consultant_id(first_name, last_name, role)
        `)
        .eq('patient_id', userId);
    } else {
      // Nutritionists/Doctors query bookings assigned to them
      query = query
        .select(`
          *,
          profiles:profiles!patient_id(first_name, last_name, email, phone)
        `)
        .eq('consultant_id', userId);
    }

    const { data, error } = await query.order('start_time', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};
