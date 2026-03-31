import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import Layout from "@/components/layout/Layout";

// ── Service catalog ──────────────────────────────────────────────────────────

interface ServiceItem {
  name: string;
  rate: number;
  description: string;
}

const FALLBACK_SERVICES: ServiceItem[] = [
  { name: "Residential Snow Removal", rate: 75, description: "Complete snow removal for driveways, walkways, and residential properties." },
  { name: "Commercial De-icing", rate: 120, description: "Professional de-icing for commercial lots, building entrances, and parking structures." },
  { name: "Driveway Clearing", rate: 50, description: "Quick and efficient driveway clearing for single-car to multi-car driveways." },
];

const SERVICES_URL = import.meta.env.VITE_ADMIN_SERVICES_URL as string;

const DURATION_OPTIONS = [1, 2, 3, 4];

const HALIFAX_STREETS = [
  "Spring Garden Road", "Barrington Street", "Quinpool Road", "Robie Street",
  "South Park Street", "University Avenue", "Gottingen Street", "Dresden Row",
  "Agricola Street", "North Street", "Coburg Road", "Oxford Street",
  "Inglis Street", "Tower Road", "Young Street", "Chebucto Road",
  "Windsor Street", "Mumford Road", "Dutch Village Road", "Bayers Road",
];

function generateBookingRef() {
  const d = new Date();
  const date = d.toISOString().slice(0, 10).replace(/-/g, "");
  const seq = String(Math.floor(Math.random() * 999) + 1).padStart(3, "0");
  return `BK-${date}-${seq}`;
}

// ── Glassmorphism service card ───────────────────────────────────────────────

