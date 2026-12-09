// Owner: Mohit


// Owner: Mohit
// Step 1.4 - Login screen (UI only).
// This page does NOT talk to Firebase. It only collects the form values and
// calls onLogin({ id, password, role }). Navjot connects it to useAuth().login
// in step 1.8, so do not import useAuth or api.js here.

import { useState } from "react";
import Button from "../components/common/Button";

const NAVY = "#143694";
const TEAL = "#0d9688";

const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "staff", label: "Mess Staff" },
  { value: "admin", label: "Admin" },
];

const ID_LABEL = {
  student: "Roll number",
  staff: "Staff ID",
  admin: "Admin ID",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  fontSize: 15,
  border: "1px solid #cbd5e1",
  borderRadius: 6,
  outline: "none",
};

const labelStyle = {
  display: "block",
  fontSize: 14,
  fontWeight: 600,
  color: "#334155",
  marginBottom: 6,
};

/**
 * Props:
 *  onLogin: ({ id, password, role }) => void   called when the form is valid
 *  loading: boolean   disables the form and shows "Please wait..." on the button
 *  error: string      message shown above the button (comes from the parent)
 */
export default function Login({ onLogin, loading = false, error = "" }) {
  const [role, setRole] = useState("student");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    const cleanId = id.trim();
    if (!cleanId) {
      setFormError(`Please enter your ${ID_LABEL[role].toLowerCase()}.`);
      return;
    }
    if (!password) {
      setFormError("Please enter your password.");
      return;
    }
    setFormError("");
    onLogin?.({ id: cleanId, password, role });
  }

  const shownError = formError || error;

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fafc",
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          width: "100%",
          maxWidth: 400,
          background: "#fff",
          borderRadius: 12,
          padding: 28,
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div
            style={{
              width: 48,
              height: 48,
              margin: "0 auto 10px",
              borderRadius: 12,
              background: TEAL,
              color: "#fff",
              fontSize: 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            aria-hidden="true"
          >
            🍱
          </div>
          <h1 style={{ margin: 0, fontSize: 24, color: NAVY }}>Delicious Bite</h1>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "#64748b" }}>
            Sign in to choose your tiffin
          </p>
        </div>

        {/* Role selector */}
        <div style={{ marginBottom: 16 }}>
          <span style={labelStyle}>I am a</span>
          <div style={{ display: "flex", gap: 8 }} role="radiogroup" aria-label="Role">
            {ROLE_OPTIONS.map((r) => {
              const active = r.value === role;
              return (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={loading}
                  onClick={() => setRole(r.value)}
                  style={{
                    flex: 1,
                    padding: "8px 4px",
                    fontSize: 14,
                    fontWeight: 600,
                    borderRadius: 6,
                    cursor: loading ? "not-allowed" : "pointer",
                    border: `1px solid ${active ? NAVY : "#cbd5e1"}`,
                    background: active ? NAVY : "#fff",
                    color: active ? "#fff" : "#334155",
                  }}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ID */}
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="login-id" style={labelStyle}>
            {ID_LABEL[role]}
          </label>
          <input
            id="login-id"
            type="text"
            autoComplete="username"
            value={id}
            disabled={loading}
            onChange={(e) => setId(e.target.value)}
            placeholder={role === "student" ? "e.g. 12507085" : "e.g. staff01"}
            style={inputStyle}
          />
        </div>

        {/* Password */}
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="login-password" style={labelStyle}>
            Password
          </label>
          <div style={{ position: "relative" }}>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              disabled={loading}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              style={{ ...inputStyle, paddingRight: 64 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: NAVY,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {shownError && (
          <div
            role="alert"
            style={{
              marginBottom: 16,
              padding: "10px 12px",
              borderRadius: 6,
              background: "#fef2f2",
              color: "#b91c1c",
              fontSize: 14,
            }}
          >
            {shownError}
          </div>
        )}

        <Button type="submit" size="lg" fullWidth loading={loading}>
          Login
        </Button>
      </form>
    </div>
  );
}