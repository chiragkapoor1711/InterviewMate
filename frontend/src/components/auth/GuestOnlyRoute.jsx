import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
