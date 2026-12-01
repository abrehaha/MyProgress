import { createClient } from "@supabase/supabase-js";

// A Supabase client that acts as the signed-in user. Requests carry the user's own token,
// so Row Level Security still applies to everything it reads or writes.
export function supabaseForToken(token) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set in server/.env");
  }
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}