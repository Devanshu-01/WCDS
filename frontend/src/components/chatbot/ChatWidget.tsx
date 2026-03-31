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

function generateSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function ChatWidget() {
  const [open, setOpen]           = useState(false);
  const [messages, setMessages]   = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [sessionId]               = useState(generateSessionId);
  const messagesEndRef             = useRef<HTMLDivElement>(null);
  const inputRef                   = useRef<HTMLTextAreaElement>(null);

  // Scroll to latest message whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Focus input when panel opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Add user message immediately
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
          // Close icon
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        ) : (
          // Chat icon
          <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/></svg>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="chat-panel" role="dialog" aria-label="WCDS Chat Assistant">

          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar">🤖</div>
              <div>
                <div className="chat-title">WCDS Assistant</div>
                <div className="chat-subtitle">WinterCloud Dispatch System</div>
              </div>
            </div>
            <button className="chat-close" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
          </div>

          {/* Messages */}
          <div className="chat-messages" role="log" aria-live="polite">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-message ${msg.role}`}>
                <div className="chat-bubble-text">{msg.text}</div>
                <span className="chat-timestamp">{msg.timestamp}</span>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="chat-typing">
                <span /><span /><span />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chat-input-area">
            <textarea
              ref={inputRef}
              className="chat-input"
              rows={1}
              placeholder="Type a message..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              aria-label="Chat message input"
            />
            <button
              className="chat-send"
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              aria-label="Send message"
            >
              <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>

        </div>
      )}
    </>
  );
}
