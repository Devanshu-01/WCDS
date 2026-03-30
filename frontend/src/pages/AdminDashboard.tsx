import { useState, useEffect, useCallback } from "react";
import Layout from "@/components/layout/Layout";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Registration {
  userId: string;
  email: string;
  userRole: string;
  createdAt: string;
}

interface BookingRecord {
  bookingRef: string;
  customerName: string;
  serviceName: string;
  date: string;
  status: string;
  time: string | null;
  duration: string | null;
}

interface ConcernRecord {
  concernId: string;
  userId: string;
  subject: string;
  status: string;
  createdAt: string;
}

interface FeedbackRecord {
  feedbackId: string;
  userId: string;
  serviceName: string;
  rating: number;
  feedbackText: string;
  sentimentLabel: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  sentimentScore: number;
  createdAt: string;
}

interface LoginStats {
  totalUsers: number;
  totalCustomers: number;
  totalOperators: number;
  totalBookings: number;
  recentRegistrations: Registration[];
  recentBookings: BookingRecord[];
  recentConcerns?: ConcernRecord[];
  loginActivity?: { date: string; count: number }[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATS_URL    = import.meta.env.VITE_GET_LOGIN_STATS_URL    as string;
const FEEDBACK_URL = import.meta.env.VITE_GET_FEEDBACK_URL       as string;
const CONCERNS_URL = import.meta.env.VITE_GET_CUSTOMER_CONCERNS_URL as string;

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
  const isOp = role === "operator";
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 20,
      fontSize: 12, fontWeight: 700,
      background: isOp ? "rgba(139,92,246,0.15)" : "rgba(59,130,246,0.15)",
      color: isOp ? "#a78bfa" : "#60a5fa",
      border: `1px solid ${isOp ? "rgba(139,92,246,0.3)" : "rgba(59,130,246,0.3)"}`,
    }}>
      {isOp ? "Operator" : "Customer"}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = status?.toLowerCase();
  const map: Record<string, { bg: string; fg: string; bd: string }> = {
    confirmed:  { bg: "rgba(34,197,94,0.15)",   fg: "#22c55e", bd: "rgba(34,197,94,0.3)" },
    pending:    { bg: "rgba(245,158,11,0.15)",  fg: "#f59e0b", bd: "rgba(245,158,11,0.3)" },
    cancelled:  { bg: "rgba(239,68,68,0.15)",   fg: "#ef4444", bd: "rgba(239,68,68,0.3)" },
    resolved:   { bg: "rgba(34,197,94,0.15)",   fg: "#22c55e", bd: "rgba(34,197,94,0.3)" },
    open:       { bg: "rgba(59,130,246,0.15)",  fg: "#60a5fa", bd: "rgba(59,130,246,0.3)" },
    assigned:   { bg: "rgba(139,92,246,0.15)",  fg: "#a78bfa", bd: "rgba(139,92,246,0.3)" },
  };
  const st = map[s] ?? { bg: "rgba(148,163,184,0.15)", fg: "#94a3b8", bd: "rgba(148,163,184,0.3)" };
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 20,
      fontSize: 12, fontWeight: 700,
      background: st.bg, color: st.fg, border: `1px solid ${st.bd}`,
    }}>
      {status ?? "\u2014"}
    </span>
  );
}

// ── Stat card config ─────────────────────────────────────────────────────────

const STAT_CARDS = [
  { key: "totalUsers",     label: "Total Users",    icon: "\u{1F465}", color: "#3b82f6" },
  { key: "totalCustomers", label: "Customers",      icon: "\u{1F464}", color: "#60a5fa" },
  { key: "totalOperators", label: "Operators",       icon: "\u{1F6E0}", color: "#a78bfa" },
  { key: "totalBookings",  label: "Total Bookings",  icon: "\u{1F4CB}", color: "#34d399" },
] as const;

