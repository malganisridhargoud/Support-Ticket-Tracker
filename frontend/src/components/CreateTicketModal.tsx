import React, { useState } from "react";
import { useClient } from "urql";
import { Priority } from "../types";
import { CREATE_TICKET_MUTATION } from "../graphql/queries";
import { X, PlusCircle, AlertCircle, Clock } from "lucide-react";

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateTicketModal: React.FC<CreateTicketModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const client = useClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const getSLAPreview = (p: Priority) => {
    switch (p) {
      case "URGENT":
        return { response: "1 Business Hour", resolution: "4 Business Hours", badge: "#f87171" };
      case "HIGH":
        return { response: "2 Business Hours", resolution: "8 Business Hours", badge: "#fbbf24" };
      case "MEDIUM":
        return { response: "4 Business Hours", resolution: "24 Business Hours", badge: "#60a5fa" };
      case "LOW":
        return { response: "8 Business Hours", resolution: "48 Business Hours", badge: "#cbd5e1" };
    }
  };

  const slaInfo = getSLAPreview(priority);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Ticket title is required");
      return;
    }
    if (!description.trim()) {
      setError("Ticket description is required");
      return;
    }

    setLoading(true);
    const res = await client.mutation(CREATE_TICKET_MUTATION, {
      title: title.trim(),
      description: description.trim(),
      priority,
    }).toPromise();
    setLoading(false);

    if (res.error) {
      setError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      onSuccess();
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <PlusCircle size={20} color="var(--primary)" /> Submit Support Ticket
          </h2>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: "0.35rem" }}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} style={{ padding: "1.5rem" }}>
          
          {error && (
            <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid #ef4444", color: "#f87171", padding: "0.75rem 1rem", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Title */}
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem", color: "var(--text-main)" }}>
              Ticket Title *
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Payment Gateway returning 500 error on checkout"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Priority Selection */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem", color: "var(--text-main)" }}>
              Priority Level *
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem" }}>
              {(["LOW", "MEDIUM", "HIGH", "URGENT"] as Priority[]).map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPriority(p)}
                  className="btn"
                  style={{
                    padding: "0.5rem",
                    fontSize: "0.78rem",
                    background: priority === p ? "var(--bg-card-hover)" : "rgba(11, 15, 25, 0.5)",
                    border: `1.5px solid ${priority === p ? getSLAPreview(p).badge : "var(--border-color)"}`,
                    color: priority === p ? getSLAPreview(p).badge : "var(--text-muted)",
                    borderRadius: "8px",
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* SLA Preview Banner */}
          <div className="glass-panel" style={{ padding: "0.85rem 1rem", borderRadius: "8px", marginBottom: "1.25rem", borderLeft: `4px solid ${slaInfo.badge}`, background: "rgba(11, 15, 25, 0.5)" }}>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: slaInfo.badge, display: "flex", alignItems: "center", gap: "0.35rem", marginBottom: "0.2rem" }}>
              <Clock size={14} /> Expected SLA Budget ({priority} Priority)
            </div>
            <div style={{ fontSize: "0.825rem", color: "var(--text-muted)", display: "flex", gap: "1.5rem" }}>
              <span>First Response: <strong>{slaInfo.response}</strong></span>
              <span>Resolution Target: <strong>{slaInfo.resolution}</strong></span>
            </div>
          </div>

          {/* Description */}
          <div style={{ marginBottom: "1.5rem" }}>
            <label style={{ fontSize: "0.825rem", fontWeight: 700, display: "block", marginBottom: "0.35rem", color: "var(--text-main)" }}>
              Detailed Description *
            </label>
            <textarea
              className="input-field"
              rows={4}
              placeholder="Describe the problem, steps to reproduce, impact on users..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Footer Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Creating..." : "Submit Ticket"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
