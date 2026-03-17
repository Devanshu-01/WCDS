import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginFactor1 } from '../api/auth'

export default function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const token = await loginFactor1(username, password)
      // Save token and username temporarily — role confirmed after Factor 3
      localStorage.setItem('wcds_token', token)
      localStorage.setItem('wcds_username', username)
      // Move to Factor 2
      navigate('/login/factor2')
    } catch (err: any) {
      setError(err.message || 'Invalid username or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <Link to="/" style={styles.back}>← Back to Home</Link>

        {/* Step indicator */}
        <div style={styles.steps}>
          {['Password', 'Security Q', 'Cipher'].map((label, i) => (
            <div key={i} style={styles.stepItem}>
              <div style={{ ...styles.stepDot, background: i === 0 ? '#0ea5e9' : '#334155' }}>
                {i + 1}
              </div>
              <span style={{ ...styles.stepLabel, color: i === 0 ? '#7dd3fc' : '#475569' }}>
                {label}
              </span>
            </div>
          ))}
        </div>

        <h2 style={styles.title}>❄️ Sign In</h2>
        <p style={styles.desc}>Step 1 of 3 — Enter your credentials</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Username</label>
          <input
            style={styles.input}
            placeholder="Your username"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setError('') }}
            required
          />

          <label style={styles.label}>Password</label>
          <input
            type="password"
            style={styles.input}
            placeholder="Your password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError('') }}
            required
          />

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? 'Verifying...' : 'Continue →'}
          </button>
        </form>

        <p style={styles.registerLink}>
          No account? <Link to="/register" style={{ color: '#7dd3fc' }}>Register here</Link>
        </p>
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
    maxWidth: '420px',
  },
  back: {
    display: 'block',
    color: '#64748b',
    textDecoration: 'none',
    fontSize: '0.85rem',
    marginBottom: '1.5rem',
  },
  steps: {
    display: 'flex',
    justifyContent: 'center',
    gap: '2rem',
    marginBottom: '1.5rem',
  },
  stepItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.3rem',
  },
  stepDot: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: 700,
    fontSize: '0.85rem',
  },
  stepLabel: {
    fontSize: '0.7rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  title: {
    margin: '0 0 0.25rem',
    color: '#f1f5f9',
    fontSize: '1.4rem',
    fontWeight: 700,
    textAlign: 'center',
  },
  desc: {
    margin: '0 0 1.5rem',
    color: '#94a3b8',
    fontSize: '0.875rem',
    textAlign: 'center',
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
  registerLink: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: '0.875rem',
    marginTop: '1rem',
  },
}
