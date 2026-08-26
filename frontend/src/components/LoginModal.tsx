import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types";
import { X, LogIn, UserPlus, AlertCircle, ShieldCheck } from "lucide-react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { login, register } = useAuth();
  const [tab, setTab] = useState<"login" | "register">("login");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("REPORTER");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (tab === "login") {
      const res = await login(email, password);
      setLoading(false);
      if (!res.success) {
        setError(res.error || "Login failed");
      } else {
        onClose();
      }
    } else {
      const res = await register(name, email, password, role);
      setLoading(false);
      if (!res.success) {
        setError(res.error || "Registration failed");
      } else {
        onClose();
      }
    }
  };

  const setTestAccount = (testEmail: string, testPass: string) => {
    setTab("login");
    setEmail(testEmail);
    setPassword(testPass);
    setError("");
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        
        {/* Header Tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--border-color)", background: "rgba(11, 15, 25, 0.4)" }}>
          <button
            onClick={() => { setTab("login"); setError(""); }}
            style={{
              flex: 1,
              padding: "1rem",
              background: "transparent",
              border: "none",
              borderBottom: tab === "login" ? "2px solid var(--primary)" : "none",
              color: tab === "login" ? "#fff" : "var(--text-muted)",
              fontWeight: 700,
              fontSize: "0.95rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4rem",
            }}
          >
            <LogIn size={16} /> Sign In
          </button>
          <button
            onClick={() => { setTab("register"); setError(""); }}
            style={{
              flex: 1,
              padding: "1rem",
              background: "transparent",
              border: "none",
              borderBottom: tab === "register" ? "2px solid var(--primary)" : "none",
              color: tab === "register" ? "#fff" : "var(--text-muted)",
              fontWeight: 700,
              fontSize: "0.95rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4rem",
            }}
          >
            <UserPlus size={16} /> Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "1.5rem" }}>
          
          {error && (
            <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid #ef4444", color: "#f87171", padding: "0.75rem 1rem", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {tab === "register" && (
            <>
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem" }}>Full Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Jane Reporter"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem" }}>Account Role</label>
                <select
                  className="input-field"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  <option value="REPORTER">Reporter (Submits Tickets)</option>
                  <option value="AGENT">Support Agent (Manages Tickets & SLAs)</option>
                </select>
              </div>
            </>
          )}

          <div style={{ marginBottom: "1rem" }}>
            <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem" }}>Email Address</label>
            <input
              type="email"
              className="input-field"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem" }}>Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.75rem" }} disabled={loading}>
            {loading ? "Processing..." : tab === "login" ? "Sign In" : "Create Account"}
          </button>

          {/* Quick Demo Credentials */}
          <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px dashed var(--border-color)" }}>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 700, marginBottom: "0.6rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <ShieldCheck size={14} color="var(--primary)" /> Demo Test Accounts (Click to Fill):
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: "0.78rem", padding: "0.4rem 0.6rem", justifyContent: "space-between" }}
                onClick={() => setTestAccount("reporter@example.com", "reporter123")}
              >
                <span>Jane Reporter (REPORTER)</span>
                <span className="mono-font" style={{ color: "var(--text-dim)", fontSize: "0.7rem" }}>reporter123</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: "0.78rem", padding: "0.4rem 0.6rem", justifyContent: "space-between" }}
                onClick={() => setTestAccount("agent@example.com", "agent123")}
              >
                <span>John Agent (AGENT)</span>
                <span className="mono-font" style={{ color: "var(--text-dim)", fontSize: "0.7rem" }}>agent123</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: "0.78rem", padding: "0.4rem 0.6rem", justifyContent: "space-between" }}
                onClick={() => setTestAccount("sarah@example.com", "agent456")}
              >
                <span>Sarah Support (AGENT)</span>
                <span className="mono-font" style={{ color: "var(--text-dim)", fontSize: "0.7rem" }}>agent456</span>
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
