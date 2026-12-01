import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import AuthModal from "../AuthModal";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <AuthModal title="Reset Password">
      <p className="subtitle">Enter your email and we'll send you a reset link.</p>

      {sent ? (
        <p className="message notice" role="status">
          Check your inbox for a reset link.
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label htmlFor="email" className="sr-only">Email</label>
          <input
            className="field"
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            autoComplete="email"
            autoFocus
            required
          />

          {error && <p className="message error" role="alert">{error}</p>}

          <button type="submit" className="submit" disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="links">
        <span>
          Remembered it? <Link to="/login">Sign in</Link>
        </span>
      </p>
    </AuthModal>
  );
}

export default ForgotPassword;