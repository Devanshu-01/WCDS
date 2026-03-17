import { Link, useNavigate } from 'react-router-dom'

export default function Navbar() {
  const navigate = useNavigate()
  const token = localStorage.getItem('wcds_token')
  const role = localStorage.getItem('wcds_role')
  const username = localStorage.getItem('wcds_username')

  const handleLogout = () => {
    localStorage.clear()
    navigate('/')
  }

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>
        ❄️ WCDS
      </Link>

      <div style={styles.links}>
        <Link to="/" style={styles.link}>Services</Link>
        <Link to="/feedback" style={styles.link}>Feedback</Link>

        {!token ? (
          <>
            <Link to="/login" style={styles.link}>Login</Link>
            <Link to="/register" style={styles.btnOutline}>Register</Link>
          </>
        ) : (
          <>
            {role === 'client' && (
              <Link to="/dashboard" style={styles.link}>My Bookings</Link>
            )}
            {role === 'operator' && (
              <Link to="/operator" style={styles.link}>Dashboard</Link>
            )}
            <span style={styles.username}>👤 {username}</span>
            <button onClick={handleLogout} style={styles.btnLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  )
}

const styles: Record<string, React.CSSProperties> = {
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 2rem',
    background: '#0f172a',
    borderBottom: '1px solid #1e3a5f',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  brand: {
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#7dd3fc',
    textDecoration: 'none',
    letterSpacing: '0.05em',
  },
  links: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
  },
  link: {
    color: '#cbd5e1',
    textDecoration: 'none',
    fontSize: '0.9rem',
    transition: 'color 0.2s',
  },
  btnOutline: {
    color: '#7dd3fc',
    border: '1px solid #7dd3fc',
    borderRadius: '6px',
    padding: '0.4rem 1rem',
    textDecoration: 'none',
    fontSize: '0.9rem',
    transition: 'background 0.2s',
  },
  btnLogout: {
    background: 'transparent',
    border: '1px solid #ef4444',
    color: '#ef4444',
    borderRadius: '6px',
    padding: '0.4rem 1rem',
    cursor: 'pointer',
    fontSize: '0.9rem',
  },
  username: {
    color: '#94a3b8',
    fontSize: '0.85rem',
  },
}
