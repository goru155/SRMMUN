import { createClient } from '@supabase/supabase-js';
import { publicEnv } from '@/services/env';

/**
 * Shared Supabase client for browser pages.
 * It uses only the public URL/key; server secrets must never use a VITE_ variable.
 * A missing URL or key leaves the app in its sample-content mode.
 */
export const supabase =
  publicEnv.supabaseUrl && publicEnv.supabaseAnonKey
    ? createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
  }
  return supabase;
}
