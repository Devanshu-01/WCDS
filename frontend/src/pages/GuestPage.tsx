import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import ServiceCard from '../components/ServiceCard'
import FeedbackTable from '../components/FeedbackTable'
import ChatbotWidget from '../components/ChatbotWidget'
import { getServices, Service } from '../api/services'
import { getAllFeedback, Feedback } from '../api/feedback'

export default function GuestPage() {
  const [services, setServices] = useState<Service[]>([])
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [loadingServices, setLoadingServices] = useState(true)
  const [loadingFeedback, setLoadingFeedback] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getServices()
      .then(setServices)
      .catch(() => setError('Could not load services.'))
      .finally(() => setLoadingServices(false))

    getAllFeedback()
      .then(setFeedbacks)
      .finally(() => setLoadingFeedback(false))
  }, [])

  return (
    <div style={styles.page}>
      <Navbar />

      {/* Hero */}
      <section style={styles.hero}>
        <div style={styles.heroInner}>
          <span style={styles.heroTag}>❄️ Winter Services</span>
          <h1 style={styles.heroTitle}>
            WinterCloud<br />Dispatch System
          </h1>
          <p style={styles.heroSub}>
            Fast, reliable snow removal and de-icing services for residential and commercial properties.
          </p>
        </div>
      </section>

      {/* Services */}
      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>Available Services</h2>

        {error && <p style={styles.error}>{error}</p>}

        {loadingServices ? (
          <p style={styles.muted}>Loading services...</p>
        ) : (
          <div style={styles.grid}>
            {services.map((s) => (
              <ServiceCard key={s.serviceId} service={s} showBookButton />
            ))}
          </div>
        )}
      </section>

      {/* Feedback */}
      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>Customer Feedback</h2>
        <FeedbackTable feedbacks={feedbacks} loading={loadingFeedback} />
      </section>

      <ChatbotWidget />
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#0a0f1e',
    color: '#f1f5f9',
    fontFamily: "'Segoe UI', sans-serif",
  },
  hero: {
    background: 'linear-gradient(135deg, #0f172a 0%, #0c2340 50%, #0f172a 100%)',
    borderBottom: '1px solid #1e3a5f',
    padding: '5rem 2rem',
    textAlign: 'center',
  },
  heroInner: {
    maxWidth: '640px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
  },
  heroTag: {
    background: '#1e3a5f',
    color: '#7dd3fc',
    padding: '0.3rem 1rem',
    borderRadius: '999px',
    fontSize: '0.8rem',
    fontWeight: 600,
    letterSpacing: '0.08em',
  },
  heroTitle: {
    margin: 0,
    fontSize: 'clamp(2.2rem, 5vw, 3.5rem)',
    fontWeight: 800,
    lineHeight: 1.15,
    color: '#f1f5f9',
  },
  heroSub: {
    color: '#94a3b8',
    fontSize: '1.1rem',
    lineHeight: 1.6,
    maxWidth: '480px',
    margin: 0,
  },
  section: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '3rem 2rem',
  },
  sectionTitle: {
    margin: '0 0 1.5rem',
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#f1f5f9',
    borderLeft: '4px solid #0ea5e9',
    paddingLeft: '0.75rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1.25rem',
  },
  muted: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '2rem',
  },
  error: {
    color: '#f87171',
    background: '#450a0a',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    marginBottom: '1rem',
  },
}