function ServiceCard({ name, rate, description, onBook }: {
  name: string;
  rate: number;
  description: string;
  onBook: () => void;
}) {
  return (
    <div
      style={{
        background: "rgba(13,30,48,0.6)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(96,165,250,0.15)",
        borderRadius: 14,
        padding: "28px 24px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        transition: "transform 0.2s, border-color 0.2s, box-shadow 0.2s",
        cursor: "default",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = "rgba(96,165,250,0.45)";
        e.currentTarget.style.boxShadow = "0 8px 32px rgba(59,130,246,0.18)";
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "rgba(96,165,250,0.15)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ fontSize: 32, opacity: 0.8 }}>{"\u2744"}</div>
      <div style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>{name}</div>
      <div style={{
        fontSize: 22, fontWeight: 700, color: "#60a5fa",
        display: "flex", alignItems: "baseline", gap: 4,
      }}>
        ${rate}<span style={{ fontSize: 13, fontWeight: 400, color: "#4e6a80" }}>/hr</span>
      </div>
      <div style={{ fontSize: 13, color: "#94b4cc", lineHeight: 1.5, flex: 1 }}>
        {description}
      </div>
      <button
        className="btn-primary"
        style={{ width: "100%", marginTop: 4 }}
        onClick={onBook}
      >
        Book Now
      </button>
    </div>
  );
}

// ── Page component ───────────────────────────────────────────────────────────

export default function BookServicePage() {
  const { user } = useAuth();
  const userId = user?.userId ?? "";
  const formRef = useRef<HTMLDivElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);

  const [services, setServices] = useState<ServiceItem[]>(FALLBACK_SERVICES);
  const [servicesLoading, setServicesLoading] = useState(!!SERVICES_URL);

  useEffect(() => {
    if (!SERVICES_URL) return;
    (async () => {
      try {
        const res = await fetch(SERVICES_URL);
        if (!res.ok) throw new Error("fetch failed");
        const data = await res.json();
        const available: ServiceItem[] = (data.services || [])
          .filter((s: { available?: boolean }) => s.available !== false)
          .map((s: { name: string; price: string | number; description?: string }) => ({
            name: s.name,
            rate: Number(s.price) || 0,
            description: s.description || "",
          }));
        if (available.length > 0) {
          setServices(available);
          setServiceName(prev => prev || available[0].name);
        }
      } catch {
        // keep fallback services
      } finally {
        setServicesLoading(false);
      }
    })();
  }, []);

  const [serviceName, setServiceName] = useState("");
  const [duration, setDuration]       = useState(1);
  const [date, setDate]               = useState("");
  const [time, setTime]               = useState("");
  const [address, setAddress]         = useState("");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [successRef, setSuccessRef]   = useState<string | null>(null);
  const [demoMode, setDemoMode]       = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredStreets = address.length >= 2
    ? HALIFAX_STREETS.filter(s => s.toLowerCase().includes(address.toLowerCase()))
    : [];

  // Default to first service if not yet set
  const effectiveName = serviceName || services[0]?.name || "";
  const selectedRate = services.find(s => s.name === effectiveName)?.rate ?? 0;
  const totalCost = selectedRate * duration;

  const scrollToForm = (name: string) => {
    setServiceName(name);
    setSuccessRef(null);
    setError(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => addressRef.current?.focus(), 400);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessRef(null);
    setDemoMode(false);

    if (!date || !time || !address.trim()) {
      setError("Service, date, time, and address are required.");
      return;
    }

    const selectedDateTime = new Date(`${date}T${time}`);
    if (selectedDateTime.getTime() - Date.now() < 3 * 60 * 60 * 1000) {
      setError("Service must be booked at least 3 hours in advance.");
      return;
    }

    setSubmitting(true);
    try {
      const apiUrl = import.meta.env.VITE_CREATE_BOOKING_URL;

      if (!apiUrl) {
        // Demo mode — no backend configured
        const bookingRef = generateBookingRef();
        console.log("Demo booking:", { userId, serviceName: effectiveName, date, time, address, instructions, duration, totalCost, bookingRef });
        await new Promise(r => setTimeout(r, 600));
        setDemoMode(true);
        setSuccessRef(bookingRef);
      } else {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            serviceName: effectiveName,
            date,
            time,
            duration,
            address,
            instructions,
            estimatedCost: totalCost,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Booking failed.");
        setSuccessRef(data.bookingRef);
      }

      setDate("");
      setTime("");
      setAddress("");
      setInstructions("");
      setDuration(1);
      setServiceName(services[0]?.name || "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Booking failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const isToday = date === today;
  const minBookingTime = new Date(Date.now() + 3 * 60 * 60 * 1000).toTimeString().slice(0, 5);

  const dateTimeStyle: React.CSSProperties = { colorScheme: "dark" };

  return (
    <Layout>
      <div style={{ maxWidth: 960, margin: "0 auto", width: "100%" }}>
        <div className="page-heading">
          <h1>Book a Service</h1>
          <p>Schedule a snow removal or de-icing service</p>
        </div>

        {/* ── Service Catalog ── */}
        {servicesLoading ? (
          <div className="empty-state" style={{ marginBottom: 32 }}>Loading services...</div>
        ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.min(services.length, 3)}, 1fr)`,
          gap: 20,
          marginBottom: 32,
        }}>
          {services.map(s => (
            <ServiceCard
              key={s.name}
              name={s.name}
              rate={s.rate}
              description={s.description}
              onBook={() => scrollToForm(s.name)}
            />
          ))}
        </div>
        )}

        {/* ── Booking Form ── */}
        <div className="card" ref={formRef} style={{ scrollMarginTop: 72 }}>
          <div className="section-title">New Booking</div>

          {error && <div className="alert alert-error">{error}</div>}
          {successRef && (
            <div style={{
              background: "rgba(16,185,129,0.08)",
              border: "1px solid rgba(16,185,129,0.3)",
              borderRadius: 12,
              padding: "24px 28px",
              marginBottom: 20,
              textAlign: "center",
            }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>{"\u2705"}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#10b981", marginBottom: 6 }}>
                Booking Confirmed!
              </div>
              <div style={{ fontSize: 14, color: "#94b4cc", marginBottom: 12 }}>
                Your reference number is
              </div>
              <div style={{
                fontSize: 22, fontWeight: 700, fontFamily: "monospace",
                color: "#fff", background: "rgba(96,165,250,0.12)",
                borderRadius: 8, padding: "10px 20px", display: "inline-block",
              }}>
                {successRef}
              </div>
              <div style={{ fontSize: 13, color: "#4e6a80", marginTop: 12 }}>
                Status: <span style={{ color: "#fbbf24", fontWeight: 600 }}>Pending</span>
                {demoMode && (
                  <span style={{ marginLeft: 12, color: "#f87171", fontStyle: "italic" }}>
                    (Demo Mode — no backend connected)
                  </span>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0 24px" }}>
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
                <label>Service</label>
                <select value={effectiveName} onChange={e => setServiceName(e.target.value)}>
                  {services.map(s => (
                    <option key={s.name} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ position: "relative" }}>
                <label>Address / Location</label>
                <input
                  ref={addressRef}
                  type="text"
                  placeholder="e.g. 123 Spring Garden Road, Halifax, NS"
                  value={address}
                  onChange={e => { setAddress(e.target.value); setShowSuggestions(true); }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  autoComplete="off"
                />
                {showSuggestions && filteredStreets.length > 0 && (
                  <div style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    zIndex: 50,
                    background: "rgba(13,30,48,0.95)",
                    backdropFilter: "blur(12px)",
                    border: "1px solid rgba(96,165,250,0.25)",
                    borderRadius: 8,
                    marginTop: 4,
                    maxHeight: 200,
                    overflowY: "auto",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  }}>
                    {filteredStreets.map(street => (
                      <div
                        key={street}
                        style={{
                          padding: "10px 14px",
                          fontSize: 13,
                          color: "#cbd5e1",
                          cursor: "pointer",
                          borderBottom: "1px solid rgba(96,165,250,0.08)",
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = "rgba(96,165,250,0.12)";
                          e.currentTarget.style.color = "#fff";
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = "transparent";
                          e.currentTarget.style.color = "#cbd5e1";
                        }}
                        onMouseDown={() => {
                          setAddress(`${street}, Halifax, NS`);
                          setShowSuggestions(false);
                        }}
                      >
                        {street}, Halifax, NS
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={date}
                  min={today}
                  onChange={e => {
                    setDate(e.target.value);
                    if (e.target.value === today && time && time < minBookingTime) setTime("");
                  }}
                  style={dateTimeStyle}
                />
              </div>

              <div className="form-group">
                <label>Time</label>
                <input
                  type="time"
                  value={time}
                  min={isToday ? minBookingTime : undefined}
                  onChange={e => setTime(e.target.value)}
                  style={dateTimeStyle}
                />
              </div>

              <div className="form-group">
                <label>Estimated Duration</label>
                <select value={duration} onChange={e => setDuration(Number(e.target.value))}>
                  {DURATION_OPTIONS.map(n => (
                    <option key={n} value={n}>{n} hr{n > 1 ? "s" : ""}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Special Instructions</label>
              <textarea
                rows={3}
                placeholder="Any special requirements or notes..."
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                style={{ resize: "vertical" }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 15, color: "#94b4cc" }}>
                Estimated Total:{" "}
                <span style={{ fontWeight: 700, fontSize: 20, color: "#60a5fa" }}>
                  ${totalCost}
                </span>
                <span style={{ fontSize: 12, color: "#4e6a80", marginLeft: 6 }}>
                  (${selectedRate}/hr &times; {duration} hr{duration > 1 ? "s" : ""})
                </span>
              </div>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Booking\u2026" : "Book Service"}
              </button>
            </div>
          </form>

          <div style={{
            marginTop: 16, padding: "10px 14px", fontSize: 12, color: "#4e6a80",
            background: "rgba(96,165,250,0.05)", borderRadius: 8,
            border: "1px solid rgba(96,165,250,0.1)",
          }}>
            Note: Cancellations and reschedules must be made at least 3 hours before the scheduled service time.
          </div>
        </div>
      </div>
    </Layout>
  );
}