// ── Component ─────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [stats,    setStats]    = useState<LoginStats | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  const [concerns,        setConcerns]        = useState<ConcernRecord[]>([]);
  const [concernsLoading, setConcernsLoading] = useState(true);

  const [feedbackList,     setFeedbackList]     = useState<FeedbackRecord[]>([]);
  const [feedbackLoading,  setFeedbackLoading]  = useState(true);

  // ── Fetch stats ───────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    if (!STATS_URL) {
      setError("VITE_GET_LOGIN_STATS_URL is not configured in .env.local");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(STATS_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setStats(await res.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load stats.");
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Fetch concerns ────────────────────────────────────────────────────────

  const fetchConcerns = useCallback(async () => {
    if (!CONCERNS_URL) { setConcernsLoading(false); return; }
    setConcernsLoading(true);
    try {
      const res = await fetch(CONCERNS_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: ConcernRecord[] = await res.json();
      setConcerns(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch {
      // silently fall back — concerns are supplementary
    } finally {
      setConcernsLoading(false);
    }
  }, []);

  // ── Fetch feedback for sentiment overview ─────────────────────────────────

  const fetchFeedback = useCallback(async () => {
    if (!FEEDBACK_URL) { setFeedbackLoading(false); return; }
    setFeedbackLoading(true);
    try {
      const res = await fetch(FEEDBACK_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setFeedbackList(await res.json());
    } catch {
      // silently fall back
    } finally {
      setFeedbackLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchConcerns();
    fetchFeedback();
  }, [fetchStats, fetchConcerns, fetchFeedback]);

  const refreshAll = () => { fetchStats(); fetchConcerns(); fetchFeedback(); };

  // ── Sentiment breakdown ───────────────────────────────────────────────────

  const sentimentCounts = { POSITIVE: 0, NEGATIVE: 0, NEUTRAL: 0 };
  let avgRating = 0;
  if (feedbackList.length > 0) {
    feedbackList.forEach(fb => {
      sentimentCounts[fb.sentimentLabel] = (sentimentCounts[fb.sentimentLabel] || 0) + 1;
      avgRating += fb.rating;
    });
    avgRating = Math.round((avgRating / feedbackList.length) * 10) / 10;
  }

  // Concerns needing attention: open or assigned
  const openConcerns = concerns.filter(c => {
    const s = c.status?.toLowerCase();
    return s === "open" || s === "assigned" || s === "pending";
  });

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Layout>
      {/* ── Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
        <div className="page-heading" style={{ marginBottom: 0 }}>
          <h1>Admin Dashboard</h1>
          <p>System overview &mdash; Dispatch Operators only</p>
        </div>
        <button
          className="btn-primary"
          onClick={refreshAll}
          disabled={loading}
          style={{ fontSize: 13, padding: "8px 18px", whiteSpace: "nowrap" }}
        >
          {loading ? "Refreshing..." : "Refresh All"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && !error && <div className="empty-state">Loading stats...</div>}

      {!loading && stats && (
        <>
          {/* ── Stat Cards ── */}
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
            gap: 16, marginBottom: 28,
          }}>
            {STAT_CARDS.map(({ key, label, icon, color }) => (
              <div key={key} className="stat-card" style={{
                position: "relative", overflow: "hidden",
                borderTop: `3px solid ${color}`,
              }}>
                <div style={{
                  position: "absolute", top: 12, right: 16,
                  fontSize: 28, opacity: 0.15,
                }}>
                  {icon}
                </div>
                <div className="stat-value" style={{ color }}>
                  {stats[key]}
                </div>
                <div className="stat-label">{label}</div>
              </div>
            ))}
          </div>

          {/* ── Sentiment Analysis Overview ── */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="section-title">Sentiment Analysis Overview</div>
            {feedbackLoading ? (
              <div className="empty-state">Loading feedback data...</div>
            ) : feedbackList.length === 0 ? (
              <div className="empty-state">
                {FEEDBACK_URL ? "No feedback data yet." : "Configure VITE_GET_FEEDBACK_URL to see sentiment data."}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
                <div style={{
                  background: "#07111f", borderRadius: 8, padding: 20, textAlign: "center",
                  border: "1px solid #1a3a52",
                }}>
                  <div style={{ fontSize: 32, fontWeight: 700, color: "#f59e0b", marginBottom: 4 }}>
                    {avgRating}
                  </div>
                  <div style={{ fontSize: 12, color: "#4e6a80", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.05em" }}>
                    Avg Rating
                  </div>
                  <div style={{ color: "#f59e0b", letterSpacing: 1, marginTop: 4 }}>
                    {"\u2605".repeat(Math.round(avgRating))}{"\u2606".repeat(5 - Math.round(avgRating))}
                  </div>
                </div>
                {([
                  { label: "Positive", key: "POSITIVE" as const, color: "#22c55e" },
                  { label: "Neutral",  key: "NEUTRAL" as const,  color: "#94a3b8" },
                  { label: "Negative", key: "NEGATIVE" as const, color: "#ef4444" },
                ]).map(s => {
                  const count = sentimentCounts[s.key];
                  const pct = feedbackList.length > 0 ? Math.round((count / feedbackList.length) * 100) : 0;
                  return (
                    <div key={s.key} style={{
                      background: "#07111f", borderRadius: 8, padding: 20, textAlign: "center",
                      border: "1px solid #1a3a52",
                    }}>
                      <div style={{ fontSize: 32, fontWeight: 700, color: s.color, marginBottom: 4 }}>
                        {count}
                      </div>
                      <div style={{ fontSize: 12, color: "#4e6a80", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.05em" }}>
                        {s.label}
                      </div>
                      <div style={{
                        marginTop: 8, height: 4, borderRadius: 2,
                        background: "rgba(255,255,255,0.05)", overflow: "hidden",
                      }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: s.color, borderRadius: 2 }} />
                      </div>
                      <div style={{ fontSize: 11, color: "#4e6a80", marginTop: 4 }}>{pct}%</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Concerns Needing Attention ── */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div className="section-title" style={{ marginBottom: 0 }}>Concerns Needing Attention</div>
              {openConcerns.length > 0 && (
                <span style={{
                  display: "inline-block", padding: "2px 10px", borderRadius: 20,
                  fontSize: 12, fontWeight: 700,
                  background: "rgba(245,158,11,0.15)", color: "#f59e0b",
                  border: "1px solid rgba(245,158,11,0.3)",
                }}>
                  {openConcerns.length} open
                </span>
              )}
            </div>

            {concernsLoading ? (
              <div className="empty-state">Loading concerns...</div>
            ) : openConcerns.length === 0 ? (
              <div className="empty-state">
                {CONCERNS_URL ? "No open concerns. All clear!" : "Configure VITE_GET_CUSTOMER_CONCERNS_URL to see concerns."}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>User</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openConcerns.slice(0, 10).map(c => (
                      <tr key={c.concernId}>
                        <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{c.concernId}</td>
                        <td style={{ fontSize: 13 }}>{c.userId}</td>
                        <td style={{ fontSize: 13 }}>{c.subject}</td>
                        <td><StatusBadge status={c.status} /></td>
                        <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDate(c.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ── Two tables side by side ── */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }}>

            {/* Recent Registrations */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div className="section-title" style={{ marginBottom: 0 }}>Recent Registrations</div>
                <span style={{ fontSize: 12, color: "#4e6a80" }}>
                  {stats.recentRegistrations.length} shown
                </span>
              </div>

              {stats.recentRegistrations.length === 0 ? (
                <div className="empty-state">No registrations yet.</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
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
                </div>
              )}
            </div>

            {/* Recent Bookings */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div className="section-title" style={{ marginBottom: 0 }}>Recent Bookings</div>
                <span style={{ fontSize: 12, color: "#4e6a80" }}>
                  {stats.recentBookings.length} shown
                </span>
              </div>

              {stats.recentBookings.length === 0 ? (
                <div className="empty-state">No bookings yet.</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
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
                            {b.date ? formatDate(b.date) : "\u2014"}
                          </td>
                          <td><StatusBadge status={b.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>

          {/* ── Recent Feedback ── */}
          {feedbackList.length > 0 && (
            <div className="card" style={{ marginTop: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div className="section-title" style={{ marginBottom: 0 }}>Recent Feedback</div>
                <span style={{ fontSize: 12, color: "#4e6a80" }}>{feedbackList.length} total</span>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Service</th>
                      <th>Rating</th>
                      <th>Feedback</th>
                      <th>Sentiment</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackList.slice(0, 8).map(fb => (
                      <tr key={fb.feedbackId}>
                        <td style={{ fontSize: 13 }}>{fb.userId}</td>
                        <td style={{ fontSize: 13, whiteSpace: "nowrap" }}>{fb.serviceName}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <span style={{ color: "#f59e0b", letterSpacing: 1 }}>
                            {"\u2605".repeat(fb.rating)}{"\u2606".repeat(5 - fb.rating)}
                          </span>
                        </td>
                        <td style={{ maxWidth: 260, fontSize: 13 }}>{fb.feedbackText}</td>
                        <td>
                          <span className={`badge badge-${fb.sentimentLabel.toLowerCase()}`}>
                            {fb.sentimentLabel}
                          </span>
                        </td>
                        <td style={{ whiteSpace: "nowrap", color: "#4e6a80", fontSize: 13 }}>
                          {formatDate(fb.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </Layout>
  );
}
