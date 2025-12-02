import { createClient } from '@supabase/supabase-js';

// Safely access environment variables with a fallback to empty object
// This prevents "TypeError: import.meta.env is undefined" crashes
const env = (import.meta as any).env || {};

// Use real credentials as fallback if env vars are missing
// This ensures the app works in preview environments without explicit env config
const supabaseUrl = env.VITE_SUPABASE_URL || 'https://qquzivzmjnihybzlacvy.supabase.co';
const supabaseKey = env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFxdXppdnptam5paHliemxhY3Z5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ0NDYxNzMsImV4cCI6MjA4MDAyMjE3M30.1WqSVfAeG_BCQQJEL6SiviF9S4uIGGfasWvvP4OMmzg';

if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
  console.warn('Using hardcoded fallback credentials for Supabase.');
}

export const supabase = createClient(supabaseUrl, supabaseKey);