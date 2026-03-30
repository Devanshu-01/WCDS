import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface Props {
  children: React.ReactNode;
  /** If set, only users with this role can access the route */
  requiredRole?: "customer" | "operator";
}

export default function ProtectedRoute({ children, requiredRole }: Props) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "#07111f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#4e6a80",
        fontSize: 14,
      }}>
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.userRole !== requiredRole) {
    const fallback = user.userRole === "operator" ? "/admin" : "/dashboard";
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
