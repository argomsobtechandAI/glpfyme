import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL and Anon Key are required in .env');
}

const isInvalidUrl = (url) => !url || url.includes('your_supabase_url') || !url.startsWith('http');

// Client for general user operations (follows RLS)
export const supabase = !isInvalidUrl(supabaseUrl) ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Client for administrative operations (bypasses RLS)
export const supabaseAdmin = !isInvalidUrl(supabaseUrl) ? createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey) : null;

if (!supabase) {
  console.warn('⚠️ WARNING: Supabase is not properly configured. Database operations will fail.');
}

/**
 * CDN Optimized Asset Helper
 * Generates public URLs with optional image transformations (resizing/optimization)
 */
export const getPublicAssetUrl = (bucket, path, transform = {}) => {
  if (!supabase) return null;
  
  const { data } = supabase
    .storage
    .from(bucket)
    .getPublicUrl(path, {
      transform: {
        quality: 80,
        format: 'webp',
        ...transform
      }
    });

  return data.publicUrl;
};

/**
 * Secure Signed URL Helper
 * Generates a temporary, secure CDN link for private files (e.g., Blood Reports)
 */
export const getSecureReportUrl = async (path, expiresIn = 3600) => {
  if (!supabaseAdmin) return null;

  const { data, error } = await supabaseAdmin
    .storage
    .from('blood-reports')
    .createSignedUrl(path, expiresIn);

  if (error) {
    console.error('Error generating signed URL:', error);
    return null;
  }

  return data.signedUrl;
};

export default {
  supabase,
  supabaseAdmin,
  getPublicAssetUrl,
  getSecureReportUrl
};
