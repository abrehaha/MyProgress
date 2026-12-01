import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Landing from "../Landing";

// Public landing page. Signed-in users go straight to the dashboard.
function Home() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;

  return <Landing />;
}

export default Home;