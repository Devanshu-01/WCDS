import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import Layout from "@/components/layout/Layout";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Booking {
  bookingRef: string;
  serviceName: string;
  date: string;
  time?: string;
  duration?: number;
  estimatedCost?: number;
  status: string;
  createdAt?: string;
}

interface Concern {
  concernId: string;
  subject: string;
  concernText: string;
  bookingRef?: string;
  description: string;
  status: string;
  createdAt: string;
  response?: string;
  operatorResponse?: string;
}

interface FeedbackDoc {
  feedbackId: string;
  userId: string;
  serviceName: string;
  rating: number;
  feedbackText: string;
  sentimentLabel: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  createdAt: string;
  response?: string;
  operatorResponse?: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const BOOKINGS_URL = import.meta.env.VITE_GET_CUSTOMER_BOOKINGS_URL as string;
const CONCERNS_URL = import.meta.env.VITE_GET_CUSTOMER_CONCERNS_URL as string;
const SUBMIT_CONCERN_URL = import.meta.env.VITE_SUBMIT_CONCERN_URL as string;
const FEEDBACK_URL = import.meta.env.VITE_GET_FEEDBACK_URL as string;
const UPDATE_BOOKING_URL = import.meta.env.VITE_UPDATE_BOOKING_URL as string;

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
const ONE_HOUR_MS = 1 * 60 * 60 * 1000;

function isModifiable(status: string) {
  const s = status?.toLowerCase();
  return s === "pending" || s === "confirmed";
}

function getBookingDateTime(date: string, time?: string): Date {
  return new Date(`${date}T${time || "00:00"}`);
}

function isWithinWindow(date: string, time: string | undefined, windowMs: number): boolean {
  return getBookingDateTime(date, time).getTime() - Date.now() < windowMs;
}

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
    inprogress:              { bg: "rgba(245,158,11,0.15)",  fg: "#f59e0b", bd: "rgba(245,158,11,0.3)" },
    "cancelled by customer": { bg: "rgba(239,68,68,0.15)",   fg: "#ef4444", bd: "rgba(239,68,68,0.3)" },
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

function ConcernModal({ userId, bookings, onClose, onSubmitted }: {
  userId: string;
  bookings: Booking[];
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
            <select value={bookingRef} onChange={e => setBookingRef(e.target.value)}>
              <option value="">Select a booking...</option>
              {bookings.length === 0 ? (
                <option disabled>No bookings found</option>
              ) : (
                bookings.map(b => (
                  <option key={b.bookingRef} value={b.bookingRef}>
                    {b.bookingRef} — {b.serviceName}
                  </option>
                ))
              )}
            </select>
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
  const [editingConcernId, setEditingConcernId] = useState<string | null>(null);
  const [editConcernText, setEditConcernText] = useState("");
  const [concernMenuOpen, setConcernMenuOpen] = useState<string | null>(null);
  const [bookingMenuOpen, setBookingMenuOpen] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const concernMenuBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const bookingMenuBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [deleteConcernTarget, setDeleteConcernTarget] = useState<Concern | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [updating, setUpdating] = useState(false);

  const userId = user?.userId ?? "";
  const userRole = user?.userRole ?? "customer";

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const updateBookingApi = async (payload: Record<string, string>) => {
    if (!UPDATE_BOOKING_URL) return false;
    const res = await fetch(UPDATE_BOOKING_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Server returned ${res.status}`);
    }
    return true;
  };

  const handleCancelClick = (b: Booking) => {
    if (isWithinWindow(b.date, b.time, THREE_HOURS_MS)) {
      showToast("Cannot cancel within 3 hours of scheduled time.", "error");
      return;
    }
    setCancelTarget(b);
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    setUpdating(true);
    try {
      const persisted = await updateBookingApi({ bookingRef: cancelTarget.bookingRef, status: "Cancelled by Customer" });
      setBookings(prev => prev.map(bk =>
        bk.bookingRef === cancelTarget.bookingRef ? { ...bk, status: "Cancelled by Customer" } : bk
      ));
      showToast(
        `Booking ${cancelTarget.bookingRef} has been cancelled.${!persisted ? " (changes not persisted)" : ""}`
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to cancel booking.", "error");
    } finally {
      setUpdating(false);
      setCancelTarget(null);
    }
  };

  const handleRescheduleOpen = (b: Booking) => {
    if (isWithinWindow(b.date, b.time, ONE_HOUR_MS)) {
      showToast("Cannot reschedule within 1 hour of scheduled time.", "error");
      return;
    }
    setRescheduleTarget(b);
    setNewDate(b.date);
    setNewTime(b.time ?? "");
  };

  const handleRescheduleSubmit = async () => {
    if (!rescheduleTarget || !newDate || !newTime) return;
    if (isWithinWindow(newDate, newTime, ONE_HOUR_MS)) {
      showToast("New time must be at least 1 hour from now.", "error");
      return;
    }
    setUpdating(true);
    try {
      const persisted = await updateBookingApi({ bookingRef: rescheduleTarget.bookingRef, date: newDate, time: newTime, status: "Pending" });
      setBookings(prev => prev.map(bk =>
        bk.bookingRef === rescheduleTarget.bookingRef
          ? { ...bk, date: newDate, time: newTime, status: "Pending" }
          : bk
      ));
      showToast(
        `Booking ${rescheduleTarget.bookingRef} rescheduled to ${newDate} at ${newTime}.${!persisted ? " (changes not persisted)" : ""}`
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to reschedule booking.", "error");
    } finally {
      setUpdating(false);
      setRescheduleTarget(null);
    }
  };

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
      const data = await res.json();
      console.log("Raw concerns data:", data);
      setConcerns(data);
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
      console.log("Raw feedback data:", all);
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

  const activeBookings = bookings.filter(b => {
    const s = b.status?.toLowerCase();
    return s === "pending" || s === "confirmed";
  }).length;
  const confirmedBookings = bookings.filter(b => b.status?.toLowerCase() === "confirmed").length;
  const pendingBookings = bookings.filter(b => b.status?.toLowerCase() === "pending").length;
  const cancelledBookings = bookings.filter(b => {
    const s = b.status?.toLowerCase();
    return s === "cancelled" || s === "cancelled by customer";
  }).length;

  // ── Render ────────────────────────────────────────────────────────────────

  const dateTimeStyle: React.CSSProperties = { colorScheme: "dark" };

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
          animation: "fadeIn 0.2s ease",
        }}>
          {toast.message}
        </div>
      )}

      {/* ── Cancel Confirmation Modal ── */}
      {cancelTarget && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
        }} onClick={() => !updating && setCancelTarget(null)}>
          <div style={{
            background: "#0d1e30", border: "1px solid #1a3a52", borderRadius: 12,
            padding: 32, width: "100%", maxWidth: 420, textAlign: "center",
          }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.8 }}>{"\u26A0"}</div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: "0 0 12px" }}>
              Cancel Booking?
            </h2>
            <p style={{ fontSize: 14, color: "#94b4cc", marginBottom: 8, lineHeight: 1.6 }}>
              Are you sure you want to cancel booking{" "}
              <strong style={{ fontFamily: "monospace", color: "#fff" }}>{cancelTarget.bookingRef}</strong>?
            </p>
            <p style={{ fontSize: 13, color: "#ef4444", marginBottom: 24 }}>
              This cannot be undone.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button onClick={() => setCancelTarget(null)} disabled={updating} style={{
                background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
                padding: "10px 20px", color: "#94b4cc", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>Keep Booking</button>
              <button onClick={handleCancelConfirm} disabled={updating} style={{
                background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)",
                borderRadius: 6, padding: "10px 20px", color: "#ef4444",
                fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>
                {updating ? "Cancelling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reschedule Modal ── */}
      {rescheduleTarget && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
        }} onClick={() => setRescheduleTarget(null)}>
          <div style={{
            background: "#0d1e30", border: "1px solid #1a3a52", borderRadius: 12,
            padding: 32, width: "100%", maxWidth: 420,
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: 0 }}>
                Reschedule Booking
              </h2>
              <button onClick={() => setRescheduleTarget(null)} style={{
                background: "none", border: "none", color: "#4e6a80", fontSize: 20, cursor: "pointer",
              }}>&times;</button>
            </div>
            <div style={{ fontSize: 13, color: "#4e6a80", marginBottom: 20 }}>
              Ref: <span style={{ fontFamily: "monospace", color: "#94b4cc" }}>{rescheduleTarget.bookingRef}</span>
              {" \u2014 "}{rescheduleTarget.serviceName}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
              <div className="form-group">
                <label>New Date</label>
                <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} style={dateTimeStyle} />
              </div>
              <div className="form-group">
                <label>New Time</label>
                <input type="time" value={newTime} onChange={e => setNewTime(e.target.value)} style={dateTimeStyle} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <button onClick={() => setRescheduleTarget(null)} style={{
                background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
                padding: "10px 20px", color: "#94b4cc", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>Cancel</button>
              <button className="btn-primary" onClick={handleRescheduleSubmit}
                disabled={!newDate || !newTime || updating}>
                {updating ? "Updating..." : "Confirm Reschedule"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Concern Modal ── */}
      {showConcernModal && (
        <ConcernModal
          userId={userId}
          bookings={bookings}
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
          { label: "Active Bookings", value: activeBookings,    color: "#3b82f6", icon: "\uD83D\uDCCB" },
          { label: "Confirmed",       value: confirmedBookings, color: "#22c55e", icon: "\u2713" },
          { label: "Pending",         value: pendingBookings,   color: "#f59e0b", icon: "\u23F3" },
          { label: "Cancelled",       value: cancelledBookings, color: "#ef4444", icon: "\u2716" },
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
          { to: "/book-service", icon: "\u2709", label: "Book Service", color: "#3b82f6" },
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
          <div className="scrollable-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Booking Ref</th>
                  <th>Service</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Duration</th>
                  <th>Cost</th>
                  <th>Status</th>
                  <th style={{ width: 60, textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.bookingRef}>
                    <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{b.bookingRef}</td>
                    <td style={{ fontSize: 13 }}>{b.serviceName}</td>
                    <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{b.date ? formatDate(b.date) : "\u2014"}</td>
                    <td style={{ color: "#4e6a80", fontSize: 13 }}>{b.time ?? "\u2014"}</td>
                    <td style={{ fontSize: 13, color: "#94b4cc" }}>{b.duration ? `${b.duration} hr${b.duration > 1 ? "s" : ""}` : "\u2014"}</td>
                    <td style={{ fontSize: 13, fontWeight: 600, color: "#60a5fa" }}>{b.estimatedCost != null ? `$${b.estimatedCost}` : "\u2014"}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td style={{ textAlign: "center" }}>
                      {isModifiable(b.status) && (
                        <button
                          ref={el => { bookingMenuBtnRefs.current[b.bookingRef] = el; }}
                          onClick={() => {
                            if (bookingMenuOpen === b.bookingRef) {
                              setBookingMenuOpen(null);
                            } else {
                              const rect = bookingMenuBtnRefs.current[b.bookingRef]?.getBoundingClientRect();
                              if (rect) setMenuPos({ top: rect.bottom + 4, left: rect.right - 180 });
                              setBookingMenuOpen(b.bookingRef);
                              setConcernMenuOpen(null);
                            }
                          }}
                          style={{
                            background: bookingMenuOpen === b.bookingRef ? "rgba(96,165,250,0.1)" : "transparent",
                            border: "1px solid rgba(96,165,250,0.25)",
                            borderRadius: 6, padding: "4px 12px", fontSize: 18, color: "#94b4cc",
                            cursor: "pointer", lineHeight: 1, letterSpacing: 1,
                          }}
                        >
                          {"\u22EF"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Booking actions dropdown — rendered via portal */}
        {bookingMenuOpen && createPortal(
          <>
            <div
              style={{ position: "fixed", inset: 0, zIndex: 9998 }}
              onClick={() => setBookingMenuOpen(null)}
            />
            <div style={{
              position: "fixed",
              top: menuPos.top,
              left: menuPos.left,
              zIndex: 9999,
              background: "#0d1e30",
              border: "1px solid rgba(96,165,250,0.3)",
              borderRadius: 8,
              boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
              minWidth: 180,
              overflow: "hidden",
            }}>
              {(() => {
                const b = bookings.find(bk => bk.bookingRef === bookingMenuOpen);
                if (!b) return null;
                const cancelDisabled = isWithinWindow(b.date, b.time, THREE_HOURS_MS);
                const rescheduleDisabled = isWithinWindow(b.date, b.time, ONE_HOUR_MS);
                return (
                  <>
                    <button
                      onClick={() => {
                        setBookingMenuOpen(null);
                        if (!rescheduleDisabled) handleRescheduleOpen(b);
                      }}
                      disabled={rescheduleDisabled}
                      style={{
                        display: "block", width: "100%", textAlign: "left",
                        background: "transparent", border: "none",
                        padding: "11px 18px", fontSize: 13,
                        color: rescheduleDisabled ? "#2a3a4a" : "#94b4cc",
                        cursor: rescheduleDisabled ? "default" : "pointer",
                      }}
                      onMouseEnter={e => { if (!rescheduleDisabled) e.currentTarget.style.background = "rgba(96,165,250,0.1)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
                    >
                      Reschedule{rescheduleDisabled ? " (too late)" : ""}
                    </button>
                    <button
                      onClick={() => {
                        setBookingMenuOpen(null);
                        if (!cancelDisabled) handleCancelClick(b);
                      }}
                      disabled={cancelDisabled}
                      style={{
                        display: "block", width: "100%", textAlign: "left",
                        background: "transparent", border: "none",
                        padding: "11px 18px", fontSize: 13,
                        color: cancelDisabled ? "#2a3a4a" : "#ef4444",
                        cursor: cancelDisabled ? "default" : "pointer",
                      }}
                      onMouseEnter={e => { if (!cancelDisabled) e.currentTarget.style.background = "rgba(239,68,68,0.08)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
                    >
                      Cancel{cancelDisabled ? " (too late)" : ""}
                    </button>
                  </>
                );
              })()}
            </div>
          </>,
          document.body
        )}

        {!bookingsLoading && bookings.length > 0 && (
          <div style={{
            marginTop: 14, padding: "10px 14px", fontSize: 12, color: "#4e6a80",
            background: "rgba(96,165,250,0.05)", borderRadius: 8,
            border: "1px solid rgba(96,165,250,0.1)",
          }}>
            Cancellations and reschedules must be made at least 3 hours before the scheduled service time.
          </div>
        )}
      </div>

      {/* ── Delete Concern Confirmation ── */}
      {deleteConcernTarget && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
        }} onClick={() => setDeleteConcernTarget(null)}>
          <div style={{
            background: "#0d1e30", border: "1px solid #1a3a52", borderRadius: 12,
            padding: 32, width: "100%", maxWidth: 420, textAlign: "center",
          }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.8 }}>{"\u26A0"}</div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: "0 0 12px" }}>Delete Concern?</h2>
            <p style={{ fontSize: 14, color: "#94b4cc", marginBottom: 8 }}>
              Are you sure you want to delete concern{" "}
              <strong style={{ fontFamily: "monospace", color: "#fff" }}>{deleteConcernTarget.concernId}</strong>?
            </p>
            <p style={{ fontSize: 13, color: "#ef4444", marginBottom: 24 }}>This cannot be undone.</p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button onClick={() => setDeleteConcernTarget(null)} style={{
                background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
                padding: "10px 20px", color: "#94b4cc", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>Keep</button>
              <button onClick={() => {
                setConcerns(prev => prev.filter(c => c.concernId !== deleteConcernTarget.concernId));
                showToast(`Concern ${deleteConcernTarget.concernId} deleted.`);
                setDeleteConcernTarget(null);
              }} style={{
                background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)",
                borderRadius: 6, padding: "10px 20px", color: "#ef4444",
                fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ── My Concerns ── */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="section-title" style={{ marginBottom: 0 }}>My Concerns</div>
            {concerns.length > 0 && (
              <span style={{ fontSize: 12, color: "#4e6a80" }}>
                {concerns.filter(c => c.status?.toLowerCase() !== "resolved").length} active
                {" \u00B7 "}
                {concerns.filter(c => c.status?.toLowerCase() === "resolved").length} resolved
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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
          <div className="scrollable-table">
            <table className="data-table" style={{ minWidth: 700 }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Booking</th>
                  <th style={{ minWidth: 200 }}>Concern</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th style={{ minWidth: 180 }}>Response</th>
                </tr>
              </thead>
              <tbody>
                {concerns.map(c => {
                  const text = c.concernText || c.subject || "";
                  const truncated = text.length > 40 ? text.slice(0, 40) + "..." : text;
                  return (
                  <tr key={c.concernId}>
                    <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{c.concernId}</td>
                    <td style={{ fontFamily: "monospace", color: "#4e6a80", fontSize: 12, whiteSpace: "nowrap" }}>
                      {c.bookingRef || "\u2014"}
                    </td>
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
                        <span style={{ color: "#94b4cc" }}>{c.operatorResponse || c.response}</span>
                      ) : c.status?.toLowerCase() === "resolved" ? (
                        <span style={{ color: "#22c55e", fontWeight: 600 }}>Resolved</span>
                      ) : (
                        <span style={{ color: "#4e6a80" }}>Awaiting response</span>
                      )}
                    </td>
                  </tr>
                  );
                })}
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
          <div className="scrollable-table">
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
