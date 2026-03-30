import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import Layout from "@/components/layout/Layout";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Booking {
  bookingRef: string;
  serviceName: string;
  date: string;
  time?: string;
  status: string;
}

interface Concern {
  concernId: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
  response?: string;
}

interface FeedbackDoc {
  feedbackId: string;
  userId: string;
  serviceName: string;
  rating: number;
  feedbackText: string;
  sentimentLabel: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  createdAt: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const BOOKINGS_URL = import.meta.env.VITE_GET_CUSTOMER_BOOKINGS_URL as string;
const CONCERNS_URL = import.meta.env.VITE_GET_CUSTOMER_CONCERNS_URL as string;
const SUBMIT_CONCERN_URL = import.meta.env.VITE_SUBMIT_CONCERN_URL as string;
const FEEDBACK_URL = import.meta.env.VITE_GET_FEEDBACK_URL as string;

// ── Helpers ───────────────────────────────────────────────────────────────────

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric",
  });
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
    inprogress: { bg: "rgba(245,158,11,0.15)",  fg: "#f59e0b", bd: "rgba(245,158,11,0.3)" },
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

function StarRating({ value }: { value: number }) {
  return (
    <span style={{ color: "#f59e0b", letterSpacing: 1 }}>
      {"\u2605".repeat(value)}{"\u2606".repeat(5 - value)}
    </span>
  );
}

const SENTIMENT_CLASS: Record<string, string> = {
  POSITIVE: "badge badge-positive",
  NEGATIVE: "badge badge-negative",
  NEUTRAL:  "badge badge-neutral",
};

// ── Concern Modal ─────────────────────────────────────────────────────────────

