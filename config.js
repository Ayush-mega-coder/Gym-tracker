// Supabase → Project Settings → API (or "Connect"): copy these two values here.
// The anon (public) key is safe to put in the browser: row level security in
// supabase/schema.sql makes sure each person can only read and change their own data.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://YOUR-PROJECT-ID.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR-ANON-PUBLIC-KEY',
  // set to true after you turn on Google in Supabase → Authentication → Providers
  GOOGLE_LOGIN: false
};
