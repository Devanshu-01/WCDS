import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const links = user
    ? [
        ...(user.userRole === "customer"
          ? [
              { to: "/dashboard", label: "Dashboard" },
              { to: "/book-service", label: "Book Service" },
            ]
          : []),
        ...(user.userRole === "operator"
          ? [{ to: "/admin", label: "Admin Dashboard" }]
          : []),
        { to: "/feedback", label: "Feedback" },
        { to: "/about", label: "About" },
      ]
    : [
        { to: "/guest", label: "Explore" },
        { to: "/feedback", label: "Feedback" },
      ];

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
        {"\u2744"} WCDS
      </Link>

      {/* Nav links */}
      <div style={{ display: "flex", gap: 4, flex: 1 }}>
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

      {/* User / Auth section */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {user ? (
          <>
            <span style={{
              fontSize: 13,
              color: "#94b4cc",
              padding: "4px 10px",
              borderRadius: 20,
              background: "rgba(59,130,246,0.1)",
              border: "1px solid rgba(59,130,246,0.2)",
            }}>
              {user.userId}
              <span style={{
                marginLeft: 8,
                fontSize: 11,
                color: user.userRole === "operator" ? "#a78bfa" : "#60a5fa",
                fontWeight: 600,
                textTransform: "uppercase",
              }}>
                {user.userRole}
              </span>
            </span>
            <button
              onClick={handleLogout}
              style={{
                background: "none",
                border: "1px solid #1a3a52",
                borderRadius: 6,
                color: "#4e6a80",
                fontSize: 13,
                padding: "5px 14px",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.color = "#ef4444";
                e.currentTarget.style.borderColor = "rgba(239,68,68,0.3)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.color = "#4e6a80";
                e.currentTarget.style.borderColor = "#1a3a52";
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
          <Link to="/login" style={{
            color: "#60a5fa",
            textDecoration: "none",
            fontSize: 14,
            fontWeight: 600,
            padding: "6px 14px",
            borderRadius: 6,
            border: "1px solid rgba(59,130,246,0.3)",
            transition: "all 0.15s",
          }}>
            Login
          </Link>
          <Link to="/register" style={{
            color: "#94b4cc",
            textDecoration: "none",
            fontSize: 14,
            fontWeight: 600,
            padding: "6px 14px",
            borderRadius: 6,
            border: "1px solid #1a3a52",
            transition: "all 0.15s",
          }}>
            Register
          </Link>
          </>
        )}
      </div>
    </nav>
  );
}