function ConcernModal({ userId, onClose, onSubmitted }: {
  userId: string;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [bookingRef, setBookingRef]     = useState("");
  const [concernText, setConcernText]   = useState("");
  const [submitting, setSubmitting]     = useState(false);
  const [error, setError]               = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingRef.trim() || !concernText.trim()) {
      setError("Booking reference and concern are required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(SUBMIT_CONCERN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, bookingRef, concernText }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server returned ${res.status}`);
      }
      onSubmitted();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
    }} onClick={onClose}>
      <div style={{
        background: "#0d1e30", border: "1px solid #1a3a52", borderRadius: 12,
        padding: 32, width: "100%", maxWidth: 520,
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: 0 }}>Submit a Concern</h2>
          <button onClick={onClose} style={{
            background: "none", border: "none", color: "#4e6a80", fontSize: 20, cursor: "pointer",
          }}>&times;</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Booking Reference</label>
            <input
              type="text"
              placeholder="e.g. BK-20260330-001"
              value={bookingRef}
              onChange={e => setBookingRef(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Concern</label>
            <textarea
              rows={4}
              placeholder="Describe the issue in detail..."
              value={concernText}
              onChange={e => setConcernText(e.target.value)}
              style={{ resize: "vertical" }}
            />
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button type="button" onClick={onClose} style={{
              background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
              padding: "10px 20px", color: "#94b4cc", fontSize: 14, fontWeight: 600, cursor: "pointer",
            }}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Concern"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user } = useAuth();

  const [bookings, setBookings]   = useState<Booking[]>([]);
  const [concerns, setConcerns]   = useState<Concern[]>([]);
  const [feedback, setFeedback]   = useState<FeedbackDoc[]>([]);

  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [concernsLoading, setConcernsLoading] = useState(true);
  const [feedbackLoading, setFeedbackLoading] = useState(true);

  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [concernsError, setConcernsError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const [showConcernModal, setShowConcernModal] = useState(false);

  const userId = user?.userId ?? "";
  const userRole = user?.userRole ?? "customer";

  // ── Data fetching ─────────────────────────────────────────────────────────

  const fetchBookings = useCallback(async () => {
    if (!BOOKINGS_URL) { setBookingsLoading(false); return; }
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const res = await fetch(`${BOOKINGS_URL}?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setBookings(await res.json());
    } catch (err: unknown) {
      setBookingsError(err instanceof Error ? err.message : "Failed to load bookings.");
    } finally {
      setBookingsLoading(false);
    }
  }, [userId]);

  const fetchConcerns = useCallback(async () => {
    if (!CONCERNS_URL) { setConcernsLoading(false); return; }
    setConcernsLoading(true);
    setConcernsError(null);
    try {
      const res = await fetch(`${CONCERNS_URL}?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setConcerns(await res.json());
    } catch (err: unknown) {
      setConcernsError(err instanceof Error ? err.message : "Failed to load concerns.");
    } finally {
      setConcernsLoading(false);
    }
  }, [userId]);

  const fetchFeedback = useCallback(async () => {
    if (!FEEDBACK_URL) { setFeedbackLoading(false); return; }
    setFeedbackLoading(true);
    setFeedbackError(null);
    try {
      const res = await fetch(FEEDBACK_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const all: FeedbackDoc[] = await res.json();
      setFeedback(all.filter(f => f.userId === userId));
    } catch (err: unknown) {
      setFeedbackError(err instanceof Error ? err.message : "Failed to load feedback.");
    } finally {
      setFeedbackLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchBookings();
    fetchConcerns();
    fetchFeedback();
  }, [fetchBookings, fetchConcerns, fetchFeedback]);

  // ── Computed stats ────────────────────────────────────────────────────────

  const openConcerns = concerns.filter(c => c.status?.toLowerCase() === "open").length;
  const resolvedConcerns = concerns.filter(c => c.status?.toLowerCase() === "resolved").length;
  const confirmedBookings = bookings.filter(b => b.status?.toLowerCase() === "confirmed").length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Layout>
      {/* ── Concern Modal ── */}
      {showConcernModal && (
        <ConcernModal
          userId={userId}
          onClose={() => setShowConcernModal(false)}
          onSubmitted={() => {
            setShowConcernModal(false);
            fetchConcerns();
          }}
        />
      )}

      {/* ── Welcome Header ── */}
      <div style={{
        background: "linear-gradient(135deg, rgba(59,130,246,0.12) 0%, rgba(139,92,246,0.08) 100%)",
        border: "1px solid rgba(59,130,246,0.2)",
        borderRadius: 12, padding: "28px 32px", marginBottom: 28,
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#fff", margin: 0, display: "flex", alignItems: "center", gap: 12 }}>
            {greeting()}, {userId}
            <span style={{
              display: "inline-block", padding: "3px 12px", borderRadius: 20,
              fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em",
              background: userRole === "operator" ? "rgba(139,92,246,0.15)" : "rgba(59,130,246,0.15)",
              color: userRole === "operator" ? "#a78bfa" : "#60a5fa",
              border: `1px solid ${userRole === "operator" ? "rgba(139,92,246,0.3)" : "rgba(59,130,246,0.3)"}`,
            }}>
              {userRole}
            </span>
          </h1>
          <p style={{ color: "#4e6a80", fontSize: 14, marginTop: 6 }}>
            Welcome to WinterCloud Dispatch System
          </p>
        </div>
        <div style={{ fontSize: 40, opacity: 0.15 }}>{"\u2744"}</div>
      </div>

      {/* ── Quick Stats ── */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
        gap: 16, marginBottom: 28,
      }}>
        {[
          { label: "Total Bookings", value: bookings.length, color: "#3b82f6", icon: "\uD83D\uDCCB" },
          { label: "Confirmed",      value: confirmedBookings, color: "#22c55e", icon: "\u2713" },
          { label: "Open Concerns",  value: openConcerns,      color: "#f59e0b", icon: "\u26A0" },
          { label: "Resolved",       value: resolvedConcerns,  color: "#8b5cf6", icon: "\u2714" },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderTop: `3px solid ${s.color}`, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 10, right: 14, fontSize: 24, opacity: 0.12 }}>{s.icon}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Quick Actions ── */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
        gap: 16, marginBottom: 32,
      }}>
        {[
          { to: "/feedback",  icon: "\u2709", label: "Submit Feedback",  color: "#3b82f6" },
          { to: "#",          icon: "\u26A0", label: "Report a Concern", color: "#f59e0b", action: () => SUBMIT_CONCERN_URL && setShowConcernModal(true) },
          { to: "/feedback",  icon: "\u2744", label: "View All Feedback", color: "#8b5cf6" },
        ].map(a => (
          <Link key={a.label} to={a.to} style={{
            background: "#0d1e30", border: "1px solid #1a3a52", borderRadius: 10,
            padding: "20px 24px", textDecoration: "none",
            display: "flex", alignItems: "center", gap: 14,
            transition: "border-color 0.15s",
          }}
          onClick={e => { if (a.action) { e.preventDefault(); a.action(); } }}
          onMouseEnter={e => e.currentTarget.style.borderColor = a.color}
          onMouseLeave={e => e.currentTarget.style.borderColor = "#1a3a52"}
          >
            <span style={{ fontSize: 24 }}>{a.icon}</span>
            <span style={{ color: "#d1e3f0", fontSize: 14, fontWeight: 600 }}>{a.label}</span>
          </Link>
        ))}
      </div>

      {/* ── My Bookings ── */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div className="section-title" style={{ marginBottom: 0 }}>My Bookings</div>
          {bookings.length > 0 && (
            <span style={{ fontSize: 12, color: "#4e6a80" }}>
              {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {bookingsLoading && <div className="empty-state">Loading bookings...</div>}
        {bookingsError && <div className="alert alert-error">{bookingsError}</div>}

        {!bookingsLoading && !bookingsError && bookings.length === 0 && (
          <div className="empty-state">
            {BOOKINGS_URL
              ? "No bookings found."
              : "Bookings will appear here once the service is configured."}
          </div>
        )}

        {!bookingsLoading && bookings.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Service</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.bookingRef}>
                    <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{b.bookingRef}</td>
                    <td style={{ fontSize: 13 }}>{b.serviceName}</td>
                    <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{b.date ? formatDate(b.date) : "\u2014"}</td>
                    <td style={{ color: "#4e6a80", fontSize: 13 }}>{b.time ?? "\u2014"}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── My Concerns ── */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div className="section-title" style={{ marginBottom: 0 }}>My Concerns</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {concerns.length > 0 && (
              <span style={{ fontSize: 12, color: "#4e6a80" }}>
                {concerns.length} concern{concerns.length !== 1 ? "s" : ""}
              </span>
            )}
            {SUBMIT_CONCERN_URL && (
              <button
                className="btn-primary"
                onClick={() => setShowConcernModal(true)}
                style={{ fontSize: 12, padding: "6px 14px" }}
              >
                + Submit Concern
              </button>
            )}
          </div>
        </div>

        {concernsLoading && <div className="empty-state">Loading concerns...</div>}
        {concernsError && <div className="alert alert-error">{concernsError}</div>}

        {!concernsLoading && !concernsError && concerns.length === 0 && (
          <div className="empty-state">
            {CONCERNS_URL
              ? "No concerns submitted."
              : "Concerns will appear here once the service is configured."}
          </div>
        )}

        {!concernsLoading && concerns.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Response</th>
                </tr>
              </thead>
              <tbody>
                {concerns.map(c => (
                  <tr key={c.concernId}>
                    <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{c.concernId}</td>
                    <td style={{ fontSize: 13 }}>{c.subject}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDate(c.createdAt)}</td>
                    <td style={{ fontSize: 13, maxWidth: 240, color: "#94b4cc" }}>
                      {c.response ?? <span style={{ color: "#4e6a80" }}>Awaiting response</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── My Feedback ── */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div className="section-title" style={{ marginBottom: 0 }}>My Feedback</div>
          <Link to="/feedback" style={{
            color: "#60a5fa", textDecoration: "none", fontSize: 13, fontWeight: 600,
          }}>
            Submit new &rarr;
          </Link>
        </div>

        {feedbackLoading && <div className="empty-state">Loading feedback...</div>}
        {feedbackError && <div className="alert alert-error">{feedbackError}</div>}

        {!feedbackLoading && !feedbackError && feedback.length === 0 && (
          <div className="empty-state">
            {FEEDBACK_URL
              ? "You haven\u2019t submitted any feedback yet."
              : "Feedback will appear here once the service is configured."}
          </div>
        )}

        {!feedbackLoading && feedback.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Rating</th>
                  <th>Feedback</th>
                  <th>Sentiment</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {feedback.map(fb => (
                  <tr key={fb.feedbackId}>
                    <td style={{ whiteSpace: "nowrap", fontSize: 13 }}>{fb.serviceName}</td>
                    <td style={{ whiteSpace: "nowrap" }}><StarRating value={fb.rating} /></td>
                    <td style={{ maxWidth: 280, fontSize: 13 }}>{fb.feedbackText}</td>
                    <td>
                      <span className={SENTIMENT_CLASS[fb.sentimentLabel]}>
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
        )}
      </div>
    </Layout>
  );
}
