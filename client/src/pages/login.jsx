import { useState } from "react";
import { useNavigate, useLocation, Link, Navigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import AuthModal from "../AuthModal";

function Login() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice;

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    navigate("/");
  }

  return (
    <AuthModal title="Welcome to MyProgress">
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

        <label htmlFor="password" className="sr-only">Password</label>
        <input
          className="field"
          type="password"
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete="current-password"
          required
        />

        {notice && <p className="message notice" role="status">{notice}</p>}
        {error && <p className="message error" role="alert">{error}</p>}

        <button type="submit" className="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="links">
        <Link to="/forgot-password">Forgot Password?</Link>
        <Link to="/signup">Create account</Link>
      </p>
    </AuthModal>
  );
}

export default Login;