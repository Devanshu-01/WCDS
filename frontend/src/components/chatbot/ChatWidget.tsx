import { useState, useRef, useEffect, useCallback } from "react";
import "./ChatWidget.css";

interface Message {
  role: "user" | "bot";
  text: string;
  timestamp: string;
}

const PROXY_URL = import.meta.env.VITE_CHATBOT_PROXY_URL as string;

const WELCOME_MESSAGE: Message = {
  role: "bot",
  text: "Hi! I'm the WCDS Assistant. I can help you with:\n- App navigation (login, booking, feedback, concerns, dashboard)\n- Looking up a booking by reference number\n- Submitting a service concern\n\nHow can I help you?",
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
};

const SUGGESTED_QUESTIONS = [
  "How do I book a service?",
  "What services are available?",
  "How do I submit a concern?",
];

function generateSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(generateSessionId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const sendMessage = useCallback(async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setMessages(prev => [...prev, { role: "user", text, timestamp: now }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(PROXY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);

      const botTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setMessages(prev => [...prev, {
        role: "bot",
        text: data.reply || "I'm sorry, I didn't get a response. Please try again.",
        timestamp: botTime
      }]);

    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error("Chatbot error:", errMsg, { PROXY_URL, sessionId });
      const errTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const displayMsg = !PROXY_URL
        ? "Chatbot not configured — VITE_CHATBOT_PROXY_URL is missing from .env.local"
        : errMsg.includes("Failed to fetch") || errMsg.includes("NetworkError")
          ? `Connection failed — CORS error or proxy unreachable (${PROXY_URL})`
          : `Error: ${errMsg}`;
      setMessages(prev => [...prev, {
        role: "bot",
        text: displayMsg,
        timestamp: errTime
      }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, sessionId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Floating chat bubble */}
      <button
        className="chat-bubble"
        onClick={() => setOpen(prev => !prev)}
        aria-label="Open chat assistant"
      >
        {open ? (
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
        ) : (
          <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" /></svg>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="chat-panel" role="dialog" aria-label="WCDS Chat Assistant">

          {/* Header */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "14px 18px", background: "#0d1b2a",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 34, height: 34, borderRadius: "50%", background: "#2563eb",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
              }}>
                {"\uD83E\uDD16"}
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>WCDS Assistant</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>WinterCloud Dispatch System</div>
              </div>
            </div>
            <button
              onClick={() => setMessages([WELCOME_MESSAGE])}
              style={{
                fontSize: 11, padding: "3px 10px", borderRadius: 6,
                border: "1px solid rgba(239,68,68,0.4)",
                background: "transparent", color: "#ef4444", cursor: "pointer",
              }}
            >
              Clear
            </button>
          </div>

          {/* Messages */}
          <div style={{
            flex: 1, overflowY: "auto", padding: 16,
            display: "flex", flexDirection: "column", gap: 12,
            background: "#070f1a",
            scrollbarWidth: "thin" as const,
            scrollbarColor: "#1e3a5f transparent",
          }} role="log" aria-live="polite">
            {messages.map((msg, i) => (
              <div key={i} style={{
                display: "flex",
                flexDirection: msg.role === "user" ? "row-reverse" : "row",
                alignItems: "flex-start", gap: 8,
                maxWidth: "88%",
                alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              }}>
                {/* Bot avatar */}
                {msg.role === "bot" && (
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%", background: "#1e3a5f",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 14, flexShrink: 0,
                  }}>
                    {"\u2744"}
                  </div>
                )}
                <div style={{
                  display: "flex", flexDirection: "column",
                  alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                }}>
                  <div style={{
                    padding: msg.role === "user" ? "10px 14px" : "12px 16px",
                    borderRadius: 12,
                    fontSize: 13, lineHeight: 1.55, whiteSpace: "pre-wrap", wordBreak: "break-word",
                    ...(msg.role === "user"
                      ? { background: "linear-gradient(135deg, #1e40af, #3b82f6)", color: "#fff" }
                      : { background: "#0d1b2a", border: "1px solid rgba(255,255,255,0.08)", color: "#f1f5f9" }
                    ),
                  }}>
                    {msg.text}
                  </div>
                  <span style={{ fontSize: 11, color: "#475569", marginTop: 3, padding: "0 4px" }}>
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {/* Suggested questions — only when just the welcome message */}
            {messages.length === 1 && !loading && (
              <div style={{
                display: "flex", flexWrap: "wrap", gap: 0,
                paddingLeft: 36, marginTop: 4,
              }}>
                {SUGGESTED_QUESTIONS.map(q => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    style={{
                      background: "rgba(59,130,246,0.1)",
                      border: "1px solid rgba(59,130,246,0.3)",
                      borderRadius: 20, padding: "6px 14px",
                      fontSize: 13, color: "#60a5fa", cursor: "pointer",
                      margin: 4, transition: "background 0.15s",
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(59,130,246,0.2)"}
                    onMouseLeave={e => e.currentTarget.style.background = "rgba(59,130,246,0.1)"}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Typing indicator */}
            {loading && (
              <div className="chat-typing">
                <span /><span /><span />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "12px 14px", background: "#0d1b2a",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}>
            <textarea
              ref={inputRef}
              rows={1}
              placeholder="Type a message..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              aria-label="Chat message input"
              style={{
                flex: 1, borderRadius: 24,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#f1f5f9", padding: "9px 16px",
                fontSize: 13, outline: "none", resize: "none",
              }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              aria-label="Send message"
              style={{
                width: 36, height: 36, borderRadius: "50%",
                background: !input.trim() || loading ? "#1e3a5f" : "#3b82f6",
                border: "none", cursor: !input.trim() || loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, transition: "background 0.2s",
              }}
            >
              <svg viewBox="0 0 24 24" style={{ width: 16, height: 16, fill: "#fff" }}>
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </div>

        </div>
      )}
    </>
  );
}
