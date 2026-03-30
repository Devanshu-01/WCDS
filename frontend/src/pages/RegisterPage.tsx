import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/components/shared/Toast";
import api from "@/utils/api";
import "@/styles/login.css";

// ── Constants ────────────────────────────────────────────────────────────────

const SECURITY_QUESTIONS = [
  "What is your favorite color?",
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your elementary school?",
];

// ── Component ────────────────────────────────────────────────────────────────

export default function RegisterPage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [userRole, setUserRole] = useState<"customer" | "operator">("customer");
  const [securityQuestion, setSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Password requirement checks
  const pwRequirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "1 uppercase letter", met: /[A-Z]/.test(password) },
    { label: "1 lowercase letter", met: /[a-z]/.test(password) },
    { label: "1 number", met: /\d/.test(password) },
    { label: "1 special character", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const allPwMet = pwRequirements.every((r) => r.met);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!userId.trim() || !email.trim() || !password || !securityAnswer.trim()) {
      setError("All fields are required.");
      return;
    }

    if (!allPwMet) {
      setError("Password does not meet all requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        userId: userId.trim(),
        email: email.trim(),
        password,
        userRole,
        securityQuestion,
        securityAnswer: securityAnswer.trim(),
      };
      console.log("[Register] URL:", api.defaults.baseURL + "/auth/register");
      console.log("[Register] Payload:", payload);
      await api.post("/auth/register", payload);

      toast("success", "Account created! Please sign in.");
      navigate("/login", { replace: true });
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && "response" in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        setError(axiosErr.response?.data?.error || "Registration failed.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Snowflakes — same as login */}
      <div className="login-snow" aria-hidden="true">
        <span className="snowflake sf-1">{"\u2744"}</span>
        <span className="snowflake sf-2">{"\u2744"}</span>
        <span className="snowflake sf-3">{"\u2746"}</span>
        <span className="snowflake sf-4">{"\u2744"}</span>
        <span className="snowflake sf-5">{"\u2746"}</span>
        <span className="snowflake sf-6">{"\u2744"}</span>
        <span className="snowflake sf-7">{"\u2746"}</span>
        <span className="snowflake sf-8">{"\u2744"}</span>
        <span className="snowflake sf-9">{"\u2744"}</span>
        <span className="snowflake sf-10">{"\u2746"}</span>
      </div>

      <div className="login-container" style={{ maxWidth: 480 }}>
        {/* Brand */}
        <div className="login-brand">
          <span className="login-brand-icon">{"\u2744"}</span>
          <h1>WCDS</h1>
          <p>Create your account</p>
        </div>

        {/* Form card */}
        <div className="login-card card-enter">
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <h2 className="login-step-title">Register</h2>
            <p className="login-step-subtitle">
              Fill in your details to get started with WinterCloud Dispatch
            </p>

            {/* Row: userId + email */}
            <div className="register-row">
              <div className="form-group">
                <label>User ID</label>
                <input
                  type="text"
                  placeholder="Choose a unique ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Row: password + confirm */}
            <div className="register-row">
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>

              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
            </div>

            {/* Password requirements checklist */}
            {password.length > 0 && (
              <ul className="pw-checklist">
                {pwRequirements.map((r) => (
                  <li key={r.label} className={r.met ? "pw-met" : "pw-unmet"}>
                    <span className="pw-icon">{r.met ? "\u2713" : "\u2715"}</span>
                    {r.label}
                  </li>
                ))}
              </ul>
            )}

            {/* Role */}
            <div className="form-group">
              <label>Role</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as "customer" | "operator")}
              >
                <option value="customer">Customer</option>
                <option value="operator">Dispatch Operator</option>
              </select>
            </div>

            {/* Security question */}
            <div className="form-group">
              <label>Security Question</label>
              <select
                value={securityQuestion}
                onChange={(e) => setSecurityQuestion(e.target.value)}
              >
                {SECURITY_QUESTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Security Answer</label>
              <input
                type="text"
                placeholder="Your answer (used for MFA)"
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-primary login-btn"
              disabled={loading || !allPwMet}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="login-footer">
          Already have an account?{" "}
          <Link to="/login" className="login-link">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
