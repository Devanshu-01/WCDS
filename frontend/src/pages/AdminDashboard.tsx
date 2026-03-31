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
  bookingsByStatus?: Record<string, number>;
  activeServices?: number;
}

interface LoginStatsData {
  totalLogins: number;
  uniqueLogins: number;
  loginsByDate: { date: string; count: number }[];
  loginsByRole: { customers: number; operators: number };
  recentActivity: { userId: string; userRole: string; timestamp: string }[];
}

interface Service {
  serviceId: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  category: string;
  available: boolean;
  createdAt?: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATS_URL       = import.meta.env.VITE_ADMIN_STATS_URL          as string;
const FEEDBACK_URL    = import.meta.env.VITE_GET_FEEDBACK_URL         as string;
const CONCERNS_URL    = import.meta.env.VITE_GET_CUSTOMER_CONCERNS_URL as string;
const RESPOND_URL     = import.meta.env.VITE_RESPOND_CONCERN_URL      as string;
const SERVICES_URL    = import.meta.env.VITE_ADMIN_SERVICES_URL       as string;
const UPD_BOOKING_URL = import.meta.env.VITE_ADMIN_UPDATE_BOOKING_URL as string;
const LOGIN_STATS_URL = import.meta.env.VITE_ADMIN_LOGIN_STATS_URL    as string;

const BOOKING_STATUSES = ["Pending", "Confirmed", "In Progress", "Completed", "Cancelled"];
const SERVICE_CATS = ["Snow Removal", "De-icing", "Salting", "Driveway Clearing", "Parking Lot", "Commercial", "Residential", "Other"];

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
    confirmed:     { bg: "rgba(34,197,94,0.15)",   fg: "#22c55e", bd: "rgba(34,197,94,0.3)" },
    pending:       { bg: "rgba(245,158,11,0.15)",  fg: "#f59e0b", bd: "rgba(245,158,11,0.3)" },
    cancelled:     { bg: "rgba(239,68,68,0.15)",   fg: "#ef4444", bd: "rgba(239,68,68,0.3)" },
    resolved:      { bg: "rgba(34,197,94,0.15)",   fg: "#22c55e", bd: "rgba(34,197,94,0.3)" },
    open:          { bg: "rgba(59,130,246,0.15)",  fg: "#60a5fa", bd: "rgba(59,130,246,0.3)" },
    assigned:      { bg: "rgba(139,92,246,0.15)",  fg: "#a78bfa", bd: "rgba(139,92,246,0.3)" },
    completed:                { bg: "rgba(34,197,94,0.15)",   fg: "#22c55e", bd: "rgba(34,197,94,0.3)" },
    "in progress":            { bg: "rgba(59,130,246,0.15)",  fg: "#60a5fa", bd: "rgba(59,130,246,0.3)" },
    "cancelled by customer":  { bg: "rgba(239,68,68,0.15)",   fg: "#ef4444", bd: "rgba(239,68,68,0.3)" },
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
  { key: "totalUsers",     label: "Total Users",     icon: "\u{1F465}", color: "#3b82f6",  source: "stats" },
  { key: "totalCustomers", label: "Customers",        icon: "\u{1F464}", color: "#60a5fa",  source: "stats" },
  { key: "totalOperators", label: "Operators",         icon: "\u{1F6E0}", color: "#a78bfa",  source: "stats" },
  { key: "totalBookings",  label: "Total Bookings",   icon: "\u{1F4CB}", color: "#34d399",  source: "stats" },
  { key: "totalLogins",    label: "Total Logins",     icon: "\u{1F511}", color: "#f97316",  source: "login" },
  { key: "uniqueLogins",   label: "Unique Logins",    icon: "\u{1F464}", color: "#ec4899",  source: "login" },
  { key: "activeServices", label: "Active Services",  icon: "\u{2744}",  color: "#eab308",  source: "stats" },
] as const;

const TAB_STYLE = (active: boolean): React.CSSProperties => ({
  padding: "7px 18px", borderRadius: 8, border: "none", cursor: "pointer",
  fontSize: 13, fontWeight: 600,
  background: active ? "#3b82f6" : "rgba(255,255,255,0.05)",
  color: active ? "#fff" : "#94a3b8",
  transition: "all 0.15s",
});

