import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";
import { calculateTargets } from "./targets";

// The signed-in user's saved profile and daily targets, read in one place.
export function useProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error) setProfile(data);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const targets = profile ? calculateTargets(profile) : null;
  return { profile, targets, loading };
}