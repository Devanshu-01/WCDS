import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSecurityQuestion, verifySecurityAnswer } from '../api/auth'

export default function MFAFactor2Page() {
  const navigate = useNavigate()
  const username = localStorage.getItem('wcds_username') || ''
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  // Redirect if no token (user hasn't done Factor 1)
  useEffect(() => {
    if (!localStorage.getItem('wcds_token')) {
      navigate('/login')
      return
    }
    getSecurityQuestion(username)
      .then(setQuestion)
      .catch(() => setError('Could not load security question.'))
      .finally(() => setFetching(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const ok = await verifySecurityAnswer(username, answer)
      if (!ok) {
        setError('Incorrect answer. Please try again.')
        return
      }
      navigate('/login/factor3')
    } catch {
      setError('Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Step indicator */}
        <div style={styles.steps}>
          {['Password', 'Security Q', 'Cipher'].map((label, i) => (
            <div key={i} style={styles.stepItem}>
              <div style={{
                ...styles.stepDot,
                background: i === 0 ? '#166534' : i === 1 ? '#0ea5e9' : '#334155'
              }}>
                {i === 0 ? '✓' : i + 1}
              </div>
              <span style={{
                ...styles.stepLabel,
                color: i === 0 ? '#86efac' : i === 1 ? '#7dd3fc' : '#475569'
              }}>
                {label}
              </span>
            </div>
          ))}
        </div>

        <h2 style={styles.title}>Security Question</h2>
        <p style={styles.desc}>Step 2 of 3 — Answer your security question</p>

        {fetching ? (
          <p style={styles.muted}>Loading question...</p>
        ) : (
          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.questionBox}>
              <span style={styles.questionLabel}>Your Question</span>
              <p style={styles.questionText}>{question || 'No question found.'}</p>
            </div>

            <label style={styles.label}>Your Answer</label>
            <input
              style={styles.input}
              placeholder="Enter your answer"
              value={answer}
              onChange={(e) => { setAnswer(e.target.value); setError('') }}
              required
            />

            {error && <p style={styles.error}>{error}</p>}

            <button type="submit" style={styles.btn} disabled={loading || !question}>
              {loading ? 'Verifying...' : 'Continue →'}
            </button>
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
    maxWidth: '420px',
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
    textTransform: 'uppercase' as const,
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
  questionBox: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '1rem',
    marginBottom: '0.75rem',
  },
  questionLabel: {
    display: 'block',
    color: '#7dd3fc',
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.06em',
    marginBottom: '0.4rem',
  },
  questionText: {
    margin: 0,
    color: '#f1f5f9',
    fontSize: '0.95rem',
    lineHeight: 1.5,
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
    textTransform: 'uppercase' as const,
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
    boxSizing: 'border-box' as const,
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
  },
  muted: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '1rem',
  },
}
