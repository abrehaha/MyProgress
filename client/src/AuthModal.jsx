import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Landing from "./Landing";
import "./authmodal.css";

// Dimmed landing page with a centered dialog on top. Used by log in and sign up.
// Clicking outside the dialog or pressing Escape returns to the landing page.
function AuthModal({ title, children }) {
  const navigate = useNavigate();

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") navigate("/");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  return (
    <>
      <div aria-hidden="true" inert>
        <Landing />
      </div>
      <div
        className="auth-overlay"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) navigate("/");
        }}
      >
        <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <h1 id="auth-title" className="auth-modal-title">{title}</h1>
          {children}
        </div>
      </div>
    </>
  );
}

export default AuthModal;