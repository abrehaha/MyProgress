import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import AuthModal from "../AuthModal";

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess(true);
    setTimeout(() => navigate("/login"), 2000);
  }

  return (
    <AuthModal title="Set New Password">
      <p className="subtitle">Choose a new password for your account.</p>

      {success ? (
        <p className="message notice" role="status">
          Password updated. Taking you to sign in...
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label htmlFor="password" className="sr-only">New password</label>
          <input
            className="field"
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New Password"
            autoComplete="new-password"
            autoFocus
            required
          />

          <label htmlFor="confirm" className="sr-only">Re-type new password</label>
          <input
            className="field"
            type="password"
            id="confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-type New Password"
            autoComplete="new-password"
            required
          />

          {error && <p className="message error" role="alert">{error}</p>}

          <button type="submit" className="submit" disabled={loading}>
            {loading ? "Updating..." : "Update password"}
          </button>
        </form>
      )}
    </AuthModal>
  );
}

export default ResetPassword;