import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import Layout from "@/components/layout/Layout";

// ── Types ─────────────────────────────────────────────────────────────────────

interface FeedbackDoc {
  feedbackId: string;
  userId: string;
  bookingRef: string;
  feedbackText: string;
  rating: number;
  serviceName: string;
  sentimentScore: number;
  sentimentMagnitude: number;
  sentimentLabel: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  createdAt: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const SUBMIT_URL   = import.meta.env.VITE_SUBMIT_FEEDBACK_URL        as string;
const GET_URL      = import.meta.env.VITE_GET_FEEDBACK_URL           as string;
const BOOKINGS_URL = import.meta.env.VITE_GET_CUSTOMER_BOOKINGS_URL  as string;

const SERVICE_OPTIONS = [
  "Residential Snow Removal",
  "Commercial De-icing",
  "Driveway Clearing",
];

const SENTIMENT_STYLE: Record<FeedbackDoc["sentimentLabel"], string> = {
  POSITIVE: "badge badge-positive",
  NEGATIVE: "badge badge-negative",
  NEUTRAL:  "badge badge-neutral",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric",
  });
}

function StarRating({ value }: { value: number }) {
  return (
    <span style={{ color: "#f59e0b", letterSpacing: 1 }}>
      {"★".repeat(value)}{"☆".repeat(5 - value)}
    </span>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function FeedbackPage() {
  const { user } = useAuth();
  const userId   = user?.userId ?? "";
  const userRole = user?.userRole ?? null;
  const isCustomer = userRole === "customer";
  const canSubmit  = isCustomer;

  // Form state
  const [bookingRef,  setBookingRef]  = useState("");
  const [feedbackText,setFeedbackText]= useState("");
  const [rating,      setRating]      = useState(5);
  const [serviceName, setServiceName] = useState(SERVICE_OPTIONS[0]);
  const [submitting,  setSubmitting]  = useState(false);
  const [formError,   setFormError]   = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState(false);

  // Bookings for dropdown
  const [bookingRefs, setBookingRefs] = useState<string[]>([]);

  // Table state
  const [feedbackList, setFeedbackList] = useState<FeedbackDoc[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError,   setTableError]   = useState<string | null>(null);



  // ── Fetch user's bookings for dropdown ──────────────────────────────────────
  useEffect(() => {
    if (!BOOKINGS_URL || !isCustomer) return;
    (async () => {
      try {
        const res = await fetch(`${BOOKINGS_URL}?userId=${encodeURIComponent(userId)}`);
        if (!res.ok) return;
        const data: { bookingRef: string }[] = await res.json();
        setBookingRefs(data.map(b => b.bookingRef));
      } catch { /* fall back to text input */ }
    })();
  }, [userId, isCustomer]);

  // ── Fetch all feedback ──────────────────────────────────────────────────────
  const fetchFeedback = useCallback(async () => {
    if (!GET_URL) {
      setTableError("VITE_GET_FEEDBACK_URL is not configured in .env.local");
      setTableLoading(false);
      return;
    }
    setTableLoading(true);
    setTableError(null);
    try {
      const res = await fetch(GET_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: FeedbackDoc[] = await res.json();
      setFeedbackList(data);
    } catch (err: unknown) {
      setTableError(err instanceof Error ? err.message : "Failed to load feedback.");
    } finally {
      setTableLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeedback(); }, [fetchFeedback]);

  // ── Submit feedback ─────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(false);

    if (!bookingRef.trim() || !feedbackText.trim()) {
      setFormError("All fields are required.");
      return;
    }
    if (!SUBMIT_URL) {
      setFormError("VITE_SUBMIT_FEEDBACK_URL is not configured in .env.local");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(SUBMIT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, bookingRef, feedbackText, rating, serviceName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Server returned ${res.status}`);

      // Success — clear form and refresh table
      setFormSuccess(true);
      setBookingRef("");
      setFeedbackText("");
      setRating(5);
      setServiceName(SERVICE_OPTIONS[0]);
      await fetchFeedback();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="page-heading">
        <h1>Service Feedback</h1>
        <p>Share your experience — visible to all users</p>
      </div>

      {/* ── Feedback Form (customers only) ── */}
      {canSubmit && (
        <div className="card" style={{ marginBottom: 32 }}>
          <div className="section-title">Submit Feedback</div>

          {formError   && <div className="alert alert-error">{formError}</div>}
          {formSuccess  && <div className="alert alert-success">Feedback submitted successfully!</div>}

          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
              <div className="form-group">
                <label>User ID</label>
                <input
                  type="text"
                  value={userId}
                  readOnly
                  style={{ opacity: 0.7, cursor: "not-allowed" }}
                />
              </div>

              <div className="form-group">
                <label>Booking Reference</label>
                {BOOKINGS_URL && bookingRefs.length > 0 ? (
                  <select value={bookingRef} onChange={e => setBookingRef(e.target.value)}>
                    <option value="">Select a booking</option>
                    {bookingRefs.map(ref => (
                      <option key={ref} value={ref}>{ref}</option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="e.g. BK-001"
                      value={bookingRef}
                      onChange={e => setBookingRef(e.target.value)}
                    />
                    {!BOOKINGS_URL && (
                      <span style={{ fontSize: 11, color: "#4e6a80", marginTop: 4, display: "block" }}>
                        Enter your booking reference
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="form-group">
                <label>Service</label>
                <select value={serviceName} onChange={e => setServiceName(e.target.value)}>
                  {SERVICE_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Rating</label>
                <select value={rating} onChange={e => setRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map(n => (
                    <option key={n} value={n}>{n} star{n !== 1 ? "s" : ""}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Feedback</label>
              <textarea
                rows={4}
                placeholder="Describe your experience..."
                value={feedbackText}
                onChange={e => setFeedbackText(e.target.value)}
                style={{ resize: "vertical" }}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Submitting\u2026" : "Submit Feedback"}
            </button>
          </form>
        </div>
      )}

      {/* ── Feedback Table ── */}
      <div className="card">
        <div className="section-title">All Feedback</div>

        {tableLoading && <div className="empty-state">Loading feedback…</div>}
        {tableError   && <div className="alert alert-error">{tableError}</div>}

        {!tableLoading && !tableError && feedbackList.length === 0 && (
          <div className="empty-state">No feedback submitted yet.</div>
        )}

        {!tableLoading && feedbackList.length > 0 && (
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
                {feedbackList.map(fb => (
                    <tr key={fb.feedbackId}>
                      <td style={{ whiteSpace: "nowrap" }}>{fb.serviceName}</td>
                      <td style={{ whiteSpace: "nowrap" }}><StarRating value={fb.rating} /></td>
                      <td style={{ maxWidth: 320 }}>{fb.feedbackText}</td>
                      <td>
                        <span className={SENTIMENT_STYLE[fb.sentimentLabel]}>
                          {fb.sentimentLabel}
                        </span>
                      </td>
                      <td style={{ whiteSpace: "nowrap", color: "#4e6a80" }}>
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
