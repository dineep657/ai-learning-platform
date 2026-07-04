// src/supabase/client.js — Supabase client for storage/DB (not auth)
// Auth is now handled by src/auth/AuthContext.jsx via custom PostgreSQL backend
import { createClient } from '@supabase/supabase-js'

const supabaseUrl     = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Graceful fallback — app loads offline, DB calls will fail gracefully
export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

/** Safely call supabase — returns error if client not available */
export function getSupabase() {
  if (!supabase) throw new Error('Database not configured. Check your .env file.')
  return supabase
}
