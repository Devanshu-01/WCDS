import Layout from "@/components/layout/Layout";

const SERVICES = [
  { icon: "\u2744", name: "Residential Snow Removal", desc: "Complete clearing for driveways, walkways, and residential properties." },
  { icon: "\u2603", name: "Commercial De-icing", desc: "Professional de-icing for commercial lots, entrances, and parking structures." },
  { icon: "\u26C7", name: "Driveway Clearing", desc: "Fast, efficient clearing for single-car to multi-car driveways." },
  { icon: "\u26A1", name: "24/7 Emergency Snow Response", desc: "Round-the-clock rapid response for severe weather events." },
];

const FEATURES = [
  { icon: "\uD83D\uDD12", title: "3-Factor Secure Auth", desc: "Password, security question, and Caesar cipher verification." },
  { icon: "\uD83D\uDCE1", title: "Real-time Tracking", desc: "Live booking status updates and operator dispatch tracking." },
  { icon: "\uD83E\uDDE0", title: "AI Sentiment Analysis", desc: "Automated feedback analysis for continuous service improvement." },
  { icon: "\u2601", title: "Multi-cloud (AWS + GCP)", desc: "Resilient infrastructure spanning AWS and Google Cloud Platform." },
];

const TEAM = [
  { name: "Devanshu Mundhiyara", role: "CEO & Lead Developer" },
  { name: "Dhrumil Gajjar", role: "CTO & Notifications Architect" },
  { name: "Hema Sen", role: "VP Engineering & System Architect" },
  { name: "Rohan Harshadbhai Macwan", role: "VP Operations & Documentation" },
];

export default function AboutPage() {
  return (
    <Layout>
      <div style={{ maxWidth: 900, margin: "0 auto", width: "100%" }}>

        {/* ── Hero ── */}
        <div style={{
          textAlign: "center", padding: "48px 24px 40px",
          background: "linear-gradient(135deg, rgba(59,130,246,0.1) 0%, rgba(139,92,246,0.06) 100%)",
          border: "1px solid rgba(59,130,246,0.15)",
          borderRadius: 14, marginBottom: 32, position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", top: 16, right: 24, fontSize: 64, opacity: 0.06 }}>{"\u2744"}</div>
          <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#60a5fa", marginBottom: 10 }}>
            WinterSoft Technologies
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: "#fff", margin: "0 0 10px" }}>
            WinterCloud Dispatch System
          </h1>
          <p style={{ fontSize: 16, color: "#60a5fa", fontWeight: 600, margin: "0 0 20px" }}>
            Smart Snow Removal, Powered by the Cloud
          </p>
          <p style={{ fontSize: 14, color: "#94b4cc", maxWidth: 680, margin: "0 auto", lineHeight: 1.7 }}>
            WinterSoft Technologies is a Halifax-based startup specializing in cloud-powered snow removal and
            de-icing dispatch services. Our platform WCDS leverages multi-cloud infrastructure (AWS + GCP) to
            connect customers with reliable snow removal operators across the Halifax Regional Municipality.
          </p>
        </div>

        {/* ── Our Mission ── */}
        <div className="card" style={{ marginBottom: 24, textAlign: "center" }}>
          <div className="section-title">Our Mission</div>
          <p style={{ fontSize: 15, color: "#94b4cc", lineHeight: 1.7, maxWidth: 640, margin: "0 auto" }}>
            To make Halifax winters safer by providing fast, reliable, and affordable snow removal services
            through intelligent cloud-based dispatch technology.
          </p>
        </div>

        {/* ── What We Offer ── */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-title">What We Offer</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {SERVICES.map(s => (
              <div key={s.name} style={{
                background: "rgba(13,30,48,0.5)", border: "1px solid rgba(96,165,250,0.1)",
                borderRadius: 10, padding: "20px 22px", display: "flex", gap: 14, alignItems: "flex-start",
              }}>
                <span style={{ fontSize: 28, lineHeight: 1 }}>{s.icon}</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 4 }}>{s.name}</div>
                  <div style={{ fontSize: 13, color: "#4e6a80", lineHeight: 1.5 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Why Choose Us ── */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-title">Why Choose Us</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
            {FEATURES.map(f => (
              <div key={f.title} style={{
                background: "rgba(13,30,48,0.5)", border: "1px solid rgba(96,165,250,0.1)",
                borderRadius: 10, padding: "20px 16px", textAlign: "center",
              }}>
                <div style={{ fontSize: 28, marginBottom: 10 }}>{f.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 6 }}>{f.title}</div>
                <div style={{ fontSize: 12, color: "#4e6a80", lineHeight: 1.5 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Our Team ── */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-title">Our Team</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
            {TEAM.map(t => (
              <div key={t.name} style={{
                background: "rgba(13,30,48,0.5)", border: "1px solid rgba(96,165,250,0.1)",
                borderRadius: 10, padding: "24px 16px", textAlign: "center",
              }}>
                <div style={{
                  width: 52, height: 52, borderRadius: "50%", margin: "0 auto 12px",
                  background: "linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.2))",
                  border: "1px solid rgba(96,165,250,0.2)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 20, fontWeight: 700, color: "#60a5fa",
                }}>
                  {t.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 4 }}>{t.name}</div>
                <div style={{ fontSize: 12, color: "#60a5fa", fontWeight: 600 }}>{t.role}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Contact ── */}
        <div className="card">
          <div className="section-title">Contact Us</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                { label: "Email", value: "support@wintersoft.ca" },
                { label: "Phone", value: "+1 (902) 555-SNOW (7669)" },
                { label: "Address", value: "6299 South Street, Halifax, NS B3H 4R2" },
              ].map(c => (
                <div key={c.label}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#4e6a80", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3 }}>
                    {c.label}
                  </div>
                  <div style={{ fontSize: 14, color: "#94b4cc" }}>{c.value}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#4e6a80", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3 }}>
                  Business Hours
                </div>
                <div style={{ fontSize: 14, color: "#94b4cc" }}>Mon - Fri, 8:00 AM - 6:00 PM</div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#4e6a80", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3 }}>
                  Emergency Service
                </div>
                <div style={{ fontSize: 14, color: "#10b981", fontWeight: 600 }}>Available 24/7</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
