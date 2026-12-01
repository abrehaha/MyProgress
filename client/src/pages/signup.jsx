import { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import AuthModal from "../AuthModal";

function Signup() {
  const { user } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (user) return <Navigate to="/" replace />;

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
    const first = firstName.trim();
    const last = lastName.trim();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: first, last_name: last, full_name: `${first} ${last}`.trim() },
      },
    });
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }
    navigate("/login", {
      state: { notice: "Account created. Check your email to confirm it, then sign in." },
    });
  }

  return (
    <AuthModal title="Create Account">
      <form onSubmit={handleSubmit}>
        <div className="name-row">
          <div>
            <label htmlFor="first-name" className="sr-only">First name</label>
            <input
              className="field"
              type="text"
              id="first-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First Name"
              autoComplete="given-name"
              autoFocus
              required
            />
          </div>
          <div>
            <label htmlFor="last-name" className="sr-only">Last name</label>
            <input
              className="field"
              type="text"
              id="last-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last Name"
              autoComplete="family-name"
              required
            />
          </div>
        </div>

        <label htmlFor="email" className="sr-only">Email</label>
        <input
          className="field"
          type="email"
          id="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          required
        />

        <label htmlFor="password" className="sr-only">Create password</label>
        <input
          className="field"
          type="password"
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create Password"
          autoComplete="new-password"
          required
        />

        <label htmlFor="confirm" className="sr-only">Re-type password</label>
        <input
          className="field"
          type="password"
          id="confirm"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-type Password"
          autoComplete="new-password"
          required
        />

        {error && <p className="message error" role="alert">{error}</p>}

        <button type="submit" className="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="links">
        <span>
          Already have an account? <Link to="/login">Sign in</Link>
        </span>
      </p>
    </AuthModal>
  );
}

export default Signup;