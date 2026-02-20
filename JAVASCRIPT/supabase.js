const SUPABASE_URL = "https://orsceoznyptgejbtxwan.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_16CKQTDOtxgX9CfSGXvZcg_KvfXY8Wh";

// ✅ create global client
window.supabaseclient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
