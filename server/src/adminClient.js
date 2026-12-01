import { createClient } from "@supabase/supabase-js";

// A Supabase client with full admin rights. It bypasses Row Level Security, so it is only
// used for things a user cannot do for themselves (deleting their own login account).
// The service role key must live only in server/.env. Never put it in the client or in git.
export function adminClient() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in server/.env");
  }
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}