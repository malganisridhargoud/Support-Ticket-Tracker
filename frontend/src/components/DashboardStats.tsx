import React from "react";
import { TicketDashboard, SLAState, TicketStatus } from "../types";
import { Ticket, Clock, AlertTriangle, XCircle } from "lucide-react";

interface DashboardStatsProps {
  stats: TicketDashboard | undefined;
  loading: boolean;
  activeStatusFilter: TicketStatus | "ALL";
  activeSLAFilter: SLAState | "ALL";
  onSelectFilter: (status: TicketStatus | "ALL", slaState: SLAState | "ALL") => void;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  stats,
  loading,
  activeStatusFilter,
  activeSLAFilter,
  onSelectFilter,
}) => {
  const cards = [
    {
      id: "OPEN",
      title: "Open Tickets",
      value: stats?.openTickets ?? 0,
      icon: Ticket,
      color: "#38bdf8",
      borderColor: "rgba(56, 189, 248, 0.3)",
      bg: "rgba(14, 165, 233, 0.08)",
      isActive: activeStatusFilter === "OPEN",
      onClick: () => onSelectFilter(activeStatusFilter === "OPEN" ? "ALL" : "OPEN", "ALL"),
    },
    {
      id: "IN_PROGRESS",
      title: "In Progress",
      value: stats?.inProgressTickets ?? 0,
      icon: Clock,
      color: "#c084fc",
      borderColor: "rgba(192, 132, 252, 0.3)",
      bg: "rgba(168, 85, 247, 0.08)",
      isActive: activeStatusFilter === "IN_PROGRESS",
      onClick: () => onSelectFilter(activeStatusFilter === "IN_PROGRESS" ? "ALL" : "IN_PROGRESS", "ALL"),
    },
    {
      id: "AT_RISK",
      title: "SLA At Risk",
      value: stats?.atRiskTickets ?? 0,
      icon: AlertTriangle,
      color: "#fbbf24",
      borderColor: "rgba(251, 191, 36, 0.4)",
      bg: "rgba(245, 158, 11, 0.1)",
      isGlow: (stats?.atRiskTickets ?? 0) > 0,
      glowClass: "glow-at-risk",
      isActive: activeSLAFilter === "AT_RISK",
      onClick: () => onSelectFilter("ALL", activeSLAFilter === "AT_RISK" ? "ALL" : "AT_RISK"),
    },
    {
      id: "BREACHED",
      title: "SLA Breached",
      value: stats?.breachedTickets ?? 0,
      icon: XCircle,
      color: "#f87171",
      borderColor: "rgba(248, 113, 113, 0.4)",
      bg: "rgba(239, 68, 68, 0.1)",
      isGlow: (stats?.breachedTickets ?? 0) > 0,
      glowClass: "glow-breached",
      isActive: activeSLAFilter === "BREACHED",
      onClick: () => onSelectFilter("ALL", activeSLAFilter === "BREACHED" ? "ALL" : "BREACHED"),
    },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            onClick={card.onClick}
            className={`glass-panel ${card.isGlow ? card.glowClass : ""}`}
            style={{
              padding: "1.25rem",
              borderRadius: "12px",
              border: `1px solid ${card.isActive ? card.color : card.borderColor}`,
              background: card.isActive ? card.bg : "var(--bg-card-glass)",
              cursor: "pointer",
              transition: "all 0.2s ease-in-out",
              boxShadow: card.isActive ? `0 0 12px ${card.borderColor}` : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <span style={{ fontSize: "0.825rem", color: "var(--text-muted)", fontWeight: 600 }}>
                {card.title}
              </span>
              <div style={{ background: card.bg, padding: "0.4rem", borderRadius: "8px" }}>
                <Icon size={18} color={card.color} />
              </div>
            </div>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, color: card.color, lineHeight: 1 }}>
              {loading ? "..." : card.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};
