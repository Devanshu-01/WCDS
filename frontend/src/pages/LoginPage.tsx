import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AxiosError } from "axios";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/shared/Toast";
import api from "@/utils/api";
import "@/styles/login.css";

// ── Types ────────────────────────────────────────────────────────────────────

type Step = 1 | 2 | 3;

const STEP_LABELS: Record<Step, string> = {
  1: "Password",
  2: "Security Question",
  3: "Caesar Cipher",
};

// ── Component ────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(1);
  const [transitioning, setTransitioning] = useState(false);

  // Step 1
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  // Server-returned userId with correct casing — used for all Step 2/3 calls
  const authUserId = useRef("");

  // Step 2
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  // Step 3
  const [caesarClue, setCaesarClue] = useState("");
  const [caesarInstruction, setCaesarInstruction] = useState("");
  const [cipherAnswer, setCipherAnswer] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Unwrap API Gateway responses.
   * If the gateway returns the raw Lambda envelope { statusCode, body }
   * instead of proxying it, parse the nested body and surface the real status.
   */
  function unwrap(res: { status: number; data: Record<string, unknown> }) {
    const d = res.data;
    if (typeof d.statusCode === "number" && typeof d.body === "string") {
      // Raw Lambda envelope — parse the inner body
      return { status: d.statusCode as number, data: JSON.parse(d.body) };
    }
    return { status: res.status, data: d };
  }

  // ── Animated step transition ───────────────────────────────────────────────

  const advanceTo = (next: Step) => {
    setTransitioning(true);
    setTimeout(() => {
      setStep(next);
      setError(null);
      setTransitioning(false);
    }, 300);
  };

  // ── Step 1: Password ──────────────────────────────────────────────────────

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userId.trim() || !password.trim()) {
      setError("User ID and password are required.");
      return;
    }

    setLoading(true);
    try {
      const loginPayload = { userId: userId.trim(), password };
      console.log("Step 1: calling login API", loginPayload);
      const loginRaw = await api.post("/auth/login", loginPayload);
      const loginRes = unwrap(loginRaw);
      console.log("Step 1 response:", loginRes.status, loginRes.data);

      if (loginRes.status !== 200 || loginRes.data?.error) {
        setError(loginRes.data?.error || "Incorrect user ID or password.");
        return;
      }

      // Store the server-returned userId (correct casing) for all subsequent calls
      authUserId.current = loginRes.data.userId;
      console.log("Step 1: authUserId set to", authUserId.current);
      toast("success", "Password verified");

      // Fetch security question for step 2
      const questionRaw = await api.get("/auth/mfa/question", {
        params: { userId: authUserId.current },
      });
      const questionRes = unwrap(questionRaw);
      console.log("Step 1 → question fetch:", questionRes.status, questionRes.data);

      if (questionRes.status !== 200 || questionRes.data?.error) {
        setError(questionRes.data?.error || "Could not load security question.");
        return;
      }

      setSecurityQuestion(questionRes.data.securityQuestion);
      advanceTo(2);
    } catch (err) {
      if (err instanceof AxiosError) {
        console.log("Step 1 error:", err.response?.status, err.response?.data);
        setError(err.response?.data?.error || "Incorrect user ID or password.");
      } else {
        console.log("Step 1 unexpected error:", err);
        setError("Incorrect user ID or password.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Security Question ─────────────────────────────────────────────

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!answer.trim()) {
      setError("Please enter your answer.");
      return;
    }

    setLoading(true);
    try {
      const questionPayload = { userId: authUserId.current, answer: answer.trim() };
      console.log("Step 2: calling question API", questionPayload);
      const questionRaw = await api.post("/auth/mfa/question", questionPayload);
      const questionRes = unwrap(questionRaw);
      console.log("Step 2 response:", questionRes.status, questionRes.data);

      if (questionRes.status !== 200 || questionRes.data?.error) {
        setError(questionRes.data?.error || "Incorrect answer.");
        return;
      }

      toast("success", "Security question verified");

      // Only fetch Caesar cipher clue AFTER step 2 succeeds
      console.log("Step 2 passed — fetching Caesar clue");
      const caesarRaw = await api.get("/auth/mfa/caesar", {
        params: { userId: authUserId.current },
      });
      const caesarRes = unwrap(caesarRaw);
      console.log("Step 2 → caesar fetch:", caesarRes.status, caesarRes.data);

      if (caesarRes.status !== 200 || caesarRes.data?.error) {
        setError(caesarRes.data?.error || "Could not load Caesar challenge.");
        return;
      }

      setCaesarClue(caesarRes.data.clue);
      setCaesarInstruction(caesarRes.data.instruction);
      advanceTo(3);
    } catch (err) {
      if (err instanceof AxiosError) {
        console.log("Step 2 error:", err.response?.status, err.response?.data);
        setError(err.response?.data?.error || "Incorrect answer. Please try again.");
      } else {
        console.log("Step 2 unexpected error:", err);
        setError("Incorrect answer. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: Caesar Cipher ─────────────────────────────────────────────────

  const handleCipherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!cipherAnswer.trim()) {
      setError("Please enter the decoded word.");
      return;
    }

    setLoading(true);
    try {
      const caesarPayload = { userId: authUserId.current, answer: cipherAnswer.trim() };
      console.log("Step 3: calling caesar API", caesarPayload);
      const caesarRaw = await api.post("/auth/mfa/caesar", caesarPayload);
      const caesarRes = unwrap(caesarRaw);
      console.log("Step 3 response:", caesarRes.status, caesarRes.data);

      if (caesarRes.status !== 200 || caesarRes.data?.error || !caesarRes.data?.sessionToken) {
        setError(caesarRes.data?.error || "Incorrect. Try decoding the cipher again.");
        return;
      }

      const { sessionToken, userRole } = caesarRes.data;
      login({ userId: authUserId.current, userRole, sessionToken });
      toast("success", "Authentication complete!");

      // Redirect based on role
      navigate(userRole === "operator" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      if (err instanceof AxiosError) {
        console.log("Step 3 error:", err.response?.status, err.response?.data);
        setError(err.response?.data?.error || "Incorrect. Try decoding the cipher again.");
      } else {
        setError("Incorrect. Try decoding the cipher again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="login-page">
      {/* Snowflake background accents */}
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

      <div className="login-container">
        {/* Brand */}
        <div className="login-brand">
          <span className="login-brand-icon">{"\u2744"}</span>
          <h1>WCDS</h1>
          <p>WinterCloud Dispatch System</p>
        </div>

        {/* Step progress indicator */}
        <div className="mfa-progress">
          {([1, 2, 3] as Step[]).map((s) => (
            <div key={s} className="mfa-step-wrapper">
              <div
                className={`mfa-step-dot ${
                  s < step ? "completed" : s === step ? "active" : ""
                }`}
              >
                {s < step ? (
                  <svg viewBox="0 0 24 24" className="mfa-check">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                  </svg>
                ) : (
                  s
                )}
              </div>
              <span
                className={`mfa-step-label ${
                  s <= step ? "label-active" : ""
                }`}
              >
                {STEP_LABELS[s]}
              </span>
              {s < 3 && (
                <div
                  className={`mfa-step-line ${s < step ? "line-done" : ""}`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Form card */}
        <div className={`login-card ${transitioning ? "card-exit" : "card-enter"}`}>
          {error && <div className="alert alert-error">{error}</div>}

          {/* ── Step 1: Password ── */}
          {step === 1 && (
            <form onSubmit={handlePasswordSubmit}>
              <h2 className="login-step-title">Sign In</h2>
              <p className="login-step-subtitle">
                Enter your credentials to begin authentication
              </p>

              <div className="form-group">
                <label>User ID</label>
                <input
                  type="text"
                  placeholder="Enter your user ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                className="btn-primary login-btn"
                disabled={loading}
              >
                {loading ? "Verifying..." : "Continue"}
              </button>
            </form>
          )}

          {/* ── Step 2: Security Question ── */}
          {step === 2 && (
            <form onSubmit={handleQuestionSubmit}>
              <h2 className="login-step-title">Security Question</h2>
              <p className="login-step-subtitle">
                Answer the question you set during registration
              </p>

              <div className="login-question-box">
                <span className="login-question-icon">?</span>
                <span>{securityQuestion}</span>
              </div>

              <div className="form-group">
                <label>Your Answer</label>
                <input
                  type="text"
                  placeholder="Type your answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="btn-primary login-btn"
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify Answer"}
              </button>
            </form>
          )}

          {/* ── Step 3: Caesar Cipher ── */}
          {step === 3 && (
            <form onSubmit={handleCipherSubmit}>
              <h2 className="login-step-title">Caesar Cipher Challenge</h2>
              <p className="login-step-subtitle">
                Decode the encrypted word to complete authentication
              </p>

              <div className="login-cipher-box">
                <div className="cipher-clue-label">Encrypted Clue</div>
                <div className="cipher-clue-value">{caesarClue}</div>
                <div className="cipher-instruction">{caesarInstruction}</div>
              </div>

              <div className="form-group">
                <label>Decoded Answer</label>
                <input
                  type="text"
                  placeholder="Enter the decoded word"
                  value={cipherAnswer}
                  onChange={(e) => setCipherAnswer(e.target.value)}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="btn-primary login-btn"
                disabled={loading}
              >
                {loading ? "Authenticating..." : "Complete Login"}
              </button>
            </form>
          )}
        </div>

        {/* Continue as Guest */}
        <button
          type="button"
          onClick={() => navigate("/guest")}
          style={{
            width: "100%",
            maxWidth: 400,
            margin: "0 auto",
            display: "block",
            padding: "12px 24px",
            background: "transparent",
            border: "1px solid #1a3a52",
            borderRadius: 8,
            color: "#94b4cc",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.15s",
            marginTop: 8,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = "rgba(59,130,246,0.4)";
            e.currentTarget.style.color = "#60a5fa";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = "#1a3a52";
            e.currentTarget.style.color = "#94b4cc";
          }}
        >
          Continue as Guest
        </button>

        {/* Footer link */}
        <p className="login-footer">
          Don't have an account?{" "}
          <Link to="/register" className="login-link">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
