import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || '';

const isPlaceholder = (value) =>
  !value ||
  value.includes('your-project-ref') ||
  value.includes('your_key_here') ||
  value.includes('your-supabase-');

export const isSupabaseConfigured =
  !isPlaceholder(supabaseUrl) &&
  !isPlaceholder(supabasePublishableKey) &&
  /^https:\/\/.+/.test(supabaseUrl);

export const SUPABASE_CONFIG_MESSAGE =
  'Supabase credentials are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your local .env file and restart the dev server.';

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
