
// SUPABASE CONNECTION

const SUPABASE_URL =
    "https://jerwspwlzxkgsemsvztn.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_CgTQiKPR1sKHnuYlnyd6tA_fK5IpLjk";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
