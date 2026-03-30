import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import FeedbackPage from "@/pages/FeedbackPage";
import AdminDashboard from "@/pages/AdminDashboard";
import DashboardPage from "@/pages/DashboardPage";
import BookServicePage from "@/pages/BookServicePage";
import AboutPage from "@/pages/AboutPage";
import "@/styles/global.css";

export default function App() {
  const { user } = useAuth();

  // Where "/" should redirect based on auth state
  const homeRedirect = !user
    ? "/login"
    : user.userRole === "operator"
      ? "/admin"
      : "/dashboard";

  return (
    <Routes>
      <Route path="/" element={<Navigate to={homeRedirect} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requiredRole="customer">
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/book-service"
        element={
          <ProtectedRoute requiredRole="customer">
            <BookServicePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <FeedbackPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="operator">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="/about" element={<AboutPage />} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
