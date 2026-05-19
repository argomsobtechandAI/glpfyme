import { supabase } from './supabase.service.js';

const checkSupabase = () => {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please check your .env file.');
  }
};

export const getProfile = async (userId) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return { data, error };
};

export const updateProfile = async (userId, updates) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  return { data, error };
};

export const addWeightLog = async (userId, weight) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('weight_logs')
    .insert([{ user_id: userId, weight }])
    .select()
    .single();
  return { data, error };
};

export const getWeightLogs = async (userId) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('logged_at', { ascending: true });
  return { data, error };
};

export const getAddresses = async (userId) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId);
  return { data, error };
};

export const addAddress = async (userId, addressData) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .insert([{ ...addressData, user_id: userId }])
    .select()
    .single();
  return { data, error };
};

export const updateAddress = async (userId, addressId, updates) => {
  checkSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .update(updates)
    .eq('id', addressId)
    .eq('user_id', userId)
    .select()
    .single();
  return { data, error };
};

export const deleteAddress = async (userId, addressId) => {
  checkSupabase();
  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', addressId)
    .eq('user_id', userId);
  return { error };
};
