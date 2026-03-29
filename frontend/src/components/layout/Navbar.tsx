import { Link, useLocation } from "react-router-dom";

const links = [
  { to: "/feedback", label: "Feedback" },
  { to: "/admin",    label: "Admin Dashboard" },
];

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <nav style={{
      background: "#060f1c",
      borderBottom: "1px solid #1a3a52",
      padding: "0 24px",
      display: "flex",
      alignItems: "center",
      height: 56,
      position: "sticky",
      top: 0,
      zIndex: 100,
    }}>
      {/* Brand */}
      <Link to="/" style={{
        color: "#fff",
        textDecoration: "none",
        fontWeight: 700,
        fontSize: 16,
        letterSpacing: "0.02em",
        marginRight: 40,
        whiteSpace: "nowrap",
      }}>
        ❄ WCDS
      </Link>

      {/* Nav links */}
      <div style={{ display: "flex", gap: 4 }}>
        {links.map(({ to, label }) => {
          const active = pathname === to;
          return (
            <Link key={to} to={to} style={{
              color: active ? "#fff" : "#4e6a80",
              textDecoration: "none",
              fontSize: 14,
              fontWeight: active ? 600 : 400,
              padding: "6px 14px",
              borderRadius: 6,
              background: active ? "#1a3a52" : "transparent",
              transition: "all 0.15s",
            }}>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
