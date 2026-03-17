import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import ChatbotWidget from '../components/ChatbotWidget'
import { getServices, createService, updateService, Service } from '../api/services'
import { getAllBookings, Booking } from '../api/bookings'

type Tab = 'services' | 'bookings'

const emptyForm = { name: '', description: '', category: '', hourlyRate: 0, available: true }

export default function OperatorDashboard() {
  const [tab, setTab] = useState<Tab>('services')
  const [services, setServices] = useState<Service[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getServices().then(setServices)
    getAllBookings().then(setBookings)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox'
        ? (e.target as HTMLInputElement).checked
        : name === 'hourlyRate'
          ? parseFloat(value) || 0
          : value,
    }))
    setError('')
  }

  const handleEdit = (s: Service) => {
    setEditingId(s.serviceId)
    setForm({ name: s.name, description: s.description, category: s.category, hourlyRate: s.hourlyRate, available: s.available })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      if (editingId) {
        const updated = await updateService(editingId, form)
        setServices((prev) => prev.map((s) => s.serviceId === editingId ? updated : s))
        setSuccess('✅ Service updated successfully.')
      } else {
        const created = await createService(form)
        setServices((prev) => [created, ...prev])
        setSuccess('✅ Service added successfully.')
      }
      setForm(emptyForm)
      setEditingId(null)
    } catch {
      setError('Operation failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
    setSuccess('')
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
        <h1 style={styles.pageTitle}>Operator Dashboard</h1>
        <p style={styles.welcome}>
          Logged in as <strong style={{ color: '#7dd3fc' }}>{localStorage.getItem('wcds_username')}</strong>
        </p>

        {/* Tabs */}
        <div style={styles.tabs}>
          {(['services', 'bookings'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{ ...styles.tabBtn, ...(tab === t ? styles.tabActive : {}) }}
            >
              {t === 'services' ? '🛠 Manage Services' : '📋 All Bookings'}
            </button>
          ))}
        </div>

        {/* Services tab */}
        {tab === 'services' && (
          <div style={styles.layout}>
            {/* Form */}
            <div style={styles.panel}>
              <h2 style={styles.panelTitle}>
                {editingId ? '✏️ Edit Service' : '➕ Add New Service'}
              </h2>
              <form onSubmit={handleSubmit} style={styles.form}>
                <label style={styles.label}>Service Name</label>
                <input
                  name="name"
                  style={styles.input}
                  placeholder="e.g. Residential Snow Removal"
                  value={form.name}
                  onChange={handleChange}
                  required
                />

                <label style={styles.label}>Category</label>
                <select name="category" style={styles.input} value={form.category} onChange={handleChange} required>
                  <option value="">Select category...</option>
                  <option value="Snow Removal">Snow Removal</option>
                  <option value="De-icing">De-icing</option>
                  <option value="Salting">Salting</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Residential">Residential</option>
                </select>

                <label style={styles.label}>Description</label>
                <textarea
                  name="description"
                  style={{ ...styles.input, minHeight: '80px', resize: 'vertical' }}
                  placeholder="Brief description of the service"
                  value={form.description}
                  onChange={handleChange}
                  required
                />

                <label style={styles.label}>Hourly Rate ($)</label>
                <input
                  name="hourlyRate"
                  type="number"
                  min={0}
                  step={0.01}
                  style={styles.input}
                  placeholder="0.00"
                  value={form.hourlyRate || ''}
                  onChange={handleChange}
                  required
                />

                <label style={styles.checkLabel}>
                  <input
                    name="available"
                    type="checkbox"
                    checked={form.available}
                    onChange={handleChange}
                    style={{ marginRight: '0.5rem' }}
                  />
                  Available for booking
                </label>

                {error && <p style={styles.error}>{error}</p>}
                {success && <p style={styles.successMsg}>{success}</p>}

                <div style={styles.btnRow}>
                  <button type="submit" style={styles.btn} disabled={loading}>
                    {loading ? 'Saving...' : editingId ? 'Update Service' : 'Add Service'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={handleCancel} style={styles.btnCancel}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Services list */}
            <div style={{ ...styles.panel, flex: 2 }}>
              <h2 style={styles.panelTitle}>Current Services ({services.length})</h2>
              {services.length === 0 ? (
                <p style={styles.muted}>No services yet. Add your first one.</p>
              ) : (
                <div style={styles.serviceList}>
                  {services.map((s) => (
                    <div key={s.serviceId} style={styles.serviceRow}>
                      <div style={styles.serviceInfo}>
                        <div style={styles.serviceTop}>
                          <span style={styles.serviceName}>{s.name}</span>
                          <span style={{
                            ...styles.badge,
                            background: s.available ? '#166534' : '#7f1d1d'
                          }}>
                            {s.available ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <span style={styles.serviceCategory}>{s.category}</span>
                        <span style={styles.serviceRate}>${s.hourlyRate}/hr</span>
                      </div>
                      <button onClick={() => handleEdit(s)} style={styles.editBtn}>Edit</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bookings tab */}
        {tab === 'bookings' && (
          <div style={styles.panel}>
            <h2 style={styles.panelTitle}>All Bookings ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <p style={styles.muted}>No bookings found.</p>
            ) : (
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {['Reference', 'Service', 'Date', 'Time', 'Status'].map((h) => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.bookingId}>
                        <td style={{ ...styles.td, fontFamily: 'monospace', color: '#7dd3fc' }}>
                          {b.referenceCode}
                        </td>
                        <td style={styles.td}>{b.serviceName}</td>
                        <td style={styles.td}>{b.scheduledDate}</td>
                        <td style={styles.td}>{b.scheduledTime}</td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.badge,
                            background: statusColor[b.status] || '#1e293b'
                          }}>
                            {b.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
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
    maxWidth: '1200px',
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
    margin: '0 0 1.5rem',
    color: '#94a3b8',
    fontSize: '1rem',
  },
  tabs: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '1.75rem',
    borderBottom: '1px solid #1e3a5f',
    paddingBottom: '1rem',
  },
  tabBtn: {
    background: 'transparent',
    border: '1px solid #334155',
    color: '#94a3b8',
    borderRadius: '8px',
    padding: '0.55rem 1.25rem',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
  tabActive: {
    background: '#1e3a5f',
    border: '1px solid #0ea5e9',
    color: '#7dd3fc',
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
  checkLabel: {
    color: '#94a3b8',
    fontSize: '0.875rem',
    display: 'flex',
    alignItems: 'center',
    marginTop: '0.5rem',
    cursor: 'pointer',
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
  btnRow: {
    display: 'flex',
    gap: '0.75rem',
    marginTop: '0.75rem',
  },
  btn: {
    flex: 1,
    background: '#0ea5e9',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '0.7rem',
    fontWeight: 700,
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  btnCancel: {
    background: 'transparent',
    color: '#94a3b8',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '0.7rem 1rem',
    cursor: 'pointer',
    fontSize: '0.9rem',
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
  serviceList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  serviceRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '0.9rem 1.1rem',
  },
  serviceInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  serviceTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  serviceName: {
    fontWeight: 700,
    color: '#f1f5f9',
    fontSize: '0.95rem',
  },
  serviceCategory: {
    color: '#7dd3fc',
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  serviceRate: {
    color: '#94a3b8',
    fontSize: '0.85rem',
  },
  badge: {
    padding: '0.18rem 0.55rem',
    borderRadius: '999px',
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#fff',
  },
  editBtn: {
    background: 'transparent',
    border: '1px solid #334155',
    color: '#94a3b8',
    borderRadius: '6px',
    padding: '0.4rem 0.9rem',
    cursor: 'pointer',
    fontSize: '0.82rem',
  },
  tableWrapper: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.875rem',
  },
  th: {
    background: '#1e293b',
    color: '#7dd3fc',
    padding: '0.75rem 1rem',
    textAlign: 'left',
    fontWeight: 600,
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #334155',
  },
  td: {
    padding: '0.85rem 1rem',
    color: '#cbd5e1',
    borderBottom: '1px solid #1e293b',
  },
  muted: {
    color: '#94a3b8',
    fontSize: '0.9rem',
  },
}
