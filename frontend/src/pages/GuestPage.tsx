import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import ChatWidget from "@/components/chatbot/ChatWidget";

// ── Types ────────────────────────────────────────────────────────────────────

interface ServiceDoc {
  serviceId: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  category: string;
  available: boolean;
}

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

// ── Constants ────────────────────────────────────────────────────────────────

const SERVICES_URL = import.meta.env.VITE_ADMIN_SERVICES_URL as string;
const FEEDBACK_URL = import.meta.env.VITE_GET_FEEDBACK_URL as string;

const SENTIMENT_STYLE: Record<FeedbackDoc["sentimentLabel"], React.CSSProperties> = {
  POSITIVE: { background: "rgba(16,185,129,0.15)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)" },
  NEGATIVE: { background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.25)" },
  NEUTRAL:  { background: "rgba(96,165,250,0.15)", color: "#60a5fa", border: "1px solid rgba(96,165,250,0.25)" },
};

const HOW_IT_WORKS = [
  { step: 1, title: "Sign Up", desc: "Create your account with a secure password and security question" },
  { step: 2, title: "Verify Identity", desc: "Complete 3-step MFA: password, security question, Caesar cipher" },
  { step: 3, title: "Book a Service", desc: "Choose your service, pick a date & time, enter your address" },
  { step: 4, title: "Track & Manage", desc: "Monitor booking status, submit feedback, and chat with support" },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric",
  });
}

function StarRating({ value }: { value: number }) {
  return (
    <span style={{ color: "#f59e0b", letterSpacing: 1 }}>
      {"\u2605".repeat(value)}{"\u2606".repeat(5 - value)}
    </span>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div style={{ textAlign: "center", marginBottom: 40 }}>
      <div style={{
        fontSize: 32, fontWeight: 700,
        color: "#fff", marginBottom: 10,
      }}>{title}</div>
      <p style={{ fontSize: 15, color: "#4e6a80", margin: 0 }}>{subtitle}</p>
    </div>
  );
}

const SNOWFLAKES = Array.from({ length: 12 }, (_, i) => i + 1);

// ── Component ────────────────────────────────────────────────────────────────

