import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import ChatbotWidget from '../components/ChatbotWidget'
import { getServices, Service } from '../api/services'
import { createBooking, getMyBookings, Booking } from '../api/bookings'

export default function ClientDashboard() {
  const location = useLocation()
  const preselected = (location.state as any)?.preselectedService || ''

  const [services, setServices] = useState<Service[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [form, setForm] = useState({ serviceId: preselected, scheduledDate: '', scheduledTime: '' })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getServices().then(setServices)
    getMyBookings().then(setBookings)
  }, [])

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const booking = await createBooking(form)
      setSuccess(`✅ Booking confirmed! Reference: ${booking.referenceCode}`)
      setBookings((prev) => [booking, ...prev])
      setForm({ serviceId: '', scheduledDate: '', scheduledTime: '' })
    } catch (err: any) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const statusColor: Record<string, string> = {
    pending: '#713f12',
    confirmed: '#166534',
    cancelled: '#7f1d1d',
  }

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.container}>
        <h1 style={styles.pageTitle}>My Dashboard</h1>
        <p style={styles.welcome}>
          Welcome back, <strong style={{ color: '#7dd3fc' }}>{localStorage.getItem('wcds_username')}</strong>
        </p>

        <div style={styles.layout}>
          {/* Booking form */}
          <div style={styles.panel}>
            <h2 style={styles.panelTitle}>📅 Book a Service</h2>
            <form onSubmit={handleBook} style={styles.form}>
              <label style={styles.label}>Service</label>
              <select
                style={styles.input}
                value={form.serviceId}
                onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                required
              >
                <option value="">Select a service...</option>
                {services.filter((s) => s.available).map((s) => (
                  <option key={s.serviceId} value={s.serviceId}>
                    {s.name} — ${s.hourlyRate}/hr
                  </option>
                ))}
              </select>

              <label style={styles.label}>Date</label>
              <input
                type="date"
                style={styles.input}
                value={form.scheduledDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                required
              />

              <label style={styles.label}>Time</label>
              <input
                type="time"
                style={styles.input}
                value={form.scheduledTime}
                onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
                required
              />

              {error && <p style={styles.error}>{error}</p>}
              {success && <p style={styles.successMsg}>{success}</p>}

              <button type="submit" style={styles.btn} disabled={loading}>
                {loading ? 'Booking...' : 'Confirm Booking'}
              </button>
            </form>
          </div>

          {/* Bookings list */}
          <div style={{ ...styles.panel, flex: 2 }}>
            <h2 style={styles.panelTitle}>📋 My Bookings</h2>
            {bookings.length === 0 ? (
              <p style={styles.muted}>No bookings yet. Book your first service!</p>
            ) : (
              <div style={styles.bookingList}>
                {bookings.map((b) => (
                  <div key={b.bookingId} style={styles.bookingCard}>
                    <div style={styles.bookingTop}>
                      <span style={styles.serviceName}>{b.serviceName}</span>
                      <span style={{
                        ...styles.statusBadge,
                        background: statusColor[b.status] || '#1e293b'
                      }}>
                        {b.status.toUpperCase()}
                      </span>
                    </div>
                    <div style={styles.bookingDetails}>
                      <span>📅 {b.scheduledDate} at {b.scheduledTime}</span>
                      <span style={styles.refCode}>Ref: {b.referenceCode}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
  welcome: {
    margin: '0 0 2rem',
    color: '#94a3b8',
    fontSize: '1rem',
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
    fontSize: '1.1rem',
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
  bookingList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  bookingCard: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '1rem 1.25rem',
  },
  bookingTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.4rem',
  },
  serviceName: {
    fontWeight: 700,
    color: '#f1f5f9',
    fontSize: '0.95rem',
  },
  statusBadge: {
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#fff',
  },
  bookingDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    color: '#94a3b8',
    fontSize: '0.82rem',
  },
  refCode: {
    fontFamily: 'monospace',
    color: '#7dd3fc',
  },
  muted: {
    color: '#94a3b8',
    fontSize: '0.9rem',
  },
}
