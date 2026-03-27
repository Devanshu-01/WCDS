import { Routes, Route, Navigate } from "react-router-dom";
import FeedbackPage    from "@/pages/FeedbackPage";
import AdminDashboard  from "@/pages/AdminDashboard";
import "@/styles/global.css";

export default function App() {
  return (
    <Routes>
      <Route path="/"         element={<Navigate to="/feedback" replace />} />
      <Route path="/feedback" element={<FeedbackPage />} />
      <Route path="/admin"    element={<AdminDashboard />} />
    </Routes>
  );
}