// ── Service Modal ────────────────────────────────────────────────────────────

function ServiceModal({ svc, onClose, onSave }: {
  svc: Partial<Service> | null;
  onClose: () => void;
  onSave: (form: Partial<Service>) => Promise<void>;
}) {
  const [form, setForm] = useState<Partial<Service>>({
    name: "", description: "", price: "0", duration: "", category: SERVICE_CATS[0], available: true,
    ...svc,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(form);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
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
          <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: 0 }}>
            {svc?.serviceId ? "Edit Service" : "Add Service"}
          </h2>
          <button onClick={onClose} style={{
            background: "none", border: "none", color: "#4e6a80", fontSize: 20, cursor: "pointer",
          }}>&times;</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
          <div className="form-group" style={{ gridColumn: "1 / -1" }}>
            <label>Name</label>
            <input type="text" value={form.name ?? ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Price ($)</label>
            <input type="number" min="0" step="0.01" value={form.price ?? "0"} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Duration</label>
            <input type="text" placeholder="e.g. 1-2 hours" value={form.duration ?? ""} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Category</label>
            <select value={form.category ?? ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {SERVICE_CATS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 28 }}>
            <input type="checkbox" checked={form.available !== false} onChange={e => setForm(f => ({ ...f, available: e.target.checked }))} />
            <label style={{ margin: 0 }}>Available</label>
          </div>
          <div className="form-group" style={{ gridColumn: "1 / -1" }}>
            <label>Description</label>
            <textarea rows={3} value={form.description ?? ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={{ resize: "vertical" }} />
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose} style={{
            background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
            padding: "10px 20px", color: "#94b4cc", fontSize: 14, fontWeight: 600, cursor: "pointer",
          }}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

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

  const [loginStats, setLoginStats] = useState<LoginStatsData | null>(null);

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [activeTab, setActiveTab] = useState<"overview" | "bookings" | "services" | "users">("overview");
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [serviceModal, setServiceModal] = useState<{ open: boolean; svc: Partial<Service> | null }>({ open: false, svc: null });
  const [localBookings, setLocalBookings] = useState<BookingRecord[]>([]);
  const [bookingUpdating, setBookingUpdating] = useState<string | null>(null);
  const [bookingsRefreshing, setBookingsRefreshing] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Handlers ─────────────────────────────────────────────────────────────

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

  const updateBookingStatus = async (bookingRef: string, status: string) => {
    setBookingUpdating(bookingRef);
    try {
      if (UPD_BOOKING_URL) {
        const res = await fetch(UPD_BOOKING_URL, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingRef, status }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          if (res.status === 403) {
            showToast("This booking was cancelled by the customer and cannot be modified.", "error");
            return;
          }
          throw new Error(data.error || `Server returned ${res.status}`);
        }
      }
      setLocalBookings(prev => prev.map(b =>
        b.bookingRef === bookingRef ? { ...b, status } : b
      ));
      showToast(`Booking ${bookingRef} updated to ${status}.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to update booking.", "error");
    } finally {
      setBookingUpdating(null);
    }
  };

  const saveService = async (form: Partial<Service>) => {
    if (!SERVICES_URL) throw new Error("VITE_ADMIN_SERVICES_URL not configured.");
    const method = form.serviceId ? "PUT" : "POST";
    const res = await fetch(SERVICES_URL, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Server returned ${res.status}`);
    }
    showToast(form.serviceId ? "Service updated." : "Service created.");
    fetchServices();
  };

  const deleteService = async (serviceId: string) => {
    if (!window.confirm("Are you sure you want to delete this service?")) return;
    try {
      if (SERVICES_URL) {
        const res = await fetch(SERVICES_URL, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ serviceId }),
        });
        if (!res.ok) throw new Error("Delete failed.");
      }
      setServices(prev => prev.filter(s => s.serviceId !== serviceId));
      showToast("Service deleted.");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to delete.", "error");
    }
  };

  // ── Fetch stats ───────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    if (!STATS_URL) {
      setError("VITE_ADMIN_STATS_URL is not configured in .env.local");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(STATS_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: LoginStats = await res.json();
      setStats(data);
      setLocalBookings(data.recentBookings || []);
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
      // silently fall back
    } finally {
      setConcernsLoading(false);
    }
  }, []);

  // ── Fetch feedback ─────────────────────────────────────────────────────────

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

  // ── Fetch services ─────────────────────────────────────────────────────────

  const fetchServices = useCallback(async () => {
    if (!SERVICES_URL) { setServicesLoading(false); return; }
    setServicesLoading(true);
    try {
      const res = await fetch(SERVICES_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      console.log("Raw services data:", data);
      setServices(data.services || []);
    } catch {
      // silently fall back
    } finally {
      setServicesLoading(false);
    }
  }, []);

  const fetchLoginStats = useCallback(async () => {
    if (!LOGIN_STATS_URL) return;
    try {
      const res = await fetch(LOGIN_STATS_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setLoginStats(await res.json());
    } catch {
      // silently fall back
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchConcerns();
    fetchFeedback();
    fetchServices();
    fetchLoginStats();
  }, [fetchStats, fetchConcerns, fetchFeedback, fetchServices, fetchLoginStats]);

  // Auto-refresh stats every 3 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStats();
      fetchConcerns();
      fetchLoginStats();
    }, 180000);
    return () => clearInterval(interval);
  }, [fetchStats, fetchConcerns, fetchLoginStats]);

  const refreshAll = async () => {
    await Promise.all([fetchStats(), fetchConcerns(), fetchFeedback(), fetchServices(), fetchLoginStats()]);
  };

  const refreshBookings = async () => {
    if (!STATS_URL) return;
    setBookingsRefreshing(true);
    try {
      const res = await fetch(STATS_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: LoginStats = await res.json();
      setLocalBookings(data.recentBookings || []);
      setStats(prev => prev ? { ...prev, totalBookings: data.totalBookings } : prev);
    } catch {
      // silent — don't disrupt the page
    } finally {
      setBookingsRefreshing(false);
    }
  };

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

  const openConcerns = concerns.filter(c => {
    const s = c.status?.toLowerCase();
    return s === "open" || s === "assigned" || s === "pending";
  });
  const resolvedConcerns = concerns.filter(c => c.status?.toLowerCase() === "resolved");

  const filteredUsers = (stats?.recentRegistrations || []).filter(u =>
    !userSearch || u.userId.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  // ── Bookings table (shared between overview & bookings tab) ───────────────

  const BookingsTable = ({ rows }: { rows: BookingRecord[] }) => (
    <div style={{ overflowX: "auto" }}>
      <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
        <thead>
          <tr>
            <th style={{ width: 80 }}>Ref</th>
            <th style={{ width: 80 }}>Customer</th>
            <th style={{ width: 110 }}>Service</th>
            <th style={{ width: 85 }}>Date</th>
            <th style={{ width: 60 }}>Time</th>
            <th style={{ width: 65 }}>Duration</th>
            <th style={{ width: 150 }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(b => (
            <tr key={b.bookingRef}>
              <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.bookingRef}</td>
              <td style={{ fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.customerName}</td>
              <td style={{ fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.serviceName}</td>
              <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>
                {b.date ? formatDate(b.date) : "\u2014"}
              </td>
              <td style={{ color: "#4e6a80", fontSize: 13 }}>{b.time ?? "\u2014"}</td>
              <td style={{ color: "#94b4cc", fontSize: 13 }}>{b.duration ?? "\u2014"}</td>
              <td style={{ minWidth: 120, maxWidth: 150 }}>
                {b.status === "Cancelled by Customer" ? (
                  <StatusBadge status={b.status} />
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <select
                      value={b.status}
                      onChange={e => updateBookingStatus(b.bookingRef, e.target.value)}
                      disabled={bookingUpdating === b.bookingRef}
                      style={{
                        fontSize: 12, padding: "3px 8px", borderRadius: 6,
                        background: "#07111f", color: "#94b4cc", border: "1px solid #1a3a52",
                        cursor: bookingUpdating === b.bookingRef ? "wait" : "pointer",
                        width: "100%",
                      }}
                    >
                      {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {bookingUpdating === b.bookingRef && (
                      <span style={{ fontSize: 11, color: "#4e6a80" }}>saving\u2026</span>
                    )}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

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

      {/* ── Service Modal ── */}
      {serviceModal.open && (
        <ServiceModal
          svc={serviceModal.svc}
          onClose={() => setServiceModal({ open: false, svc: null })}
          onSave={saveService}
        />
      )}

      {/* ── Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        <div className="page-heading" style={{ marginBottom: 0 }}>
          <h1>Admin Dashboard</h1>
          <p>System overview &mdash; Dispatch Operators only</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: "#4e6a80" }}>Auto-refreshing every 3 min</span>
          <button
            className="btn-primary"
            onClick={refreshAll}
            disabled={loading}
            style={{ fontSize: 13, padding: "8px 18px", whiteSpace: "nowrap" }}
          >
            {loading ? "Refreshing..." : "Refresh All"}
          </button>
        </div>
      </div>

      {/* ── Tab Bar ── */}
      <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
        {(["overview", "bookings", "services", "users"] as const).map(tab => (
          <button key={tab} style={TAB_STYLE(activeTab === tab)} onClick={() => setActiveTab(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && !error && <div className="empty-state">Loading stats...</div>}

      {/* ════════════════════════════════════════════════════════════════════
          OVERVIEW TAB
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "overview" && !loading && stats && (
        <>
          {/* ── Stat Cards ── */}
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 16, marginBottom: 28,
          }}>
            {STAT_CARDS.map(({ key, label, icon, color, source }) => {
              let value: number | string = 0;
              if (source === "stats") {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                value = (stats as any)[key] ?? 0;
              } else if (source === "login" && loginStats) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                value = (loginStats as any)[key] ?? 0;
              }
              return (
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
                    {value}
                  </div>
                  <div className="stat-label">{label}</div>
                </div>
              );
            })}
          </div>

          {/* ── Recent Bookings ── */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div className="section-title" style={{ marginBottom: 0 }}>Recent Bookings</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12, color: "#4e6a80" }}>{localBookings.length} shown</span>
                <button onClick={refreshBookings} disabled={bookingsRefreshing} style={{
                  background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
                  padding: "3px 10px", fontSize: 11, color: "#60a5fa", cursor: "pointer", fontWeight: 600,
                }}>{bookingsRefreshing ? "Refreshing\u2026" : "Refresh"}</button>
              </div>
            </div>
            {localBookings.length === 0 ? (
              <div className="empty-state">No bookings yet.</div>
            ) : (
              <BookingsTable rows={localBookings} />
            )}
          </div>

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
                      cursor: "pointer", transition: "background 0.15s",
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
                            <span title={text.length > 40 ? text : undefined} style={{ cursor: text.length > 40 ? "help" : "default" }}>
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
                                <span style={{ color: "#22c55e", fontSize: 12, fontWeight: 700 }}>Responded {"\u2713"}</span>
                              </div>
                            ) : replyingTo === c.concernId ? (
                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <input type="text" placeholder="Type response..." value={replyText}
                                  onChange={e => setReplyText(e.target.value)}
                                  onKeyDown={e => { if (e.key === "Enter") handleRespond(c.concernId); if (e.key === "Escape") { setReplyingTo(null); setReplyText(""); } }}
                                  style={{ fontSize: 13, padding: "4px 8px", flex: 1, minWidth: 120 }} autoFocus disabled={replying} />
                                <button className="btn-primary" style={{ fontSize: 12, padding: "4px 10px" }}
                                  onClick={() => handleRespond(c.concernId)} disabled={replying || !replyText.trim()}>
                                  {replying ? "..." : "Send"}
                                </button>
                                <button style={{ background: "none", border: "none", color: "#4e6a80", fontSize: 16, cursor: "pointer" }}
                                  onClick={() => { setReplyingTo(null); setReplyText(""); }}>&times;</button>
                              </div>
                            ) : (
                              <button onClick={() => { setReplyingTo(c.concernId); setReplyText(""); }}
                                style={{ background: "transparent", border: "1px solid rgba(96,165,250,0.4)", borderRadius: 6, padding: "4px 12px", fontSize: 12, fontWeight: 600, color: "#60a5fa", cursor: "pointer" }}>
                                Respond
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Resolved Concerns (toggled) */}
            {showResolved && resolvedConcerns.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#22c55e", marginBottom: 12 }}>Resolved Concerns</div>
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
                              <span title={text.length > 40 ? text : undefined} style={{ cursor: text.length > 40 ? "help" : "default" }}>{truncated}</span>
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

          {/* ── Recent Registrations ── */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div className="section-title" style={{ marginBottom: 0 }}>Recent Registrations</div>
              <span style={{ fontSize: 12, color: "#4e6a80" }}>{stats.recentRegistrations.length} shown</span>
            </div>
            {stats.recentRegistrations.length === 0 ? (
              <div className="empty-state">No registrations yet.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead><tr><th>User ID</th><th>Email</th><th>Role</th><th>Date</th></tr></thead>
                  <tbody>
                    {stats.recentRegistrations.map(reg => (
                      <tr key={reg.userId}>
                        <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{reg.userId}</td>
                        <td style={{ fontSize: 13 }}>{reg.email}</td>
                        <td><RoleBadge role={reg.userRole} /></td>
                        <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDateTime(reg.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
                      <div style={{ position: "relative", width: 220, height: 220 }}>
                        <svg viewBox="0 0 36 36" style={{ width: 220, height: 220, transform: "rotate(-90deg)" }}>
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="4" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#22c55e" strokeWidth="4"
                            strokeDasharray={`${pos} ${100 - pos}`} strokeDashoffset="0" strokeLinecap="round" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#94a3b8" strokeWidth="4"
                            strokeDasharray={`${neu} ${100 - neu}`} strokeDashoffset={`${-pos}`} strokeLinecap="round" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#ef4444" strokeWidth="4"
                            strokeDasharray={`${neg} ${100 - neg}`} strokeDashoffset={`${-(pos + neu)}`} strokeLinecap="round" />
                        </svg>
                        <div style={{
                          position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                          alignItems: "center", justifyContent: "center",
                        }}>
                          <div style={{ fontSize: 28, fontWeight: 700, color: "#fff" }}>{total}</div>
                          <div style={{ fontSize: 11, color: "#4e6a80", textTransform: "uppercase", fontWeight: 600 }}>Total</div>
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

          {/* ── Feedback Rating Distribution ── */}
          {!feedbackLoading && feedbackList.length > 0 && (
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="section-title">Feedback Rating Distribution</div>
              {(() => {
                const ratingCounts = [0, 0, 0, 0, 0];
                feedbackList.forEach(fb => {
                  if (fb.rating >= 1 && fb.rating <= 5) ratingCounts[fb.rating - 1]++;
                });
                const maxRating = Math.max(...ratingCounts, 1);
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {[5, 4, 3, 2, 1].map(star => {
                      const count = ratingCounts[star - 1];
                      const barW = Math.round((count / maxRating) * 100);
                      return (
                        <div key={star} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: "#f59e0b", width: 60, flexShrink: 0, textAlign: "right" }}>
                            {star} {"\u2605"}
                          </span>
                          <div style={{
                            flex: 1, height: 28, borderRadius: 6,
                            background: "rgba(255,255,255,0.04)",
                            border: "1px solid rgba(255,255,255,0.05)",
                            overflow: "hidden",
                          }}>
                            <div style={{
                              height: "100%", width: `${barW}%`,
                              background: "linear-gradient(90deg, #f59e0b, #d97706)",
                              borderRadius: 6, transition: "width 0.6s ease",
                              minWidth: count > 0 ? 8 : 0, opacity: 0.85,
                            }} />
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "#f59e0b", width: 40, flexShrink: 0 }}>
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ── Login Activity ── */}
          {loginStats && (
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="section-title">Login Activity</div>

              {/* Logins by Date bar chart */}
              {loginStats.loginsByDate.length > 0 ? (
                <div style={{ marginBottom: 32 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#94b4cc", marginBottom: 16 }}>Logins — Last 7 Days</div>
                  <div style={{ position: "relative", height: 200, padding: "0 4px" }}>
                    {/* Grid lines at 25%, 50%, 75% */}
                    {[75, 50, 25].map(pct => (
                      <div key={pct} style={{
                        position: "absolute", left: 0, right: 0,
                        bottom: `${(pct / 100) * 160 + 24}px`,
                        height: 1, background: "rgba(255,255,255,0.05)",
                      }} />
                    ))}
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: "100%" }}>
                      {(() => {
                        const maxCount = Math.max(...loginStats.loginsByDate.map(d => d.count), 1);
                        return loginStats.loginsByDate.map(d => {
                          const barH = Math.max((d.count / maxCount) * 160, d.count > 0 ? 6 : 0);
                          return (
                            <div key={d.date} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: d.count > 0 ? "#3b82f6" : "#4e6a80" }}>
                                {d.count}
                              </span>
                              <div style={{
                                width: "100%", maxWidth: 56, height: barH, borderRadius: "6px 6px 0 0",
                                background: d.count > 0 ? "linear-gradient(180deg, #60a5fa, #2563eb)" : "rgba(255,255,255,0.04)",
                                transition: "height 0.4s ease",
                              }} />
                              <span style={{ fontSize: 10, color: "#4e6a80", whiteSpace: "nowrap" }}>
                                {d.date.slice(5)}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="empty-state" style={{ marginBottom: 24 }}>No login data yet.</div>
              )}

              {/* Logins by Role */}
              <div style={{ marginBottom: 32 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#94b4cc", marginBottom: 16 }}>Logins by Role</div>
                {(() => {
                  const total = (loginStats.loginsByRole.customers || 0) + (loginStats.loginsByRole.operators || 0);
                  return [
                    { label: "Customers", count: loginStats.loginsByRole.customers, color: "#06b6d4" },
                    { label: "Operators", count: loginStats.loginsByRole.operators, color: "#a78bfa" },
                  ].map(r => {
                    const pct = total > 0 ? Math.round((r.count / total) * 100) : 0;
                    return (
                      <div key={r.label} style={{ marginBottom: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: r.color }}>{r.label}</span>
                          <span style={{ fontSize: 13, color: "#4e6a80" }}>{r.count} ({pct}%)</span>
                        </div>
                        <div style={{
                          height: 24, borderRadius: 6,
                          background: "rgba(255,255,255,0.04)", overflow: "hidden",
                          border: "1px solid rgba(255,255,255,0.05)",
                        }}>
                          <div style={{
                            height: "100%", width: `${pct}%`, background: r.color,
                            borderRadius: 6, transition: "width 0.6s ease",
                            minWidth: pct > 0 ? 8 : 0,
                          }} />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Recent Login Activity table */}
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#94b4cc", marginBottom: 16 }}>Recent Login Activity</div>
                {loginStats.recentActivity.length === 0 ? (
                  <div className="empty-state">No recent logins.</div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table className="data-table">
                      <thead><tr><th>User ID</th><th>Role</th><th>Time</th></tr></thead>
                      <tbody>
                        {loginStats.recentActivity.map((a, i) => (
                          <tr key={i}>
                            <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{a.userId}</td>
                            <td><RoleBadge role={a.userRole} /></td>
                            <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDateTime(a.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Bookings by Status ── */}
          {stats && stats.bookingsByStatus && (
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="section-title">Bookings by Status</div>
              {(() => {
                const bbs = stats.bookingsByStatus;
                const total = Object.values(bbs).reduce((sum, n) => sum + n, 0);
                const maxCount = Math.max(...Object.values(bbs), 1);
                const statuses: { label: string; color: string }[] = [
                  { label: "Pending",               color: "#f59e0b" },
                  { label: "Confirmed",              color: "#22c55e" },
                  { label: "In Progress",            color: "#3b82f6" },
                  { label: "Completed",              color: "#a78bfa" },
                  { label: "Cancelled",              color: "#ef4444" },
                  { label: "Cancelled by Customer",  color: "#ef4444" },
                ];
                return statuses.map(s => {
                  const count = bbs[s.label] || 0;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  const barW = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0;
                  return (
                    <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: s.color, width: 160, flexShrink: 0, textAlign: "right" }}>
                        {s.label}
                      </span>
                      <div style={{
                        flex: 1, height: 28, borderRadius: 6,
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.05)",
                        position: "relative", overflow: "hidden",
                      }}>
                        <div style={{
                          height: "100%", width: `${barW}%`, background: s.color,
                          borderRadius: 6, transition: "width 0.6s ease",
                          minWidth: count > 0 ? 8 : 0, opacity: 0.85,
                        }} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: s.color, width: 60, flexShrink: 0 }}>
                        {count} <span style={{ fontWeight: 400, color: "#4e6a80", fontSize: 11 }}>({pct}%)</span>
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          BOOKINGS TAB
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "bookings" && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div className="section-title" style={{ marginBottom: 0 }}>All Bookings</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, color: "#4e6a80" }}>{localBookings.length} booking{localBookings.length !== 1 ? "s" : ""}</span>
              <button onClick={refreshBookings} disabled={bookingsRefreshing} style={{
                background: "transparent", border: "1px solid #1a3a52", borderRadius: 6,
                padding: "3px 10px", fontSize: 11, color: "#60a5fa", cursor: "pointer", fontWeight: 600,
              }}>{bookingsRefreshing ? "Refreshing\u2026" : "Refresh"}</button>
            </div>
          </div>
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : localBookings.length === 0 ? (
            <div className="empty-state">No bookings found.</div>
          ) : (
            <BookingsTable rows={localBookings} />
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          SERVICES TAB
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "services" && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div className="section-title" style={{ marginBottom: 0 }}>Service Catalog</div>
            <button className="btn-primary" style={{ fontSize: 12, padding: "6px 14px" }}
              onClick={() => setServiceModal({ open: true, svc: null })}>
              + Add Service
            </button>
          </div>

          {servicesLoading ? (
            <div className="empty-state">Loading services...</div>
          ) : services.length === 0 ? (
            <div className="empty-state">
              {SERVICES_URL ? "No services configured yet." : "Configure VITE_ADMIN_SERVICES_URL in .env.local"}
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Duration</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map(s => (
                    <tr key={s.serviceId}>
                      <td>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{s.name}</div>
                        {s.description && <div style={{ fontSize: 12, color: "#4e6a80", marginTop: 2 }}>{s.description}</div>}
                      </td>
                      <td>
                        <span style={{
                          display: "inline-block", padding: "2px 10px", borderRadius: 20,
                          fontSize: 11, fontWeight: 700,
                          background: "rgba(139,92,246,0.15)", color: "#a78bfa",
                          border: "1px solid rgba(139,92,246,0.3)",
                        }}>{s.category || "Other"}</span>
                      </td>
                      <td style={{ fontSize: 13, fontWeight: 600, color: "#22c55e" }}>${s.price}</td>
                      <td style={{ fontSize: 13, color: "#94b4cc" }}>{s.duration || "\u2014"}</td>
                      <td>
                        {s.available ? (
                          <span style={{
                            display: "inline-block", padding: "2px 10px", borderRadius: 20,
                            fontSize: 11, fontWeight: 700,
                            background: "rgba(34,197,94,0.15)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.3)",
                          }}>Active</span>
                        ) : (
                          <span style={{
                            display: "inline-block", padding: "2px 10px", borderRadius: 20,
                            fontSize: 11, fontWeight: 700,
                            background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)",
                          }}>Inactive</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => setServiceModal({ open: true, svc: s })} style={{
                            background: "transparent", border: "1px solid rgba(96,165,250,0.4)",
                            borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 600,
                            color: "#60a5fa", cursor: "pointer",
                          }}>Edit</button>
                          <button onClick={() => deleteService(s.serviceId)} style={{
                            background: "transparent", border: "1px solid rgba(239,68,68,0.4)",
                            borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 600,
                            color: "#ef4444", cursor: "pointer",
                          }}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          USERS TAB
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "users" && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div className="section-title" style={{ marginBottom: 0 }}>Registered Users</div>
            <input
              type="text"
              placeholder="Search by ID or email..."
              value={userSearch}
              onChange={e => setUserSearch(e.target.value)}
              style={{ fontSize: 13, padding: "6px 12px", width: 240 }}
            />
          </div>
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="empty-state">{userSearch ? "No users match your search." : "No users found."}</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead><tr><th>User ID</th><th>Email</th><th>Role</th><th>Registered</th></tr></thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.userId}>
                      <td style={{ fontFamily: "monospace", color: "#94b4cc", fontSize: 13 }}>{u.userId}</td>
                      <td style={{ fontSize: 13 }}>{u.email}</td>
                      <td><RoleBadge role={u.userRole} /></td>
                      <td style={{ color: "#4e6a80", whiteSpace: "nowrap", fontSize: 13 }}>{formatDateTime(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
