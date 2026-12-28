import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export function AdminRoute({ children }) {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return null;
  }

  if (!isAuthenticated || user?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
