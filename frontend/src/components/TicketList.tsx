import React, { useState } from "react";
import { Ticket, TicketStatus, Priority, SLAState } from "../types";
import { 
  Search, 
  Filter, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  User, 
  MessageSquare, 
  Tag, 
  ChevronRight,
  RefreshCw
} from "lucide-react";

interface TicketListProps {
  tickets: Ticket[];
  loading: boolean;
  onSelectTicket: (ticket: Ticket) => void;
  statusFilter: TicketStatus | "ALL";
  setStatusFilter: (status: TicketStatus | "ALL") => void;
  priorityFilter: Priority | "ALL";
  setPriorityFilter: (priority: Priority | "ALL") => void;
  slaFilter: SLAState | "ALL";
  setSlaFilter: (sla: SLAState | "ALL") => void;
  onRefresh: () => void;
}

export const formatMinutes = (mins: number) => {
  if (mins < 0) {
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${h > 0 ? `${h}h ` : ""}${m}m overdue`;
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m remaining`;
  return `${h}h ${m}m remaining`;
};

export const TicketList: React.FC<TicketListProps> = ({
  tickets,
  loading,
  onSelectTicket,
  statusFilter,
  setStatusFilter,
  priorityFilter,
  setPriorityFilter,
  slaFilter,
  setSlaFilter,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredTickets = tickets.filter((t) => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description.toLowerCase().includes(q);
      const matchReporter = t.reporter.name.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchReporter) return false;
    }
    if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
    if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
    if (slaFilter !== "ALL") {
      const isBreached = t.sla.firstResponseState === "BREACHED" || t.sla.resolutionState === "BREACHED";
      const isAtRisk = (t.sla.firstResponseState === "AT_RISK" || t.sla.resolutionState === "AT_RISK") && !isBreached;
      const isOnTrack = t.sla.firstResponseState === "ON_TRACK" && t.sla.resolutionState === "ON_TRACK";
      if (slaFilter === "BREACHED" && !isBreached) return false;
      if (slaFilter === "AT_RISK" && !isAtRisk) return false;
      if (slaFilter === "ON_TRACK" && !isOnTrack) return false;
    }
    return true;
  });

  const getPriorityStyle = (priority: Priority) => {
    switch (priority) {
      case "URGENT":
        return { bg: "var(--prio-urgent-bg)", color: "var(--prio-urgent-text)", border: "rgba(239,68,68,0.4)" };
      case "HIGH":
        return { bg: "var(--prio-high-bg)", color: "var(--prio-high-text)", border: "rgba(245,158,11,0.4)" };
      case "MEDIUM":
        return { bg: "var(--prio-med-bg)", color: "var(--prio-med-text)", border: "rgba(59,130,246,0.4)" };
      case "LOW":
        return { bg: "var(--prio-low-bg)", color: "var(--prio-low-text)", border: "rgba(148,163,184,0.3)" };
    }
  };

  const getStatusStyle = (status: TicketStatus) => {
    switch (status) {
      case "OPEN":
        return { bg: "var(--status-open-bg)", color: "var(--status-open-text)" };
      case "IN_PROGRESS":
        return { bg: "var(--status-progress-bg)", color: "var(--status-progress-text)" };
      case "RESOLVED":
        return { bg: "var(--status-resolved-bg)", color: "var(--status-resolved-text)" };
      case "CLOSED":
        return { bg: "var(--status-closed-bg)", color: "var(--status-closed-text)" };
    }
  };

  const renderSLABadge = (ticket: Ticket) => {
    const { firstResponseState, resolutionState, firstResponseRemainingMinutes, resolutionRemainingMinutes } = ticket.sla;

    if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
      const wasBreached = resolutionState === "BREACHED";
      return (
        <span className={`badge ${wasBreached ? "badge-sla-breached" : "badge-sla-ontrack"}`}>
          {wasBreached ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
          {wasBreached ? "Resolved (Breached SLA)" : "Resolved (Met SLA)"}
        </span>
      );
    }

    // Pending first response vs resolution SLA
    const activeTarget = ticket.firstResponseAt ? "Resolution" : "First Response";
    const activeState = ticket.firstResponseAt ? resolutionState : firstResponseState;
    const activeMins = ticket.firstResponseAt ? resolutionRemainingMinutes : firstResponseRemainingMinutes;

    if (activeState === "BREACHED") {
      return (
        <span className="badge badge-sla-breached glow-breached">
          <XCircle size={12} /> Breached {activeTarget}: {formatMinutes(activeMins)}
        </span>
      );
    }
    if (activeState === "AT_RISK") {
      return (
        <span className="badge badge-sla-atrisk glow-at-risk">
          <AlertCircle size={12} /> At Risk {activeTarget}: {formatMinutes(activeMins)}
        </span>
      );
    }
    return (
      <span className="badge badge-sla-ontrack">
        <Clock size={12} /> {activeTarget}: {formatMinutes(activeMins)}
      </span>
    );
  };

  return (
    <div className="glass-panel" style={{ padding: "1.5rem" }}>
      
      {/* Header & Filter Controls */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "1.5rem" }}>
        
        {/* Search */}
        <div style={{ position: "relative", minWidth: 260, flex: 1 }}>
          <Search size={16} color="var(--text-dim)" style={{ position: "absolute", left: "0.85rem", top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="text"
            className="input-field"
            placeholder="Search tickets by title, description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: "2.5rem" }}
          />
        </div>

        {/* Filters */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          
          {/* Status Select */}
          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            style={{ width: "auto" }}
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Priority Select */}
          <select
            className="input-field"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            style={{ width: "auto" }}
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {/* SLA Filter */}
          <select
            className="input-field"
            value={slaFilter}
            onChange={(e) => setSlaFilter(e.target.value as any)}
            style={{ width: "auto" }}
          >
            <option value="ALL">All SLA States</option>
            <option value="ON_TRACK">On Track</option>
            <option value="AT_RISK">At Risk</option>
            <option value="BREACHED">Breached</option>
          </select>

          <button onClick={onRefresh} className="btn btn-secondary" title="Refresh Tickets">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Ticket List Cards */}
      {loading ? (
        <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
          <RefreshCw size={24} style={{ animation: "spin 1s linear infinite", marginBottom: "0.5rem" }} />
          <div>Loading ticket queue...</div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)", background: "rgba(11, 15, 25, 0.4)", borderRadius: "10px", border: "1px dashed var(--border-color)" }}>
          <Tag size={32} color="var(--text-dim)" style={{ marginBottom: "0.5rem" }} />
          <div style={{ fontWeight: 600, fontSize: "1rem" }}>No tickets found</div>
          <div style={{ fontSize: "0.85rem" }}>Try adjusting your search query or filter selection.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {filteredTickets.map((t) => {
            const prioStyle = getPriorityStyle(t.priority);
            const statusStyle = getStatusStyle(t.status);

            return (
              <div
                key={t.id}
                onClick={() => onSelectTicket(t)}
                className="glass-panel glass-panel-hover"
                style={{
                  padding: "1.1rem 1.25rem",
                  borderRadius: "10px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  borderLeft: `4px solid ${prioStyle.color}`,
                }}
              >
                {/* Left Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.4rem" }}>
                    
                    {/* Priority Tag */}
                    <span
                      className="badge"
                      style={{ background: prioStyle.bg, color: prioStyle.color, border: `1px solid ${prioStyle.border}` }}
                    >
                      {t.priority}
                    </span>

                    {/* Status Tag */}
                    <span className="badge" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                      {t.status.replace("_", " ")}
                    </span>

                    {/* SLA Badge */}
                    {renderSLABadge(t)}

                    <span style={{ fontSize: "0.75rem", color: "var(--text-dim)", marginLeft: "auto" }}>
                      {new Date(t.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.3rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {t.title}
                  </h3>

                  {/* Description snippet */}
                  <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "90%" }}>
                    {t.description}
                  </p>

                  {/* Reporter & Assignee */}
                  <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", marginTop: "0.6rem", fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <User size={13} color="var(--text-dim)" /> Reporter: <strong style={{ color: "var(--text-main)" }}>{t.reporter.name}</strong>
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      Assignee: {t.assignee ? <strong style={{ color: "#c084fc" }}>{t.assignee.name}</strong> : <em style={{ color: "var(--text-dim)" }}>Unassigned</em>}
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <MessageSquare size={13} color="var(--text-dim)" /> {t.comments.length} comments
                    </span>
                  </div>
                </div>

                {/* Arrow */}
                <div>
                  <ChevronRight size={20} color="var(--text-dim)" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
