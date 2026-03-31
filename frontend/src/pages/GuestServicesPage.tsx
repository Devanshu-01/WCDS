import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import Layout from "@/components/layout/Layout";

interface ServiceDoc {
  serviceId: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  category: string;
  available: boolean;
}

const SERVICES_URL = import.meta.env.VITE_ADMIN_SERVICES_URL as string;

export default function GuestServicesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!SERVICES_URL) {
      setError("VITE_ADMIN_SERVICES_URL is not configured.");
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(SERVICES_URL);
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const data: ServiceDoc[] = await res.json();
        setServices(data.filter(s => s.available));
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load services.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleBook = () => {
    if (user) {
      navigate("/book-service");
    } else {
      navigate("/login");
    }
  };

  return (
    <Layout>
      <div className="page-heading">
        <h1>Our Services</h1>
        <p>Professional snow removal services for Halifax, NS</p>
      </div>

      {loading && <div className="empty-state">Loading services...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && services.length === 0 && (
        <div className="empty-state">No services available at this time.</div>
      )}

      {!loading && services.length > 0 && (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 24,
        }}>
          {services.map(svc => (
            <div key={svc.serviceId} className="card" style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}>
              <div>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}>
                  <span className="section-title" style={{ margin: 0 }}>{svc.name}</span>
                  <span className="badge badge-positive">{svc.category}</span>
                </div>
                <p style={{ color: "#94b4cc", fontSize: 14, lineHeight: 1.6, marginBottom: 16 }}>
                  {svc.description}
                </p>
                <div style={{
                  display: "flex",
                  gap: 16,
                  fontSize: 13,
                  color: "#4e6a80",
                  marginBottom: 16,
                }}>
                  <span><strong style={{ color: "#60a5fa" }}>${svc.price}</strong></span>
                  <span>{svc.duration}</span>
                </div>
              </div>
              <button className="btn-primary" onClick={handleBook} style={{ width: "100%" }}>
                Book Now
              </button>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
