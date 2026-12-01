import { supabase } from "./supabaseClient";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

// Calls the Express server with the signed-in user's token.
export async function api(path, options = {}) {
  const { data: { session } } = await supabase.auth.getSession();

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token ?? ""}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Couldn't reach the server. Check that it is running.");
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status}).`);
  return body;
}