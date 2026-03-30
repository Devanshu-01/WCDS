import { ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";
import ChatWidget from "@/components/chatbot/ChatWidget";

interface Props {
  children: ReactNode;
}

const SNOWFLAKES = Array.from({ length: 10 }, (_, i) => i + 1);

export default function Layout({ children }: Props) {
  return (
    <div style={{ minHeight: "100vh", background: "#07111f", position: "relative" }}>
      {/* Drifting snowflakes background */}
      <div className="login-snow" style={{ position: "fixed", zIndex: 0 }}>
        {SNOWFLAKES.map(n => (
          <span key={n} className={`snowflake sf-${n}`}>{"\u2744"}</span>
        ))}
      </div>
      <Navbar />
      <main className="page-content" style={{ position: "relative", zIndex: 1 }}>
        {children}
      </main>
      <ChatWidget />
    </div>
  );
}
