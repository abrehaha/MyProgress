import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { supabase } from "../supabaseClient";
import { api } from "../api";

// First and last initial from the signup names, or the email's first letter for older accounts.
function initialsFor(user) {
  const meta = user.user_metadata ?? {};
  const first = (meta.first_name ?? "").trim();
  const last = (meta.last_name ?? "").trim();
  if (first || last) return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();

  const words = (meta.full_name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length) return `${words[0][0]}${words.length > 1 ? words[words.length - 1][0] : ""}`.toUpperCase();

  return (user.email?.[0] ?? "?").toUpperCase();
}

function displayName(user) {
  const meta = user.user_metadata ?? {};
  const name = `${(meta.first_name ?? "").trim()} ${(meta.last_name ?? "").trim()}`.trim();
  return name || (meta.full_name ?? "").trim() || "";
}

function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const name = displayName(user);

  async function handleDelete() {
    setError("");
    setDeleting(true);
    try {
      await api("/api/account", { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) });
    } catch (err) {
      setError(err.message);
      setDeleting(false);
      return;
    }
    // The account is gone, so just clear the saved session in this browser.
    await supabase.auth.signOut({ scope: "local" });
    navigate("/", { replace: true });
  }

  return (
    <>
      <h1 className="page-title">Profile</h1>

      <div className="stack">
        <section className="card profile-head" aria-label="Your account">
          <div className="avatar" aria-hidden="true">{initialsFor(user)}</div>
          <div>
            {name && <p className="profile-name">{name}</p>}
            <p className="muted">{user.email}</p>
          </div>
        </section>

        <section className="card" aria-label="Your stats">
          <p className="entry-title">Goal and body stats</p>
          <p className="muted" style={{ margin: "0.25rem 0 1rem" }}>
            Update these and your daily targets recalculate automatically.
          </p>
          <Link to="/onboarding" className="btn">Update your stats and goal</Link>
        </section>

        <section className="card danger-zone" aria-label="Delete account">
          <p className="entry-title">Delete account</p>
          <p className="muted" style={{ margin: "0.25rem 0 1rem" }}>
            This permanently deletes your account and all of your data: your profile, weights, food entries and workouts. It can't be undone.
          </p>

          {!confirming ? (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>Delete account</button>
          ) : (
            <div>
              <div className="form-field" style={{ maxWidth: "20rem" }}>
                <label htmlFor="confirm-delete">Type DELETE to confirm</label>
                <input
                  id="confirm-delete"
                  className="field-input"
                  type="text"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  autoFocus
                />
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="form-actions">
                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={typed !== "DELETE" || deleting}>
                  {deleting ? "Deleting..." : "Permanently delete my account"}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => { setConfirming(false); setTyped(""); setError(""); }} disabled={deleting}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export default Profile;