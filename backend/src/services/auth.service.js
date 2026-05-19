import { supabase, supabaseAdmin } from './supabase.service.js';
import fs from 'fs';
import path from 'path';

const checkSupabase = () => {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please check your .env file.');
  }
};

export const register = async (email, password, metadata = {}) => {
  checkSupabase();
  // Use admin client to create user with auto-confirm for testing/dev
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  return { data, error };
};

export const login = async (email, password) => {
  checkSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
};

export const logout = async (token) => {
  checkSupabase();
  const { error } = await supabase.auth.signOut(token);
  return { error };
};

export const resetPassword = async (email) => {
  checkSupabase();
  const { data, error } = await supabase.auth.resetPasswordForEmail(email);
  return { data, error };
};

export const updatePassword = async (newPassword) => {
  checkSupabase();
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  return { data, error };
};

export const sendOTP = async (phone) => {
  checkSupabase();
  const { data, error } = await supabase.auth.signInWithOtp({
    phone,
  });
  return { data, error };
};

export const verifyOTP = async (phone, token) => {
  checkSupabase();
  const { data, error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: 'sms',
  });
  return { data, error };
};

export const deleteAccount = async (userId) => {
  checkSupabase();

  // Fetch the user's email prefix to determine their physical folder on VPS
  let userFolder = userId;
  try {
    const { data: { user } } = await supabaseAdmin.auth.admin.getUser(userId);
    if (user && user.email) {
      const emailPrefix = user.email.split('@')[0];
      userFolder = emailPrefix.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    }
  } catch (err) {
    console.error('Failed to get user metadata for physical cleanup:', err);
  }

  // Delete all physical files and directories from local VPS storage first
  const userFolderPath = path.join(process.cwd(), 'public/users', userFolder);
  if (fs.existsSync(userFolderPath)) {
    try {
      fs.rmSync(userFolderPath, { recursive: true, force: true });
      console.log(`🗑️ [VPS STORAGE CLEANUP]: Recursively deleted user upload directory: ${userFolderPath}`);
    } catch (fsErr) {
      console.error(`Failed to delete physical user uploads folder at ${userFolderPath}:`, fsErr);
    }
  }

  // Due to missing ON DELETE CASCADE on several tables referencing public.profiles,
  // we must manually delete these records before we can delete the auth user.
  const tablesToClean = [
    'health_projections',
    'health_score_logs',
    'lifestyle_logs',
    'health_metrics',
    'payments',
    'quiz_results',
    'subscriptions',
    'orders',
    'food_logs',
    'blood_reports'
  ];

  for (const table of tablesToClean) {
    await supabaseAdmin.from(table).delete().eq('user_id', userId);
  }

  // Handle consultation references (patient_id or consultant_id)
  await supabaseAdmin.from('consultations').delete().eq('patient_id', userId);
  await supabaseAdmin.from('consultations').delete().eq('consultant_id', userId);
  await supabaseAdmin.from('consultation_slots').delete().eq('consultant_id', userId);

  // Finally, delete the user from Supabase Auth (which cascades to profiles)
  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
  return { error };
};
