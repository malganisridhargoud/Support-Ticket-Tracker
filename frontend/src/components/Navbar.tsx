import React from "react";
import { useAuth } from "../context/AuthContext";
import { 
  ShieldAlert, 
  PlusCircle, 
  Calendar, 
  UserCheck, 
  LogOut, 
  LogIn, 
  User as UserIcon,
  Sparkles
} from "lucide-react";

interface NavbarProps {
  onOpenCreateTicket: () => void;
  onOpenHolidays: () => void;
  onOpenLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCreateTicket,
  onOpenHolidays,
  onOpenLogin,
}) => {
  const { user, logout, switchTestAccount } = useAuth();

  return (
    <header className="glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0, position: "sticky", top: 0, zIndex: 40 }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0.85rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        
        {/* Brand Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)", padding: "0.55rem", borderRadius: "10px", display: "flex" }}>
            <ShieldAlert size={22} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: "1.15rem", letterSpacing: "-0.02em", background: "linear-gradient(90deg, #fff 0%, #cbd5e1 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              SLA Support Desk
            </div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 500 }}>
              Business-Hours SLA Engine
            </div>
          </div>
        </div>

        {/* Center: Quick Account Switcher for Instant Testing */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "rgba(11, 15, 25, 0.5)", padding: "0.3rem 0.6rem", borderRadius: "20px", border: "1px solid var(--border-color)" }}>
          <span style={{ fontSize: "0.72rem", color: "var(--text-dim)", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.25rem", paddingLeft: "0.25rem" }}>
            <Sparkles size={12} color="#fbbf24" /> Quick Login:
          </span>
          <button
            onClick={() => switchTestAccount("reporter@example.com", "reporter123")}
            className="btn"
            style={{
              padding: "0.2rem 0.5rem",
              fontSize: "0.72rem",
              background: user?.email === "reporter@example.com" ? "var(--primary)" : "transparent",
              color: user?.email === "reporter@example.com" ? "#fff" : "var(--text-muted)",
              borderRadius: "12px",
            }}
          >
            Jane (Reporter)
          </button>
          <button
            onClick={() => switchTestAccount("agent@example.com", "agent123")}
            className="btn"
            style={{
              padding: "0.2rem 0.5rem",
              fontSize: "0.72rem",
              background: user?.email === "agent@example.com" ? "var(--primary)" : "transparent",
              color: user?.email === "agent@example.com" ? "#fff" : "var(--text-muted)",
              borderRadius: "12px",
            }}
          >
            John (Agent)
          </button>
        </div>

        {/* Right Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {user && (
            <button onClick={onOpenCreateTicket} className="btn btn-primary">
              <PlusCircle size={16} /> New Ticket
            </button>
          )}

          {user?.role === "AGENT" && (
            <button onClick={onOpenHolidays} className="btn btn-secondary">
              <Calendar size={16} /> Business Holidays
            </button>
          )}

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", paddingLeft: "0.5rem", borderLeft: "1px solid var(--border-color)" }}>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.85rem", fontWeight: 700 }}>{user.name}</div>
                <span 
                  className="badge" 
                  style={{
                    fontSize: "0.62rem",
                    padding: "0.15rem 0.4rem",
                    background: user.role === "AGENT" ? "rgba(139, 92, 246, 0.2)" : "rgba(59, 130, 246, 0.2)",
                    color: user.role === "AGENT" ? "#c084fc" : "#60a5fa",
                    border: `1px solid ${user.role === "AGENT" ? "#8b5cf6" : "#3b82f6"}`
                  }}
                >
                  {user.role}
                </span>
              </div>
              <button onClick={logout} className="btn btn-secondary" style={{ padding: "0.45rem" }} title="Logout">
                <LogOut size={16} color="#f87171" />
              </button>
            </div>
          ) : (
            <button onClick={onOpenLogin} className="btn btn-secondary">
              <LogIn size={16} /> Sign In / Register
            </button>
          )}
        </div>

      </div>
    </header>
  );
};
