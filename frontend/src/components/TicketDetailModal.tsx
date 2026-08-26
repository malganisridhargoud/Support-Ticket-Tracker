import React, { useState } from "react";
import { useClient } from "urql";
import { Ticket, TicketStatus, User } from "../types";
import { useAuth } from "../context/AuthContext";
import { formatMinutes } from "./TicketList";
import { 
  ASSIGN_TICKET_MUTATION, 
  CHANGE_STATUS_MUTATION, 
  RESOLVE_TICKET_MUTATION, 
  ADD_COMMENT_MUTATION, 
  GET_USERS_QUERY 
} from "../graphql/queries";
import { 
  X, 
  Clock, 
  UserCheck, 
  CheckCircle2, 
  Send, 
  AlertCircle, 
  ShieldCheck, 
  ArrowRight,
  Sparkles
} from "lucide-react";

interface TicketDetailModalProps {
  ticket: Ticket | null;
  onClose: () => void;
  onRefresh: () => void;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({
  ticket,
  onClose,
  onRefresh,
}) => {
  const { user } = useAuth();
  const client = useClient();
  
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [agents, setAgents] = useState<User[]>([]);
  const [selectedAssignee, setSelectedAssignee] = useState(ticket?.assignee?.id || "");
  const [actionError, setActionError] = useState("");

  React.useEffect(() => {
    if (ticket) {
      setSelectedAssignee(ticket.assignee?.id || "");
      setActionError("");
    }
  }, [ticket]);

  React.useEffect(() => {
    if (user?.role === "AGENT") {
      client.query(GET_USERS_QUERY, { role: "AGENT" }).toPromise().then((res) => {
        if (res.data?.users) {
          setAgents(res.data.users);
        }
      });
    }
  }, [user, client]);

  if (!ticket) return null;

  const handleAssign = async (assigneeId: string) => {
    setActionError("");
    if (!assigneeId) return;
    const res = await client.mutation(ASSIGN_TICKET_MUTATION, { ticketId: ticket.id, assigneeId }).toPromise();
    if (res.error) {
      setActionError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      setSelectedAssignee(assigneeId);
      onRefresh();
    }
  };

  const handleChangeStatus = async (newStatus: TicketStatus) => {
    setActionError("");
    const res = await client.mutation(CHANGE_STATUS_MUTATION, { ticketId: ticket.id, status: newStatus }).toPromise();
    if (res.error) {
      setActionError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      onRefresh();
    }
  };

  const handleQuickResolve = async () => {
    setActionError("");
    const res = await client.mutation(RESOLVE_TICKET_MUTATION, { ticketId: ticket.id }).toPromise();
    if (res.error) {
      setActionError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      onRefresh();
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    setActionError("");
    const res = await client.mutation(ADD_COMMENT_MUTATION, { ticketId: ticket.id, content: commentText.trim() }).toPromise();
    setSubmittingComment(false);
    if (res.error) {
      setActionError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      setCommentText("");
      onRefresh();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 800 }}>
        
        {/* Header */}
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="badge" style={{ background: "rgba(59, 130, 246, 0.15)", color: "#60a5fa" }}>
              TICKET #{ticket.id.slice(0, 8)}
            </span>
            <span className="badge" style={{ background: "rgba(100, 116, 139, 0.2)", color: "#cbd5e1" }}>
              {ticket.priority} PRIORITY
            </span>
          </div>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: "0.35rem" }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "1.5rem" }}>
          
          {/* Action Error Alert */}
          {actionError && (
            <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid #ef4444", color: "#f87171", padding: "0.75rem 1rem", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertCircle size={16} />
              <span>{actionError}</span>
            </div>
          )}

          {/* Title & Description */}
          <h2 style={{ fontSize: "1.35rem", fontWeight: 800, marginBottom: "0.75rem", color: "var(--text-main)" }}>
            {ticket.title}
          </h2>
          <div style={{ background: "rgba(11, 15, 25, 0.6)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.92rem", marginBottom: "1.5rem", whiteSpace: "pre-wrap" }}>
            {ticket.description}
          </div>

          {/* SLA Tracking Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            
            {/* First Response SLA */}
            <div className="glass-panel" style={{ padding: "1rem", borderRadius: "10px", borderLeft: "4px solid var(--primary)" }}>
              <div style={{ fontSize: "0.78rem", color: "var(--text-dim)", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.3rem" }}>
                First Response SLA
              </div>
              <div style={{ fontSize: "0.95rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.25rem" }}>
                <Clock size={16} color="var(--primary)" />
                {ticket.firstResponseAt ? (
                  <span style={{ color: "#34d399" }}>
                    Responded at {new Date(ticket.firstResponseAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                ) : (
                  <span>{formatMinutes(ticket.sla.firstResponseRemainingMinutes)}</span>
                )}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Target Due: {new Date(ticket.sla.firstResponseDueAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
              </div>
            </div>

            {/* Resolution SLA */}
            <div className="glass-panel" style={{ padding: "1rem", borderRadius: "10px", borderLeft: "4px solid #8b5cf6" }}>
              <div style={{ fontSize: "0.78rem", color: "var(--text-dim)", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.3rem" }}>
                Resolution SLA
              </div>
              <div style={{ fontSize: "0.95rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.25rem" }}>
                <CheckCircle2 size={16} color="#8b5cf6" />
                {ticket.resolvedAt ? (
                  <span style={{ color: "#34d399" }}>
                    Resolved at {new Date(ticket.resolvedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                ) : (
                  <span>{formatMinutes(ticket.sla.resolutionRemainingMinutes)}</span>
                )}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Target Due: {new Date(ticket.sla.resolutionDueAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
              </div>
            </div>

          </div>

          {/* Agent Control Panel */}
          {user?.role === "AGENT" && (
            <div className="glass-panel" style={{ padding: "1.25rem", borderRadius: "10px", marginBottom: "1.5rem", border: "1px solid rgba(139, 92, 246, 0.3)", background: "rgba(139, 92, 246, 0.04)" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#c084fc", marginBottom: "0.85rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <ShieldCheck size={16} /> Agent Lifecycle Controls
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1rem" }}>
                
                {/* Assignee Selection */}
                <div style={{ flex: 1, minWidth: 200 }}>
                  <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Assign Support Agent:</label>
                  <select
                    className="input-field"
                    value={selectedAssignee}
                    onChange={(e) => handleAssign(e.target.value)}
                  >
                    <option value="">-- Unassigned --</option>
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({ag.email})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Transitions */}
                <div style={{ flex: 2, minWidth: 260 }}>
                  <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Current Status: <strong>{ticket.status}</strong></label>
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    {ticket.status === "OPEN" && (
                      <button onClick={() => handleChangeStatus("IN_PROGRESS")} className="btn btn-secondary" style={{ fontSize: "0.78rem", padding: "0.4rem 0.75rem" }}>
                        Move to In Progress <ArrowRight size={14} />
                      </button>
                    )}

                    {ticket.status === "IN_PROGRESS" && (
                      <button onClick={handleQuickResolve} className="btn btn-success" style={{ fontSize: "0.78rem", padding: "0.4rem 0.75rem" }}>
                        <CheckCircle2 size={14} /> Resolve Ticket
                      </button>
                    )}

                    {ticket.status === "RESOLVED" && (
                      <button onClick={() => handleChangeStatus("CLOSED")} className="btn btn-secondary" style={{ fontSize: "0.78rem", padding: "0.4rem 0.75rem" }}>
                        Close Ticket
                      </button>
                    )}

                    {ticket.status === "CLOSED" && (
                      <button onClick={() => handleChangeStatus("OPEN")} className="btn btn-secondary" style={{ fontSize: "0.78rem", padding: "0.4rem 0.75rem" }}>
                        Reopen Ticket
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Comments Section */}
          <div style={{ marginTop: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1rem", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              Discussion Thread ({ticket.comments.length})
            </h3>

            {/* Comment Stream */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.25rem", maxHeight: 260, overflowY: "auto", paddingRight: "0.5rem" }}>
              {ticket.comments.length === 0 ? (
                <div style={{ fontSize: "0.85rem", color: "var(--text-dim)", fontStyle: "italic" }}>
                  No comments yet. Start the conversation below!
                </div>
              ) : (
                ticket.comments.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      background: c.author.role === "AGENT" ? "rgba(139, 92, 246, 0.08)" : "rgba(11, 15, 25, 0.5)",
                      border: `1px solid ${c.author.role === "AGENT" ? "rgba(139, 92, 246, 0.25)" : "var(--border-color)"}`,
                      padding: "0.85rem 1rem",
                      borderRadius: "10px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>
                          {c.author.name}
                        </span>
                        <span 
                          className="badge" 
                          style={{
                            fontSize: "0.6rem",
                            padding: "0.1rem 0.35rem",
                            background: c.author.role === "AGENT" ? "rgba(139, 92, 246, 0.2)" : "rgba(59, 130, 246, 0.2)",
                            color: c.author.role === "AGENT" ? "#c084fc" : "#60a5fa",
                          }}
                        >
                          {c.author.role}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.72rem", color: "var(--text-dim)" }}>
                        {new Date(c.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", whiteSpace: "pre-wrap" }}>
                      {c.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Add Comment Input */}
            {user ? (
              <form onSubmit={handleAddComment} style={{ display: "flex", gap: "0.6rem" }}>
                <input
                  type="text"
                  className="input-field"
                  placeholder={user.role === "AGENT" ? "Write a response (will record First Response timestamp)..." : "Add a comment..."}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={submittingComment || !commentText.trim()}>
                  <Send size={16} /> Send
                </button>
              </form>
            ) : (
              <div style={{ fontSize: "0.825rem", color: "var(--text-dim)", textAlign: "center", padding: "0.75rem", background: "rgba(11,15,25,0.4)", borderRadius: "8px" }}>
                Sign in to post comments to this ticket.
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