export default function GuestPage() {
  // Services state
  const [services, setServices] = useState<ServiceDoc[]>([]);
  const [svcLoading, setSvcLoading] = useState(true);
  const [svcError, setSvcError] = useState<string | null>(null);

  // Feedback state
  const [feedback, setFeedback] = useState<FeedbackDoc[]>([]);
  const [fbLoading, setFbLoading] = useState(true);
  const [fbError, setFbError] = useState<string | null>(null);

  // Fetch services
  useEffect(() => {
    if (!SERVICES_URL) { setSvcError("Services not configured."); setSvcLoading(false); return; }
    (async () => {
      try {
        const res = await fetch(SERVICES_URL);
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const data = await res.json();
        setServices((data.services || []).filter((s: ServiceDoc) => s.available !== false));
      } catch (err: unknown) {
        setSvcError(err instanceof Error ? err.message : "Failed to load services.");
      } finally {
        setSvcLoading(false);
      }
    })();
  }, []);

  // Fetch feedback
  const fetchFeedback = useCallback(async () => {
    if (!FEEDBACK_URL) { setFbError("Feedback not configured."); setFbLoading(false); return; }
    try {
      const res = await fetch(FEEDBACK_URL);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: FeedbackDoc[] = await res.json();
      setFeedback(data);
    } catch (err: unknown) {
      setFbError(err instanceof Error ? err.message : "Failed to load feedback.");
    } finally {
      setFbLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeedback(); }, [fetchFeedback]);

  return (
    <div style={{ minHeight: "100vh", background: "#07111f", position: "relative" }}>
      {/* Snowflake background */}
      <div className="login-snow" style={{ position: "fixed", zIndex: 0 }}>
        {SNOWFLAKES.map(n => (
          <span key={n} className={`snowflake sf-${n > 10 ? (n % 10) + 1 : n}`}>{"\u2744"}</span>
        ))}
      </div>

      {/* ── Sticky Top Bar ── */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(6,15,28,0.95)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid #1a3a52",
        padding: "0 24px", height: 56,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <Link to="/guest" style={{
          color: "#fff", textDecoration: "none",
          fontWeight: 700, fontSize: 16, letterSpacing: "0.02em",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <span style={{ fontSize: 20 }}>{"\u2744"}</span> WCDS
        </Link>
        <div style={{ display: "flex", gap: 8 }}>
          <Link to="/login" style={{
            color: "#60a5fa", textDecoration: "none", fontSize: 14, fontWeight: 600,
            padding: "6px 18px", borderRadius: 6,
            border: "1px solid rgba(59,130,246,0.3)", transition: "all 0.15s",
          }}>
            Sign In
          </Link>
          <Link to="/register" style={{
            color: "#fff", textDecoration: "none", fontSize: 14, fontWeight: 600,
            padding: "6px 18px", borderRadius: 6,
            background: "linear-gradient(135deg, #3b82f6, #6366f1)",
            transition: "all 0.15s",
          }}>
            Sign Up
          </Link>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <div style={{
        position: "relative", zIndex: 1,
        textAlign: "center", padding: "64px 24px 48px",
        background: "linear-gradient(180deg, rgba(59,130,246,0.08) 0%, transparent 100%)",
      }}>
        <div style={{
          fontSize: 72, marginBottom: 16, opacity: 0.9,
          textShadow: "0 0 40px rgba(59,130,246,0.3)",
        }}>{"\u2744"}</div>
        <div style={{
          fontSize: 12, fontWeight: 700, textTransform: "uppercase",
          letterSpacing: "0.15em", color: "#60a5fa", marginBottom: 12,
        }}>
          WinterSoft Technologies
        </div>
        <h1 style={{
          fontSize: 52, fontWeight: 800, color: "#fff", margin: "0 0 12px",
          letterSpacing: "-0.01em",
        }}>
          WinterCloud Dispatch System
        </h1>
        <p style={{ fontSize: 20, color: "#60a5fa", fontWeight: 600, margin: "0 0 16px" }}>
          Smart Snow Removal, Powered by the Cloud
        </p>
        <p style={{
          fontSize: 16, color: "#94b4cc", maxWidth: 620, margin: "0 auto", lineHeight: 1.7,
        }}>
          Professional snow removal and de-icing services for the Halifax Regional Municipality.
          Book online, track in real-time, and stay safe this winter.
        </p>
      </div>

      <main style={{ position: "relative", zIndex: 1 }}>

        {/* ══════════════════════════════════════════════════════════════════════
            Section 1 — Role Cards
           ══════════════════════════════════════════════════════════════════════ */}
        <section style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 24px 64px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>

            {/* Customer Card */}
            <div style={{
              minHeight: 280, borderRadius: 14, padding: 36,
              background: "linear-gradient(160deg, rgba(59,130,246,0.1) 0%, rgba(13,30,48,0.7) 100%)",
              border: "1px solid rgba(59,130,246,0.2)",
            }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>{"\uD83C\uDFE0"}</div>
              <div style={{
                fontSize: 13, fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.12em", color: "#60a5fa", marginBottom: 6,
              }}>Customer</div>
              <h3 style={{ fontSize: 22, fontWeight: 700, color: "#fff", margin: "0 0 12px" }}>
                Book & Track Services
              </h3>
              <p style={{ fontSize: 13, color: "#94b4cc", lineHeight: 1.6, margin: "0 0 16px" }}>
                Access the full suite of snow removal services and manage your bookings.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  "Browse available services & rates",
                  "Book with date, time & address",
                  "Look up booking status anytime",
                  "Submit concerns via chatbot",
                ].map(item => (
                  <li key={item} style={{ fontSize: 13, color: "#4e6a80", display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span style={{ color: "#60a5fa", fontWeight: 700, flexShrink: 0 }}>{"\u2713"}</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Operator Card */}
            <div style={{
              minHeight: 280, borderRadius: 14, padding: 36,
              background: "linear-gradient(160deg, rgba(139,92,246,0.1) 0%, rgba(13,30,48,0.7) 100%)",
              border: "1px solid rgba(139,92,246,0.2)",
            }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>{"\uD83D\uDEE0"}</div>
              <div style={{
                fontSize: 13, fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.12em", color: "#a78bfa", marginBottom: 6,
              }}>Dispatch Operator</div>
              <h3 style={{ fontSize: 22, fontWeight: 700, color: "#fff", margin: "0 0 12px" }}>
                Manage & Dispatch
              </h3>
              <p style={{ fontSize: 13, color: "#94b4cc", lineHeight: 1.6, margin: "0 0 16px" }}>
                Oversee operations, dispatch crews, and keep services running smoothly.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  "View all incoming bookings",
                  "Update booking statuses",
                  "Review & respond to concerns",
                  "Monitor service completion",
                ].map(item => (
                  <li key={item} style={{ fontSize: 13, color: "#4e6a80", display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span style={{ color: "#a78bfa", fontWeight: 700, flexShrink: 0 }}>{"\u2713"}</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Guest Card */}
            <div style={{
              minHeight: 280, borderRadius: 14, padding: 36,
              background: "linear-gradient(160deg, rgba(20,184,166,0.1) 0%, rgba(13,30,48,0.7) 100%)",
              border: "1px solid rgba(20,184,166,0.2)",
            }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>{"\uD83D\uDC4B"}</div>
              <div style={{
                fontSize: 13, fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.12em", color: "#14b8a6", marginBottom: 6,
              }}>New Here?</div>
              <h3 style={{ fontSize: 22, fontWeight: 700, color: "#fff", margin: "0 0 12px" }}>
                Explore as Guest
              </h3>
              <p style={{ fontSize: 13, color: "#94b4cc", lineHeight: 1.6, margin: "0 0 16px" }}>
                Take a look around before committing — no account required.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  "View all service offerings",
                  "Check hourly rates & pricing",
                  "Chat with AI virtual assistant",
                  "Sign up when you're ready",
                ].map(item => (
                  <li key={item} style={{ fontSize: 13, color: "#4e6a80", display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span style={{ color: "#14b8a6", fontWeight: 700, flexShrink: 0 }}>{"\u2713"}</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════════════
            Section 2 — How It Works
           ══════════════════════════════════════════════════════════════════════ */}
        <section style={{
          padding: "64px 24px",
          background: "linear-gradient(180deg, rgba(59,130,246,0.04) 0%, transparent 100%)",
          borderTop: "1px solid rgba(96,165,250,0.08)",
          borderBottom: "1px solid rgba(96,165,250,0.08)",
        }}>
          <SectionHeading title="How It Works" subtitle="Get started in four simple steps" />

          <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
            {HOW_IT_WORKS.map((item, idx) => (
              <div key={item.step} style={{ display: "flex", alignItems: "flex-start", flex: 1 }}>
                <div style={{ textAlign: "center", flex: 1 }}>
                  {/* Step number circle */}
                  <div style={{
                    width: 56, height: 56, borderRadius: "50%", margin: "0 auto 16px",
                    background: "linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.15))",
                    border: "2px solid rgba(96,165,250,0.3)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 22, fontWeight: 800, color: "#60a5fa",
                  }}>
                    {item.step}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 6 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 12, color: "#4e6a80", lineHeight: 1.5, maxWidth: 160, margin: "0 auto" }}>
                    {item.desc}
                  </div>
                </div>
                {/* Connecting line */}
                {idx < HOW_IT_WORKS.length - 1 && (
                  <div style={{
                    width: 40, height: 2, marginTop: 28, flexShrink: 0,
                    background: "linear-gradient(90deg, rgba(96,165,250,0.3), rgba(139,92,246,0.3))",
                  }} />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════════════
            Section 3 — Our Services
           ══════════════════════════════════════════════════════════════════════ */}
        <section style={{ maxWidth: 1200, margin: "0 auto", padding: "64px 24px" }}>
          <SectionHeading title="Our Services" subtitle="Professional snow removal services available for booking" />

          {svcLoading && <div className="empty-state">Loading services...</div>}
          {svcError && <div className="alert alert-error">{svcError}</div>}

          {!svcLoading && !svcError && services.length === 0 && (
            <div className="empty-state">No services available at this time.</div>
          )}

          {!svcLoading && services.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {services.map(svc => (
                <div key={svc.serviceId} style={{
                  background: "rgba(13,30,48,0.6)",
                  border: "1px solid rgba(96,165,250,0.12)",
                  borderRadius: 14, padding: 32,
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: 32,
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
                      <h3 style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: 0 }}>{svc.name}</h3>
                      <span style={{
                        fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                        padding: "4px 12px", borderRadius: 20,
                        background: "rgba(16,185,129,0.12)", color: "#10b981",
                        border: "1px solid rgba(16,185,129,0.2)",
                      }}>{svc.category}</span>
                    </div>
                    <p style={{ color: "#94b4cc", fontSize: 15, lineHeight: 1.7, margin: 0 }}>
                      {svc.description}
                    </p>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span style={{ fontSize: 28, fontWeight: 800, color: "#60a5fa" }}>${svc.price}</span>
                    <div style={{ fontSize: 13, color: "#4e6a80", marginTop: 4 }}>{svc.duration}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ══════════════════════════════════════════════════════════════════════
            Section 4 — Recent Feedback
           ══════════════════════════════════════════════════════════════════════ */}
        <section style={{
          maxWidth: 1200, margin: "0 auto", padding: "0 24px 64px",
        }}>
          <SectionHeading title="Recent Feedback" subtitle="See what our customers are saying about our services" />

          {fbLoading && <div className="empty-state">Loading feedback...</div>}
          {fbError && <div className="alert alert-error">{fbError}</div>}

          {!fbLoading && !fbError && feedback.length === 0 && (
            <div className="empty-state">No feedback submitted yet.</div>
          )}

          {!fbLoading && feedback.length > 0 && (
            <div style={{
              background: "rgba(13,30,48,0.6)",
              border: "1px solid rgba(96,165,250,0.12)",
              borderRadius: 14, overflow: "hidden",
            }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #1a3a52" }}>
                      {["User", "Service", "Rating", "Feedback", "Sentiment", "Date"].map(h => (
                        <th key={h} style={{
                          padding: "16px 18px", textAlign: "left",
                          fontSize: 11, fontWeight: 700, color: "#4e6a80",
                          textTransform: "uppercase", letterSpacing: "0.06em",
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {feedback.map(fb => (
                      <tr key={fb.feedbackId} style={{ borderBottom: "1px solid rgba(26,58,82,0.4)" }}>
                        <td style={{ padding: "14px 18px", fontSize: 13, color: "#94b4cc", whiteSpace: "nowrap" }}>{fb.userId}</td>
                        <td style={{ padding: "14px 18px", fontSize: 13, color: "#94b4cc", whiteSpace: "nowrap" }}>{fb.serviceName}</td>
                        <td style={{ padding: "14px 18px", whiteSpace: "nowrap" }}><StarRating value={fb.rating} /></td>
                        <td style={{ padding: "14px 18px", fontSize: 13, color: "#94b4cc", maxWidth: 320 }}>{fb.feedbackText}</td>
                        <td style={{ padding: "14px 18px" }}>
                          <span style={{
                            fontSize: 11, fontWeight: 700, padding: "4px 12px",
                            borderRadius: 20, ...SENTIMENT_STYLE[fb.sentimentLabel],
                          }}>
                            {fb.sentimentLabel}
                          </span>
                        </td>
                        <td style={{ padding: "14px 18px", fontSize: 13, color: "#4e6a80", whiteSpace: "nowrap" }}>
                          {formatDate(fb.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ── Footer ── */}
      <footer style={{
        position: "relative", zIndex: 1,
        borderTop: "1px solid #1a3a52",
        padding: "24px",
        textAlign: "center",
        fontSize: 13, color: "#4e6a80",
      }}>
        &copy; 2026 WinterSoft Technologies &mdash; Halifax, Nova Scotia
      </footer>

      {/* Chatbot widget */}
      <ChatWidget />
    </div>
  );
}
