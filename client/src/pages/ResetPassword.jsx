
import { useState } from "react";
import { resetPassword } from "../services/api";

function ResetPassword({ token }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const data = await resetPassword(token, password);

      setSuccess(data.message);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={handleSubmit}>
        <h1 style={styles.heading}>EventSphere</h1>

        <h2 style={styles.title}>Reset Password</h2>

        <p style={styles.description}>
          Enter your new password below to secure your account.
        </p>

        <label style={styles.label}>New Password</label>

        <input
          style={styles.input}
          type={showPassword ? "text" : "password"}
          placeholder="Enter new password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />

        <label style={styles.label}>Confirm New Password</label>

        <input
          style={styles.input}
          type={showPassword ? "text" : "password"}
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          minLength={6}
          required
        />

        <label style={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          Show password
        </label>

        {error && (
          <p style={styles.error}>{error}</p>
        )}

        {success && (
          <div style={styles.success}>
            <p>{success}</p>
            <a href="/attendee-schedule" style={styles.link}>
              Go to Attendee Login
            </a>
          </div>
        )}

        <button
          type="submit"
          style={{
            ...styles.button,
            opacity: loading || success ? 0.6 : 1,
          }}
          disabled={loading || Boolean(success)}
        >
          {loading ? "Updating Password..." : "Reset Password"}
        </button>
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    background: "#f4f7fc",
    fontFamily: "Arial, sans-serif",
  },

  card: {
    width: "100%",
    maxWidth: "420px",
    padding: "35px",
    background: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 5px 25px rgba(0,0,0,0.08)",
  },

  heading: {
    color: "#2563eb",
    textAlign: "center",
    marginBottom: "25px",
  },

  title: {
    textAlign: "center",
    color: "#17233d",
  },

  description: {
    textAlign: "center",
    color: "#64748b",
    marginBottom: "25px",
    lineHeight: 1.5,
  },

  label: {
    display: "block",
    marginBottom: "8px",
    marginTop: "16px",
    fontWeight: "bold",
    color: "#17233d",
  },

  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    fontSize: "15px",
    boxSizing: "border-box",
  },

  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "15px",
    color: "#475569",
    fontSize: "14px",
  },

  button: {
    width: "100%",
    padding: "13px",
    marginTop: "22px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  error: {
    color: "#dc2626",
    background: "#fee2e2",
    padding: "10px",
    borderRadius: "5px",
    fontSize: "14px",
  },

  success: {
    color: "#166534",
    background: "#dcfce7",
    padding: "12px",
    borderRadius: "6px",
    fontSize: "14px",
  },

  link: {
    display: "inline-block",
    marginTop: "8px",
    color: "#2563eb",
    fontWeight: "bold",
    textDecoration: "none",
  },
};

export default ResetPassword;
