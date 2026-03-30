import { useAuth } from "@/context/AuthContext";
import Navbar from "@/components/layout/Navbar";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <>
      <Navbar />
      <div style={{
        minHeight: "100vh",
        background: "#07111f",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        color: "#d1e3f0",
        gap: 12,
      }}>
        <h1 style={{ fontSize: 28, fontWeight: 700 }}>
          Welcome, {user?.userId}
        </h1>
        <p style={{ color: "#4e6a80", fontSize: 15 }}>
          Customer dashboard coming soon.
        </p>
      </div>
    </>
  );
}
