import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import FeedbackTable from '../components/FeedbackTable'
import ChatbotWidget from '../components/ChatbotWidget'
import { getAllFeedback, submitFeedback, Feedback } from '../api/feedback'
import { getServices, Service } from '../api/services'

export default function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ serviceId: '', comment: '', rating: 5 })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const isLoggedIn = !!localStorage.getItem('wcds_token')

  useEffect(() => {
    getAllFeedback()
      .then(setFeedbacks)
      .finally(() => setLoading(false))
    if (isLoggedIn) {
      getServices().then(setServices)
    }
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: name === 'rating' ? parseInt(value) : value }))
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      const newFeedback = await submitFeedback(form)
      setFeedbacks((prev) => [newFeedback, ...prev])
      setSuccess('✅ Thank you for your feedback!')
      setForm({ serviceId: '', comment: '', rating: 5 })
    } catch {
      setError('Failed to submit feedback. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Sentiment summary stats
  const sentimentCounts = feedbacks.reduce(
    (acc, f) => { acc[f.sentiment] = (acc[f.sentiment] || 0) + 1; return acc },
    {} as Record<string, number>
  )

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.container}>
        <h1 style={styles.pageTitle}>Customer Feedback</h1>
        <p style={styles.subtitle}>See what our clients think about our services</p>

        {/* Sentiment summary */}
        {feedbacks.length > 0 && (
          <div style={styles.statsRow}>
            {[
              { label: 'Positive', key: 'POSITIVE', color: '#166534', emoji: '😊' },
              { label: 'Neutral', key: 'NEUTRAL', color: '#1e3a5f', emoji: '😐' },
              { label: 'Negative', key: 'NEGATIVE', color: '#7f1d1d', emoji: '😞' },
              { label: 'Mixed', key: 'MIXED', color: '#713f12', emoji: '🤔' },
            ].map(({ label, key, color, emoji }) => (
              <div key={key} style={{ ...styles.statCard, borderColor: color }}>
                <span style={styles.statEmoji}>{emoji}</span>
                <span style={styles.statCount}>{sentimentCounts[key] || 0}</span>
                <span style={styles.statLabel}>{label}</span>
              </div>
            ))}
          </div>
        )}

        <div style={styles.layout}>
          {/* Submit form — only for logged-in users */}
          {isLoggedIn && (
            <div style={styles.panel}>
              <h2 style={styles.panelTitle}>✍️ Leave Feedback</h2>
              <form onSubmit={handleSubmit} style={styles.form}>
                <label style={styles.label}>Service</label>
                <select
                  name="serviceId"
                  style={styles.input}
                  value={form.serviceId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a service...</option>
                  {services.map((s) => (
                    <option key={s.serviceId} value={s.serviceId}>{s.name}</option>
                  ))}
                </select>

                <label style={styles.label}>Rating</label>
                <div style={styles.ratingRow}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, rating: n }))}
                      style={{
                        ...styles.starBtn,
                        color: n <= form.rating ? '#fbbf24' : '#334155',
                      }}
                    >
                      ★
                    </button>
                  ))}
                  <span style={styles.ratingText}>{form.rating} / 5</span>
                </div>

                <label style={styles.label}>Comment</label>
                <textarea
                  name="comment"
                  style={{ ...styles.input, minHeight: '100px', resize: 'vertical' }}
                  placeholder="Tell us about your experience..."
                  value={form.comment}
                  onChange={handleChange}
                  required
                />

                {error && <p style={styles.error}>{error}</p>}
                {success && <p style={styles.successMsg}>{success}</p>}

                <button type="submit" style={styles.btn} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            </div>
          )}

          {/* Feedback table */}
          <div style={{ ...styles.panel, flex: 2 }}>
            <h2 style={styles.panelTitle}>
              All Reviews ({feedbacks.length})
            </h2>
            <FeedbackTable feedbacks={feedbacks} loading={loading} />
          </div>
        </div>
      </div>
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
  container: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '2.5rem 2rem',
  },
  pageTitle: {
    margin: '0 0 0.25rem',
    fontSize: '1.8rem',
    fontWeight: 800,
    color: '#f1f5f9',
  },
  subtitle: {
    margin: '0 0 2rem',
    color: '#94a3b8',
    fontSize: '1rem',
  },
  statsRow: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
    flexWrap: 'wrap',
  },
  statCard: {
    flex: 1,
    minWidth: '100px',
    background: '#0f172a',
    border: '1px solid',
    borderRadius: '12px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.25rem',
  },
  statEmoji: {
    fontSize: '1.5rem',
  },
  statCount: {
    fontSize: '1.8rem',
    fontWeight: 800,
    color: '#f1f5f9',
    lineHeight: 1,
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: '0.78rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  layout: {
    display: 'flex',
    gap: '1.5rem',
    flexWrap: 'wrap',
  },
  panel: {
    flex: 1,
    minWidth: '280px',
    background: '#0f172a',
    border: '1px solid #1e3a5f',
    borderRadius: '14px',
    padding: '1.75rem',
  },
  panelTitle: {
    margin: '0 0 1.25rem',
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#7dd3fc',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    color: '#94a3b8',
    fontSize: '0.78rem',
    fontWeight: 600,
    marginTop: '0.5rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  input: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '0.65rem 0.9rem',
    color: '#f1f5f9',
    fontSize: '0.9rem',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
  ratingRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    marginTop: '0.25rem',
  },
  starBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.6rem',
    cursor: 'pointer',
    padding: '0',
    lineHeight: 1,
    transition: 'color 0.15s',
  },
  ratingText: {
    color: '#94a3b8',
    fontSize: '0.85rem',
    marginLeft: '0.5rem',
  },
  btn: {
    marginTop: '0.75rem',
    background: '#0ea5e9',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '0.75rem',
    fontWeight: 700,
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
  error: {
    color: '#f87171',
    background: '#450a0a',
    padding: '0.6rem 0.9rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
  },
  successMsg: {
    color: '#86efac',
    background: '#052e16',
    padding: '0.6rem 0.9rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
  },
}
