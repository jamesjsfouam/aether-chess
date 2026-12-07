import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT') &&
    !supabaseAnonKey.includes('YOUR_ANON_KEY')
);

/**
 * Shared Supabase client for Online Multiplayer rooms, profiles, and leaderboards.
 * Automatically falls back to `null` (local/offline mode) when env vars are unset.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 15,
        },
      },
    })
  : null;

export function getRealtimeMode(): 'supabase' | 'local-fallback' {
  return supabase ? 'supabase' : 'local-fallback';
}
