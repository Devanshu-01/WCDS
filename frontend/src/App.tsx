import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import GuestPage from './pages/GuestPage'
import LoginPage from './pages/LoginPage'
import MFAFactor2Page from './pages/MFAFactor2Page'
import MFAFactor3Page from './pages/MFAFactor3Page'
import RegisterPage from './pages/RegisterPage'
import ClientDashboard from './pages/ClientDashboard'
import OperatorDashboard from './pages/OperatorDashboard'
import FeedbackPage from './pages/FeedbackPage'

// Simple auth guard — checks localStorage for token
function PrivateRoute({ children, role }: { children: JSX.Element; role?: string }) {
  const token = localStorage.getItem('wcds_token')
  const userRole = localStorage.getItem('wcds_role')
  if (!token) return <Navigate to="/login" replace />
  if (role && userRole !== role) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<GuestPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login/factor2" element={<MFAFactor2Page />} />
        <Route path="/login/factor3" element={<MFAFactor3Page />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />

        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute role="client">
              <ClientDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/operator"
          element={
            <PrivateRoute role="operator">
              <OperatorDashboard />
            </PrivateRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
