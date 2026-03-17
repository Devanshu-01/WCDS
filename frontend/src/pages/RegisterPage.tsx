import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '../api/auth'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'client',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      await registerUser(form.username, form.password, form.email, form.role)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err: any) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.top}>
          <Link to="/" style={styles.back}>← Back</Link>
          <h1 style={styles.title}>❄️ WCDS</h1>
          <h2 style={styles.subtitle}>Create an Account</h2>
        </div>

        {success ? (
          <div style={styles.success}>
            ✅ Account created! Redirecting to login...
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={styles.form}>
            <label style={styles.label}>Username</label>
            <input
              name="username"
              style={styles.input}
              placeholder="johndoe"
              value={form.username}
              onChange={handleChange}
              required
            />

            <label style={styles.label}>Email</label>
            <input
              name="email"
              type="email"
              style={styles.input}
              placeholder="john@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />

            <label style={styles.label}>Role</label>
            <select name="role" style={styles.input} value={form.role} onChange={handleChange}>
              <option value="client">Registered Client</option>
              <option value="operator">Dispatch Operator</option>
            </select>

            <label style={styles.label}>Password</label>
            <input
              name="password"
              type="password"
              style={styles.input}
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={handleChange}
              required
            />

            <label style={styles.label}>Confirm Password</label>
            <input
              name="confirmPassword"
              type="password"
              style={styles.input}
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
            />

            {error && <p style={styles.error}>{error}</p>}

            <button type="submit" style={styles.btn} disabled={loading}>
              {loading ? 'Creating account...' : 'Register'}
            </button>

            <p style={styles.loginLink}>
              Already have an account? <Link to="/login" style={{ color: '#7dd3fc' }}>Login</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#0a0f1e',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    fontFamily: "'Segoe UI', sans-serif",
  },
  card: {
    background: '#0f172a',
    border: '1px solid #1e3a5f',
    borderRadius: '16px',
    padding: '2.5rem',
    width: '100%',
    maxWidth: '440px',
  },
  top: {
    textAlign: 'center',
    marginBottom: '1.5rem',
  },
  back: {
    display: 'block',
    color: '#64748b',
    textDecoration: 'none',
    fontSize: '0.85rem',
    marginBottom: '1rem',
    textAlign: 'left',
  },
  title: {
    margin: '0 0 0.25rem',
    color: '#7dd3fc',
    fontSize: '1.5rem',
  },
  subtitle: {
    margin: 0,
    color: '#f1f5f9',
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    color: '#94a3b8',
    fontSize: '0.8rem',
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
    fontSize: '0.95rem',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
  btn: {
    marginTop: '1rem',
    background: '#0ea5e9',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '0.75rem',
    fontWeight: 700,
    fontSize: '1rem',
    cursor: 'pointer',
  },
  error: {
    color: '#f87171',
    background: '#450a0a',
    padding: '0.6rem 0.9rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    margin: '0.25rem 0',
  },
  success: {
    color: '#86efac',
    background: '#052e16',
    padding: '1rem',
    borderRadius: '8px',
    textAlign: 'center',
    fontSize: '0.95rem',
  },
  loginLink: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: '0.875rem',
    marginTop: '0.5rem',
  },
}
