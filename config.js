// Supabase → Connect (or Project Settings → API Keys): copy these two values here.
// SUPABASE_ANON_KEY can be the new publishable key (sb_publishable_...) or the legacy anon key.
// The anon (public) key is safe to put in the browser: row level security in
// supabase/schema.sql makes sure each person can only read and change their own data.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://iolmtngpvaurghyqejjy.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_TnP19FtC_Vy3-SVaVvG2Pw_UGSiE0IG',
  // Shows "Continue with Google". Turn Google on in Supabase → Authentication → Sign In / Providers.
  // Set to false to hide the button.
  GOOGLE_LOGIN: true
};
