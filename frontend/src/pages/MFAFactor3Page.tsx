import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCaesarChallenge, verifyCaesarAnswer } from '../api/auth'
import { decodeCaesar } from '../utils/caesar'

export default function MFAFactor3Page() {
  const navigate = useNavigate()
  const username = localStorage.getItem('wcds_username') || ''

  const [challenge, setChallenge] = useState<{ encoded: string; shift: number } | null>(null)
  const [answer, setAnswer] = useState('')
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    if (!localStorage.getItem('wcds_token')) {
      navigate('/login')
      return
    }
    getCaesarChallenge(username)
      .then(setChallenge)
      .catch(() => setError('Could not load cipher challenge.'))
      .finally(() => setFetching(false))
  }, [])

  // Live-decode preview as user types shift value awareness
  useEffect(() => {
    if (challenge) {
      setPreview(decodeCaesar(challenge.encoded, challenge.shift))
    }
  }, [challenge])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await verifyCaesarAnswer(username, answer)
      if (!result.success) {
        setError('Incorrect answer. Decode the cipher and try again.')
        return
      }
      // Auth complete — save role and redirect
      localStorage.setItem('wcds_role', result.role)
      navigate(result.role === 'operator' ? '/operator' : '/dashboard')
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
                background: i < 2 ? '#166534' : '#0ea5e9'
              }}>
                {i < 2 ? '✓' : '3'}
              </div>
              <span style={{
                ...styles.stepLabel,
                color: i < 2 ? '#86efac' : '#7dd3fc'
              }}>
                {label}
              </span>
            </div>
          ))}
        </div>

        <h2 style={styles.title}>Caesar Cipher Challenge</h2>
        <p style={styles.desc}>Step 3 of 3 — Decode the clue below</p>

        {fetching ? (
          <p style={styles.muted}>Loading challenge...</p>
        ) : challenge ? (
          <form onSubmit={handleSubmit} style={styles.form}>
            {/* Cipher display */}
            <div style={styles.cipherBox}>
              <div style={styles.cipherRow}>
                <span style={styles.cipherLabel}>Encoded Clue</span>
                <span style={styles.shiftBadge}>Shift: {challenge.shift}</span>
              </div>
              <p style={styles.cipherText}>{challenge.encoded}</p>
              <p style={styles.hint}>
                💡 Hint: Shift each letter <strong>{challenge.shift}</strong> position(s) backward in the alphabet.
              </p>
            </div>

            {/* Live decode helper */}
            <div style={styles.decodedBox}>
              <span style={styles.cipherLabel}>Decoded Preview</span>
              <p style={styles.decodedText}>{preview}</p>
            </div>

            <label style={styles.label}>Your Decoded Answer</label>
            <input
              style={styles.input}
              placeholder="Type the decoded text"
              value={answer}
              onChange={(e) => { setAnswer(e.target.value); setError('') }}
              required
            />

            {error && <p style={styles.error}>{error}</p>}

            <button type="submit" style={styles.btn} disabled={loading}>
              {loading ? 'Verifying...' : '✓ Complete Login'}
            </button>
          </form>
        ) : (
          <p style={styles.error}>{error || 'Challenge unavailable.'}</p>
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
    maxWidth: '460px',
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
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  cipherBox: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '1rem',
  },
  cipherRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  cipherLabel: {
    color: '#7dd3fc',
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.06em',
  },
  shiftBadge: {
    background: '#1e3a5f',
    color: '#7dd3fc',
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: 700,
  },
  cipherText: {
    margin: '0 0 0.5rem',
    color: '#f1f5f9',
    fontFamily: 'monospace',
    fontSize: '1.1rem',
    letterSpacing: '0.1em',
    wordBreak: 'break-all',
  },
  hint: {
    margin: 0,
    color: '#94a3b8',
    fontSize: '0.8rem',
    lineHeight: 1.5,
  },
  decodedBox: {
    background: '#052e16',
    border: '1px solid #166534',
    borderRadius: '10px',
    padding: '0.85rem 1rem',
  },
  decodedText: {
    margin: '0.3rem 0 0',
    color: '#86efac',
    fontFamily: 'monospace',
    fontSize: '1rem',
    letterSpacing: '0.08em',
    wordBreak: 'break-all',
  },
  label: {
    color: '#94a3b8',
    fontSize: '0.8rem',
    fontWeight: 600,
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
    marginTop: '0.5rem',
    background: '#16a34a',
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
    margin: 0,
  },
  muted: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '1rem',
  },
}
