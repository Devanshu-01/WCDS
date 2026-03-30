import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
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
  concernText: string;
  status: string;
  createdAt: string;
  response?: string;
  operatorResponse?: string;
  respondedBy?: string;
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
const RESPOND_URL  = import.meta.env.VITE_RESPOND_CONCERN_URL   as string;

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
  const { user } = useAuth();
  const operatorId = user?.userId ?? "";

  const [stats,    setStats]    = useState<LoginStats | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  const [concerns,        setConcerns]        = useState<ConcernRecord[]>([]);
  const [concernsLoading, setConcernsLoading] = useState(true);

  const [feedbackList,     setFeedbackList]     = useState<FeedbackRecord[]>([]);
  const [feedbackLoading,  setFeedbackLoading]  = useState(true);

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleRespond = async (concernId: string) => {
    if (!replyText.trim()) return;
    setReplying(true);
    try {
      if (RESPOND_URL) {
        const res = await fetch(RESPOND_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ concernId, respondedBy: operatorId, operatorResponse: replyText.trim() }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Server returned ${res.status}`);
        }
      }
      showToast(`Response sent for ${concernId}.`);
      setReplyingTo(null);
      setReplyText("");
      fetchConcerns();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to send response.", "error");
    } finally {
      setReplying(false);
    }
  };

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

  const [showResolved, setShowResolved] = useState(false);

  // Concerns needing attention: open or assigned
  const openConcerns = concerns.filter(c => {
    const s = c.status?.toLowerCase();
    return s === "open" || s === "assigned" || s === "pending";
  });
  const resolvedConcerns = concerns.filter(c => c.status?.toLowerCase() === "resolved");

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Layout>
      {/* ── Toast ── */}
      {toast && (
        <div style={{
          position: "fixed", top: 24, right: 24, zIndex: 2000,
          background: toast.type === "error" ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)",
          border: `1px solid ${toast.type === "error" ? "rgba(239,68,68,0.4)" : "rgba(16,185,129,0.4)"}`,
          color: toast.type === "error" ? "#ef4444" : "#10b981",
          borderRadius: 10, padding: "14px 22px", fontSize: 14, fontWeight: 600,
          backdropFilter: "blur(12px)", boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
        }}>
          {toast.message}
        </div>
      )}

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

          {/* ── Feedback Sentiment Distribution Chart ── */}
          {!feedbackLoading && feedbackList.length > 0 && (
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="section-title">Feedback Sentiment Distribution</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, alignItems: "center" }}>

                {/* Bar chart */}
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {([
                    { label: "Positive", key: "POSITIVE" as const, color: "#22c55e" },
                    { label: "Neutral",  key: "NEUTRAL" as const,  color: "#94a3b8" },
                    { label: "Negative", key: "NEGATIVE" as const, color: "#ef4444" },
                  ]).map(s => {
                    const count = sentimentCounts[s.key];
                    const pct = feedbackList.length > 0 ? Math.round((count / feedbackList.length) * 100) : 0;
                    return (
                      <div key={s.key}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: s.color }}>{s.label}</span>
                          <span style={{ fontSize: 13, color: "#4e6a80" }}>{count} ({pct}%)</span>
                        </div>
                        <div style={{
                          height: 24, borderRadius: 6,
                          background: "rgba(255,255,255,0.04)", overflow: "hidden",
                          border: "1px solid rgba(255,255,255,0.05)",
                        }}>
                          <div style={{
                            height: "100%", width: `${pct}%`, background: s.color,
                            borderRadius: 6, transition: "width 0.6s ease",
                            minWidth: pct > 0 ? 8 : 0,
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Donut chart */}
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
                  {(() => {
                    const total = feedbackList.length;
                    const pos = Math.round((sentimentCounts.POSITIVE / total) * 100);
                    const neu = Math.round((sentimentCounts.NEUTRAL / total) * 100);
                    const neg = 100 - pos - neu;
                    return (
                      <div style={{ position: "relative", width: 180, height: 180 }}>
                        <svg viewBox="0 0 36 36" style={{ width: 180, height: 180, transform: "rotate(-90deg)" }}>
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="3.2" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#22c55e" strokeWidth="3.2"
                            strokeDasharray={`${pos} ${100 - pos}`} strokeDashoffset="0" strokeLinecap="round" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#94a3b8" strokeWidth="3.2"
                            strokeDasharray={`${neu} ${100 - neu}`} strokeDashoffset={`${-pos}`} strokeLinecap="round" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#ef4444" strokeWidth="3.2"
                            strokeDasharray={`${neg} ${100 - neg}`} strokeDashoffset={`${-(pos + neu)}`} strokeLinecap="round" />
                        </svg>
                        <div style={{
                          position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                          alignItems: "center", justifyContent: "center",
                        }}>
                          <div style={{ fontSize: 28, fontWeight: 700, color: "#fff" }}>{total}</div>
                          <div style={{ fontSize: 11, color: "#4e6a80", textTransform: "uppercase", fontWeight: 600 }}>
                            Total
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginLeft: 24 }}>
                    {([
                      { label: "Positive", color: "#22c55e", count: sentimentCounts.POSITIVE },
                      { label: "Neutral", color: "#94a3b8", count: sentimentCounts.NEUTRAL },
                      { label: "Negative", color: "#ef4444", count: sentimentCounts.NEGATIVE },
                    ]).map(s => (
                      <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: s.color }} />
                        <span style={{ fontSize: 13, color: "#94b4cc" }}>{s.label}: {s.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Concerns Needing Attention ── */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div className="section-title" style={{ marginBottom: 0 }}>Concerns Needing Attention</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
                {resolvedConcerns.length > 0 && (
                  <button
                    onClick={() => setShowResolved(!showResolved)}
                    style={{
                      display: "inline-block", padding: "2px 10px", borderRadius: 20,
                      fontSize: 12, fontWeight: 700,
                      background: "rgba(34,197,94,0.15)", color: "#22c55e",
                      border: "1px solid rgba(34,197,94,0.3)",
                      cursor: "pointer",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(34,197,94,0.25)"}
                    onMouseLeave={e => e.currentTarget.style.background = "rgba(34,197,94,0.15)"}
                  >
                    {showResolved ? "Hide" : "Show"} {resolvedConcerns.length} resolved
                  </button>
                )}
              </div>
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
                      <th style={{ minWidth: 200 }}>Concern</th>
                      <th>Status</th>
                      <th>Submitted</th>
                      <th style={{ minWidth: 200 }}>Respond</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openConcerns.slice(0, 10).map(c => {
                      const text = c.concernText || c.subject || "";
                      const truncated = text.length > 40 ? text.slice(0, 40) + "..." : text;
                      return (
                        <tr key={c.concernId}>
                          <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{c.concernId}</td>
                          <td style={{ fontSize: 13 }}>{c.userId}</td>
                          <td style={{ fontSize: 13 }}>
                            <span title={text.length > 40 ? text : undefined} style={{
                              cursor: text.length > 40 ? "help" : "default",
                            }}>
                              {truncated}
                            </span>
                          </td>
                          <td><StatusBadge status={c.status} /></td>
                          <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDate(c.createdAt)}</td>
                          <td style={{ fontSize: 13 }}>
                            {(c.operatorResponse || c.response) ? (
                              <div>
                                <div style={{ fontSize: 12, color: "#4e6a80", marginBottom: 4 }}>
                                  {"\u2192"} {c.respondedBy || operatorId}: <span style={{ color: "#94b4cc" }}>{c.operatorResponse || c.response}</span>
                                </div>
                                <span style={{ color: "#22c55e", fontSize: 12, fontWeight: 700 }}>
                                  Responded {"\u2713"}
                                </span>
                              </div>
                            ) : replyingTo === c.concernId ? (
                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <input
                                  type="text"
                                  placeholder="Type response..."
                                  value={replyText}
                                  onChange={e => setReplyText(e.target.value)}
                                  onKeyDown={e => { if (e.key === "Enter") handleRespond(c.concernId); if (e.key === "Escape") { setReplyingTo(null); setReplyText(""); } }}
                                  style={{ fontSize: 13, padding: "4px 8px", flex: 1, minWidth: 120 }}
                                  autoFocus
                                  disabled={replying}
                                />
                                <button
                                  className="btn-primary"
                                  style={{ fontSize: 12, padding: "4px 10px" }}
                                  onClick={() => handleRespond(c.concernId)}
                                  disabled={replying || !replyText.trim()}
                                >{replying ? "..." : "Send"}</button>
                                <button
                                  style={{ background: "none", border: "none", color: "#4e6a80", fontSize: 16, cursor: "pointer" }}
                                  onClick={() => { setReplyingTo(null); setReplyText(""); }}
                                >&times;</button>
                              </div>
                            ) : (
                              <button
                                onClick={() => { setReplyingTo(c.concernId); setReplyText(""); }}
                                style={{
                                  background: "transparent", border: "1px solid rgba(96,165,250,0.4)",
                                  borderRadius: 6, padding: "4px 12px", fontSize: 12, fontWeight: 600,
                                  color: "#60a5fa", cursor: "pointer",
                                }}
                              >Respond</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Resolved Concerns (toggled) ── */}
            {showResolved && resolvedConcerns.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#22c55e", marginBottom: 12 }}>
                  Resolved Concerns
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th style={{ minWidth: 200 }}>Concern</th>
                        <th>Status</th>
                        <th style={{ minWidth: 200 }}>Operator Response</th>
                        <th>Resolved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resolvedConcerns.map(c => {
                        const text = c.concernText || c.subject || "";
                        const truncated = text.length > 40 ? text.slice(0, 40) + "..." : text;
                        return (
                          <tr key={c.concernId}>
                            <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{c.concernId}</td>
                            <td style={{ fontSize: 13 }}>{c.userId}</td>
                            <td style={{ fontSize: 13 }}>
                              <span title={text.length > 40 ? text : undefined} style={{
                                cursor: text.length > 40 ? "help" : "default",
                              }}>
                                {truncated}
                              </span>
                            </td>
                            <td><StatusBadge status={c.status} /></td>
                            <td style={{ fontSize: 13, color: "#94b4cc" }}>
                              {(c.operatorResponse || c.response)
                                ? <span>{"\u2192"} {c.respondedBy || "Operator"}: {c.operatorResponse || c.response}</span>
                                : <span style={{ color: "#4e6a80" }}>No response recorded</span>}
                            </td>
                            <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDate(c.createdAt)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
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
