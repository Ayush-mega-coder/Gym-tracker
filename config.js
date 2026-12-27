// Supabase → Project Settings → API (or "Connect"): copy these two values here.
// The anon (public) key is safe to put in the browser: row level security in
// supabase/schema.sql makes sure each person can only read and change their own data.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://iolmtngpvaurghyqejjy.supabase.co',
  SUPABASE_ANON_KEY: 'https://iolmtngpvaurghyqejjy.supabase.co',
  // set to true after you turn on Google in Supabase → Authentication → Providers
  GOOGLE_LOGIN: false
};
