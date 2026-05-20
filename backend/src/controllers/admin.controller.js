import { supabaseAdmin, supabase } from '../services/supabase.service.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    let patientsQuery = supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'patient');
    let subsQuery = supabaseAdmin.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'active');
    let reportsQuery = supabaseAdmin.from('blood_reports').select('*', { count: 'exact', head: true }).eq('status', 'pending');
    let consultationsQuery = supabaseAdmin.from('consultations').select('*', { count: 'exact', head: true });

    if (startDate && endDate) {
      patientsQuery = patientsQuery.gte('created_at', startDate).lte('created_at', endDate);
      subsQuery = subsQuery.gte('created_at', startDate).lte('created_at', endDate);
      reportsQuery = reportsQuery.gte('created_at', startDate).lte('created_at', endDate);
      consultationsQuery = consultationsQuery.gte('created_at', startDate).lte('created_at', endDate);
    }

    const [
      { count: patients },
      { count: subscriptions },
      { count: reports },
      { count: bookings }
    ] = await Promise.all([
      patientsQuery,
      subsQuery,
      reportsQuery,
      consultationsQuery
    ]);

    res.status(200).json({
      success: true,
      data: {
        patients: patients || 0,
        reports: reports || 0,
        bookings: bookings || 0,
        predictions: subscriptions || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllPatients = async (req, res, next) => {
  try {
    const { search } = req.query;
    let query = supabaseAdmin
      .from('profiles')
      .select('*, health_score_logs(overall_index)')
      .eq('role', 'patient')
      .order('created_at', { ascending: false });

    if (search) {
      query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    const { data, error } = await query.limit(search ? 50 : 200);

    if (error) return next(error);

    // Map to include latest score
    const patients = data.map(p => ({
      ...p,
      latest_score: p.health_score_logs?.[0]?.overall_index || null
    }));

    res.status(200).json({
      success: true,
      data: patients,
    });
  } catch (error) {
    next(error);
  }
};

export const createPatient = async (req, res, next) => {
  try {
    const { first_name, last_name, email, phone } = req.body;
    
    // 1. Create user in Supabase Auth
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { first_name, last_name },
      password: Math.random().toString(36).slice(-10) // Generate temporary password
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        return res.status(400).json({ success: false, message: 'User with this email already exists' });
      }
      return next(authError);
    }

    // 2. Profile is automatically created by the DB trigger on_auth_user_created
    // But we might want to update it with additional info if needed
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ first_name, last_name, phone, role: 'patient' })
      .eq('id', authUser.user.id)
      .select()
      .single();

    if (profileError) return next(profileError);

    res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

export const getAllConsultants = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .in('role', ['doctor', 'nutritionist', 'trainer', 'lifestyle', 'admin'])
      .order('created_at', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

export const createConsultant = async (req, res, next) => {
  try {
    const { first_name, last_name, email, phone, role, password } = req.body;

    const allowedRoles = ['doctor', 'nutritionist', 'trainer', 'lifestyle', 'admin'];
    if (!role || !allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid or unsupported clinical role' });
    }
    
    // 1. Create user in Supabase Auth
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { first_name, last_name },
      password: password || Math.random().toString(36).slice(-10) // Custom password or random temporary
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        return res.status(400).json({ success: false, message: 'User with this email already exists' });
      }
      return next(authError);
    }

    // 2. Update profile with custom role and specialist flags
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        first_name, 
        last_name, 
        phone, 
        role,
        onboarding_completed: true // Specialists bypass patient onboarding flows
      })
      .eq('id', authUser.user.id)
      .select()
      .single();

    if (profileError) return next(profileError);

    res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully`,
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

export const getPatientDetail = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Get Profile
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    // 2. Get Health Metrics (Biomarkers)
    const { data: metrics } = await supabaseAdmin
      .from('health_metrics')
      .select('*')
      .eq('user_id', id)
      .order('recorded_at', { ascending: false });

    // 3. Get Score Logs (Trends)
    const { data: scores } = await supabaseAdmin
      .from('health_score_logs')
      .select('*')
      .eq('user_id', id)
      .order('calculated_at', { ascending: false });

    // 4. Get Lifestyle Logs
    const { data: lifestyle } = await supabaseAdmin
      .from('lifestyle_logs')
      .select('*')
      .eq('user_id', id)
      .order('logged_at', { ascending: false });

    // 5. Get Food Logs
    const { data: food } = await supabaseAdmin
      .from('food_logs')
      .select('*')
      .eq('user_id', id)
      .order('logged_at', { ascending: false });

    // 6. Get Blood Reports
    const { data: reports } = await supabaseAdmin
      .from('blood_reports')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false });

    // 7. Get AI Projections
    const { data: projections } = await supabaseAdmin
      .from('health_projections')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false });

    // 8. Get Weight Logs
    const { data: weightLogs } = await supabaseAdmin
      .from('weight_logs')
      .select('*')
      .eq('user_id', id)
      .order('logged_at', { ascending: false });

    res.status(200).json({
      success: true,
      data: {
        profile,
        metrics,
        scores,
        lifestyle,
        food,
        reports: reports || [],
        projections: projections || [],
        weight_logs: weightLogs || []
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getPatientProjections = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { days = 90 } = req.query;

    // 1. Fetch latest biomarkers
    const { data: metrics } = await supabaseAdmin
      .from('health_metrics')
      .select('*')
      .eq('user_id', id)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .single();

    if (!metrics) {
      return res.status(200).json({ success: true, message: 'No clinical metrics found', data: [] });
    }

    // 2. Fetch recent lifestyle data (last 7 days for trend)
    const { data: lifestyleLogs } = await supabaseAdmin
      .from('lifestyle_logs')
      .select('*')
      .eq('user_id', id)
      .order('logged_at', { ascending: false })
      .limit(7);

    const avgLifestyle = {
      steps: lifestyleLogs?.reduce((acc, curr) => acc + (curr.steps || 0), 0) / (lifestyleLogs?.length || 1),
      sleep_hours: lifestyleLogs?.reduce((acc, curr) => acc + (curr.sleep_hours || 0), 0) / (lifestyleLogs?.length || 1),
      stress_level: lifestyleLogs?.reduce((acc, curr) => acc + (curr.stress_level || 0), 0) / (lifestyleLogs?.length || 1),
      hydration: lifestyleLogs?.reduce((acc, curr) => acc + (curr.hydration || 0), 0) / (lifestyleLogs?.length || 1),
    };

    // 3. Generate Projections via AI Engine
    const { calculateHealthScore } = await import('../services/prediction.service.js');
    const result = await calculateHealthScore(id, metrics, avgLifestyle, {}, null, parseInt(days));

    res.status(200).json({
      success: true,
      data: {
        projections: result.projections,
        overall_index: result.overall_index,
        pillar_scores: result.pillar_scores
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updatePatientClinicalInfo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { custom_health_targets, clinical_tags } = req.body;

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ 
        custom_health_targets, 
        clinical_tags,
        updated_at: new Date()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Clinical information updated successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getFinancials = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    let query = supabaseAdmin
      .from('payments')
      .select('amount, status, created_at, gateway_payment_id')
      .order('created_at', { ascending: false });

    if (startDate && endDate) {
      query = query.gte('created_at', startDate).lte('created_at', endDate);
    }

    const { data: transactions, error } = await query;

    if (error) return next(error);

    const successfulTxs = transactions.filter(p => p.status === 'success');
    const totalRevenue = successfulTxs.reduce((sum, p) => sum + p.amount, 0);
    const successRate = transactions.length > 0 
      ? (successfulTxs.length / transactions.length) * 100 
      : 100;

    res.status(200).json({
      success: true,
      data: {
        totalRevenue,
        successRate,
        transactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllProducts = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*, product_categories(name)')
      .order('name');

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCategories = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('product_categories')
      .select('*')
      .order('name');

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const productData = req.body;
    const { data, error } = await supabaseAdmin
      .from('products')
      .insert([productData])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const productData = req.body;
    const { data, error } = await supabaseAdmin
      .from('products')
      .update(productData)
      .eq('id', id)
      .select()
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin
      .from('products')
      .delete()
      .eq('id', id);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getAllReports = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('blood_reports')
      .select('*, profiles(first_name, last_name, email)')
      .order('created_at', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateReportAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { analysis_result, status } = req.body;

    const { data, error } = await supabaseAdmin
      .from('blood_reports')
      .update({ analysis_result, status })
      .eq('id', id)
      .select()
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Report analysis updated successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllConsultations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Fetch user profile role to determine query scoping
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    let query = supabaseAdmin
      .from('consultations')
      .select('*, profiles!patient_id(first_name, last_name), consultant:profiles!consultant_id(first_name, last_name)');

    // Restrict clinical specialists to only see their received bookings
    if (profile.role !== 'admin' && profile.role !== 'super_admin') {
      query = query.eq('consultant_id', userId);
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

export const getSlots = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Fetch user profile role to determine query scoping
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    let query = supabaseAdmin
      .from('consultation_slots')
      .select('*, consultant:profiles!consultant_id(first_name, last_name)');

    // Restrict clinical specialists to only see their own slots
    if (profile.role !== 'admin' && profile.role !== 'super_admin') {
      query = query.eq('consultant_id', userId);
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

export const createSlot = async (req, res, next) => {
  try {
    const { consultant_id, start_time, end_time } = req.body;
    const slotConsultantId = consultant_id || req.user.id;
    const { data, error } = await supabaseAdmin
      .from('consultation_slots')
      .insert([{ consultant_id: slotConsultantId, start_time, end_time, is_booked: false }])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({
      success: true,
      message: 'Slot created successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSlot = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin
      .from('consultation_slots')
      .delete()
      .eq('id', id)
      .eq('is_booked', false); // Only allow deleting unbooked slots

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Slot deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const createCourse = async (req, res, next) => {
  try {
    const courseData = req.body;
    const { data, error } = await supabaseAdmin
      .from('courses')
      .insert([courseData])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const createModule = async (req, res, next) => {
  try {
    const moduleData = req.body;
    const { data, error } = await supabaseAdmin
      .from('modules')
      .insert([moduleData])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllQuizResults = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('quiz_results')
      .select('*, profiles(first_name, last_name), courses(title)')
      .order('created_at', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const { data: payments, error: paymentError } = await supabaseAdmin
      .from('payments')
      .select('amount, created_at')
      .eq('status', 'success')
      .gte('created_at', new Date(new Date().setMonth(new Date().getMonth() - 6)).toISOString());

    if (paymentError) return next(paymentError);

    const { data: users, error: userError } = await supabaseAdmin
      .from('profiles')
      .select('created_at')
      .gte('created_at', new Date(new Date().setMonth(new Date().getMonth() - 6)).toISOString());

    if (userError) return next(userError);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const analytics = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const monthLabel = months[d.getMonth()];
      const monthYear = `${monthLabel} ${d.getFullYear()}`;
      
      const revenue = payments
        .filter(p => new Date(p.created_at).getMonth() === d.getMonth() && new Date(p.created_at).getFullYear() === d.getFullYear())
        .reduce((sum, p) => sum + p.amount, 0);

      const newUsers = users
        .filter(u => new Date(u.created_at).getMonth() === d.getMonth() && new Date(u.created_at).getFullYear() === d.getFullYear())
        .length;

      return { name: monthYear, revenue, users: newUsers };
    });

    res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
};

export const getSettings = async (req, res, next) => {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error) return next(error);

    // Extract settings from custom_health_targets
    const settings = profile.custom_health_targets || {};

    res.status(200).json({
      success: true,
      data: {
        profile: {
          first_name: profile.first_name,
          last_name: profile.last_name,
          email: profile.email,
          phone: profile.phone || '',
        },
        settings: {
          automated_risk_flagging: settings.automated_risk_flagging !== false, // default true
          realtime_sync: settings.realtime_sync !== false, // default true
          emergency_alerts: settings.emergency_alerts !== false, // default true
          ai_prediction_success: settings.ai_prediction_success !== false, // default true
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const { phone, settings } = req.body;

    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .update({
        phone,
        custom_health_targets: settings,
        updated_at: new Date()
      })
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Clinical settings updated successfully',
      data: {
        phone: profile.phone,
        settings: profile.custom_health_targets
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // 1. Verify current password by attempting to sign in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: req.user.email,
      password: currentPassword
    });

    if (signInError) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect current password'
      });
    }

    // 2. Update password using administrative client
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(req.user.id, {
      password: newPassword
    });

    if (updateError) return next(updateError);

    res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const updateConsultation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes, status } = req.body;

    const { data, error } = await supabaseAdmin
      .from('consultations')
      .update({
        notes: notes,
        status: status || 'COMPLETED'
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Consultation updated successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};
