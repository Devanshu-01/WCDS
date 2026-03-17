import { Service } from '../api/services'
import { useNavigate } from 'react-router-dom'

interface Props {
  service: Service
  showBookButton?: boolean
}

export default function ServiceCard({ service, showBookButton = false }: Props) {
  const navigate = useNavigate()
  const token = localStorage.getItem('wcds_token')

  const handleBook = () => {
    if (!token) {
      navigate('/login')
    } else {
      navigate('/dashboard', { state: { preselectedService: service.serviceId } })
    }
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.category}>{service.category}</span>
        <span style={{ ...styles.badge, background: service.available ? '#166534' : '#7f1d1d' }}>
          {service.available ? 'Available' : 'Unavailable'}
        </span>
      </div>
      <h3 style={styles.name}>{service.name}</h3>
      <p style={styles.desc}>{service.description}</p>
      <div style={styles.footer}>
        <span style={styles.rate}>${service.hourlyRate}<span style={styles.per}>/hr</span></span>
        {showBookButton && service.available && (
          <button onClick={handleBook} style={styles.btn}>
            Book Now
          </button>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    transition: 'border-color 0.2s, transform 0.2s',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  category: {
    fontSize: '0.75rem',
    color: '#7dd3fc',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    fontWeight: 600,
  },
  badge: {
    fontSize: '0.7rem',
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    color: '#fff',
    fontWeight: 600,
  },
  name: {
    margin: 0,
    color: '#f1f5f9',
    fontSize: '1.1rem',
    fontWeight: 700,
  },
  desc: {
    margin: 0,
    color: '#94a3b8',
    fontSize: '0.875rem',
    lineHeight: 1.5,
    flexGrow: 1,
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '0.5rem',
  },
  rate: {
    color: '#7dd3fc',
    fontWeight: 700,
    fontSize: '1.2rem',
  },
  per: {
    fontSize: '0.8rem',
    color: '#64748b',
    fontWeight: 400,
  },
  btn: {
    background: '#0ea5e9',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem 1.2rem',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '0.875rem',
  },
}
