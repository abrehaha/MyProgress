import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import logo from "./assets/logo.svg";
import "./appshell.css";
import "./features.css";

function AppLayout() {
  const navigate = useNavigate();

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/dashboard" className="app-brand" aria-label="myProgress home">
            <img src={logo} alt="" className="app-brand-mark" />
            <span className="app-wordmark">my<span className="accent">Progress</span></span>
          </Link>
          <nav className="app-nav" aria-label="Main">
            <NavLink to="/exercise">Exercise</NavLink>
            <NavLink to="/nutrition">Nutrition</NavLink>
            <NavLink to="/weight">Weight</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <button type="button" onClick={handleLogout}>Log out</button>
          </nav>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;