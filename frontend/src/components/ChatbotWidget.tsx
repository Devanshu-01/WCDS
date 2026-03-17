import { useState } from 'react'
import api from '../api/config'

interface Message {
  from: 'user' | 'bot'
  text: string
}

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    { from: 'bot', text: 'Hi! I\'m the WCDS assistant. Ask me about services, bookings, or navigation.' },
  ])
  const [loading, setLoading] = useState(false)

  const sendMessage = async () => {
    if (!input.trim()) return
    const userMsg = input.trim()
    setMessages((prev) => [...prev, { from: 'user', text: userMsg }])
    setInput('')
    setLoading(true)
    try {
      const res = await api.post('/chatbot', { message: userMsg })
      setMessages((prev) => [...prev, { from: 'bot', text: res.data.reply }])
    } catch {
      setMessages((prev) => [...prev, { from: 'bot', text: 'Sorry, I\'m unavailable right now.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((o) => !o)}
        style={styles.fab}
        title="Chat with WCDS Assistant"
      >
        {open ? '✕' : '💬'}
      </button>

      {/* Chat window */}
      {open && (
        <div style={styles.window}>
          <div style={styles.header}>
            <span>❄️ WCDS Assistant</span>
          </div>

          <div style={styles.messages}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  ...styles.bubble,
                  alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start',
                  background: m.from === 'user' ? '#0ea5e9' : '#1e293b',
                  color: '#f1f5f9',
                }}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div style={{ ...styles.bubble, alignSelf: 'flex-start', background: '#1e293b', color: '#94a3b8' }}>
                Typing...
              </div>
            )}
          </div>

          <div style={styles.inputRow}>
            <input
              style={styles.input}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask something..."
            />
            <button onClick={sendMessage} style={styles.sendBtn}>➤</button>
          </div>
        </div>
      )}
    </>
  )
}

const styles: Record<string, React.CSSProperties> = {
  fab: {
    position: 'fixed',
    bottom: '2rem',
    right: '2rem',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    background: '#0ea5e9',
    color: '#fff',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(14,165,233,0.4)',
    zIndex: 200,
  },
  window: {
    position: 'fixed',
    bottom: '5.5rem',
    right: '2rem',
    width: '340px',
    height: '440px',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '16px',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 200,
    overflow: 'hidden',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  header: {
    background: '#1e293b',
    padding: '0.9rem 1rem',
    color: '#7dd3fc',
    fontWeight: 700,
    fontSize: '0.95rem',
    borderBottom: '1px solid #334155',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  bubble: {
    padding: '0.6rem 0.9rem',
    borderRadius: '12px',
    fontSize: '0.85rem',
    maxWidth: '80%',
    lineHeight: 1.5,
  },
  inputRow: {
    display: 'flex',
    borderTop: '1px solid #334155',
    padding: '0.5rem',
    gap: '0.5rem',
  },
  input: {
    flex: 1,
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    color: '#f1f5f9',
    fontSize: '0.85rem',
    outline: 'none',
  },
  sendBtn: {
    background: '#0ea5e9',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '0 0.75rem',
    cursor: 'pointer',
    fontSize: '1rem',
  },
}
