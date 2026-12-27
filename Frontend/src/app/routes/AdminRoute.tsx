import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/features/auth/context/AuthContext";
import { isAdminRole } from "@/features/auth/lib/roles";

export function AdminRoute() {
  const { session, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdminRole(session?.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
