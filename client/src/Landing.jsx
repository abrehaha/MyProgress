import { Link } from "react-router-dom";
import logo from "./assets/logo.svg";
import "./landing.css";

function TargetIcon() {
  return (
    <svg className="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="13" r="8" />
      <circle cx="11" cy="13" r="4" />
      <circle cx="11" cy="13" r="0.8" fill="currentColor" />
      <path d="M11 13 21 3M16 3h5v5" />
    </svg>
  );
}

function BarsIcon() {
  return (
    <svg className="pill-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="3" y="13" width="4.5" height="8" rx="1" />
      <rect x="9.75" y="8" width="4.5" height="13" rx="1" />
      <rect x="16.5" y="3" width="4.5" height="18" rx="1" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg className="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17 9 11l4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}

// The landing page. Also used as the dimmed backdrop behind the log in / sign up dialogs.
function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Link to="/" className="landing-brand" aria-label="myProgress home">
          <img src={logo} alt="" className="landing-brand-mark" />
          <span className="landing-wordmark">my<span className="accent">Progress</span></span>
        </Link>
        <nav className="landing-nav" aria-label="Account">
          <Link to="/login" className="is-current">Log in</Link>
          <Link to="/signup">Sign up</Link>
        </nav>
      </header>

      <main className="landing-hero">
        <img src={logo} alt="" className="landing-hero-mark" />
        <h1 className="landing-title">
          <span className="line">Track your progress.</span>
          <span className="line">Reach your <span className="accent">goals.</span></span>
        </h1>
        <div className="landing-pills">
          <Link to="/signup" className="pill"><TargetIcon />Set goals</Link>
          <Link to="/signup" className="pill"><BarsIcon />Log your progress</Link>
          <Link to="/signup" className="pill"><TrendIcon />See your growth</Link>
        </div>
      </main>
    </div>
  );
}

export default Landing;