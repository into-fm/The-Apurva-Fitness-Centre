
import { createClient } from '@supabase/supabase-js';

// Fallback to placeholder values to prevent crash if environment variables are missing
// This allows the UI to render (and show connection errors) instead of blank screen
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || 'https://placeholder-project.supabase.co';
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
