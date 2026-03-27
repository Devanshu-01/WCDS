import { useState, useEffect } from "react";
import Layout from "@/components/layout/Layout";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Registration {
  userId: string;
  email: string;
  userRole: string;
  createdAt: string;
}

interface Booking {
  bookingRef: string;
  customerName: string;
  serviceName: string;
  date: string;
  status: string;
  time: string | null;
  duration: string | null;
}

interface LoginStats {
  totalUsers: number;
  totalCustomers: number;
  totalOperators: number;
  totalBookings: number;
  recentRegistrations: Registration[];
  recentBookings: Booking[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATS_URL = import.meta.env.VITE_GET_LOGIN_STATS_URL as string;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric",
  });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function RoleBadge({ role }: { role: string }) {
  const isOperator = role === "operator";
  return (
    <span style={{
      display: "inline-block",
      padding: "2px 10px",
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 700,
      background: isOperator ? "rgba(139,92,246,0.15)" : "rgba(59,130,246,0.15)",
      color: isOperator ? "#a78bfa" : "#60a5fa",
      border: `1px solid ${isOperator ? "rgba(139,92,246,0.3)" : "rgba(59,130,246,0.3)"}`,
    }}>
      {isOperator ? "Operator" : "Customer"}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = status?.toLowerCase();
  const styles: Record<string, { bg: string; color: string; border: string }> = {
    confirmed: { bg: "rgba(34,197,94,0.15)",  color: "#22c55e", border: "rgba(34,197,94,0.3)" },
    pending:   { bg: "rgba(245,158,11,0.15)", color: "#f59e0b", border: "rgba(245,158,11,0.3)" },
    cancelled: { bg: "rgba(239,68,68,0.15)",  color: "#ef4444", border: "rgba(239,68,68,0.3)" },
  };
  const style = styles[s] ?? { bg: "rgba(148,163,184,0.15)", color: "#94a3b8", border: "rgba(148,163,184,0.3)" };
  return (
    <span style={{
      display: "inline-block",
      padding: "2px 10px",
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 700,
      background: style.bg,
      color: style.color,
      border: `1px solid ${style.border}`,
    }}>
      {status ?? "—"}
    </span>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [stats,   setStats]   = useState<LoginStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(STATS_URL);
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const data: LoginStats = await res.json();
        setStats(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load stats.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="page-heading">
        <h1>Admin Dashboard</h1>
        <p>Client and booking statistics — Dispatch Operators only</p>
      </div>

      {loading && <div className="empty-state">Loading stats…</div>}
      {error   && <div className="alert alert-error">{error}</div>}

      {!loading && stats && (
        <>
          {/* ── Stat Cards (2×2 grid) ── */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 20,
            marginBottom: 32
          }}>
            <div className="stat-card">
              <div className="stat-value">{stats.totalUsers}</div>
              <div className="stat-label">Total Users</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ color: "#60a5fa" }}>
                {stats.totalCustomers}
              </div>
              <div className="stat-label">Customers</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ color: "#a78bfa" }}>
                {stats.totalOperators}
              </div>
              <div className="stat-label">Operators</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ color: "#34d399" }}>
                {stats.totalBookings}
              </div>
              <div className="stat-label">Total Bookings</div>
            </div>
          </div>

          {/* ── Two tables side by side ── */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }}>

            {/* Recent Registrations */}
            <div className="card">
              <div className="section-title">Recent Registrations</div>
              {stats.recentRegistrations.length === 0 ? (
                <div className="empty-state">No registrations yet.</div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User ID</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentRegistrations.map(reg => (
                      <tr key={reg.userId}>
                        <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>
                          {reg.userId}
                        </td>
                        <td style={{ fontSize: 13 }}>{reg.email}</td>
                        <td><RoleBadge role={reg.userRole} /></td>
                        <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>
                          {formatDateTime(reg.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Recent Bookings */}
            <div className="card">
              <div className="section-title">Recent Bookings</div>
              {stats.recentBookings.length === 0 ? (
                <div className="empty-state">No bookings yet.</div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ref</th>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentBookings.map(b => (
                      <tr key={b.bookingRef}>
                        <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>
                          {b.bookingRef}
                        </td>
                        <td style={{ fontSize: 13 }}>{b.customerName}</td>
                        <td style={{ fontSize: 13 }}>{b.serviceName}</td>
                        <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>
                          {b.date ? formatDate(b.date) : "—"}
                        </td>
                        <td><StatusBadge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        </>
      )}
    </Layout>
  );
}
