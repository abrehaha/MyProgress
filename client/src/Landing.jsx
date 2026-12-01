import { Link } from "react-router-dom";
import "./landing.css";

// The landing page markup. Also used as the dimmed backdrop behind the log in / sign up modal.
function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Link to="/" className="landing-brand">MyProgress</Link>
        <nav className="landing-nav" aria-label="Account">
          <Link to="/login" className="is-current">Log in</Link>
          <Link to="/signup">Sign up</Link>
        </nav>
      </header>

      <main className="landing-hero">
        <h1 className="landing-title">Track your progress. Reach your goals.</h1>
        <div className="landing-pills">
          <Link to="/signup" className="pill">Set goals</Link>
          <Link to="/signup" className="pill">Log your progress</Link>
          <Link to="/signup" className="pill">See your growth</Link>
        </div>
      </main>
    </div>
  );
}

export default Landing;