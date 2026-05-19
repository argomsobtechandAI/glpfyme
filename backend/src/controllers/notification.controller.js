import { supabaseAdmin } from '../services/supabase.service.js';
import { sendPushNotification } from '../services/push.service.js';

export const getNotifications = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      if (error.message.includes('schema cache')) {
        console.warn('⚠️ Notification table not yet in schema cache. Returning empty set.');
        return res.status(200).json({ success: true, data: [] });
      }
      return next(error);
    }

    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    next(error);
  }
};

export const createNotification = async (req, res, next) => {
  try {
    const { user_id, title, message, type } = req.body;
    
    // 1. Insert into DB
    const { data, error } = await supabaseAdmin
      .from('notifications')
      .insert([{ user_id, title, message, type: type || 'info' }])
      .select()
      .single();

    if (error) return next(error);

    // 2. Fetch User FCM Token
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('fcm_token')
      .eq('id', user_id)
      .single();

    // 3. Send Push if token exists
    if (profile?.fcm_token) {
      await sendPushNotification(profile.fcm_token, {
        title,
        body: message,
        data: { type: type || 'info', id: data.id }
      });
    }

    res.status(201).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};
