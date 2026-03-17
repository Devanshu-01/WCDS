import { Feedback } from '../api/feedback'

interface Props {
  feedbacks: Feedback[]
  loading?: boolean
}

const sentimentColor: Record<string, string> = {
  POSITIVE: '#166534',
  NEGATIVE: '#7f1d1d',
  NEUTRAL: '#1e3a5f',
  MIXED: '#713f12',
}

const sentimentEmoji: Record<string, string> = {
  POSITIVE: '😊',
  NEGATIVE: '😞',
  NEUTRAL: '😐',
  MIXED: '🤔',
}

export default function FeedbackTable({ feedbacks, loading }: Props) {
  if (loading) {
    return <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>Loading feedback...</p>
  }

  if (feedbacks.length === 0) {
    return <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>No feedback yet.</p>
  }

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            {['Service', 'Comment', 'Rating', 'Sentiment', 'Date'].map((h) => (
              <th key={h} style={styles.th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {feedbacks.map((fb) => (
            <tr key={fb.feedbackId} style={styles.tr}>
              <td style={styles.td}>{fb.serviceName}</td>
              <td style={{ ...styles.td, maxWidth: '260px' }}>{fb.comment}</td>
              <td style={styles.td}>{'⭐'.repeat(fb.rating)}</td>
              <td style={styles.td}>
                <span
                  style={{
                    ...styles.badge,
                    background: sentimentColor[fb.sentiment] || '#1e293b',
                  }}
                >
                  {sentimentEmoji[fb.sentiment]} {fb.sentiment}
                </span>
              </td>
              <td style={styles.td}>
                {new Date(fb.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    overflowX: 'auto',
    borderRadius: '12px',
    border: '1px solid #334155',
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
    fontSize: '0.8rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #334155',
  },
  tr: {
    borderBottom: '1px solid #1e293b',
  },
  td: {
    padding: '0.85rem 1rem',
    color: '#cbd5e1',
    verticalAlign: 'top',
  },
  badge: {
    display: 'inline-block',
    padding: '0.25rem 0.65rem',
    borderRadius: '999px',
    color: '#fff',
    fontSize: '0.75rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
}
