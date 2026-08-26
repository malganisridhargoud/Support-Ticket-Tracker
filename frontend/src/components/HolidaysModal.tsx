import React, { useState, useEffect } from "react";
import { useClient } from "urql";
import { Holiday } from "../types";
import { GET_HOLIDAYS_QUERY, ADD_HOLIDAY_MUTATION, REMOVE_HOLIDAY_MUTATION } from "../graphql/queries";
import { X, Calendar, Plus, Trash2, AlertCircle } from "lucide-react";

interface HolidaysModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshTickets: () => void;
}

export const HolidaysModal: React.FC<HolidaysModalProps> = ({
  isOpen,
  onClose,
  onRefreshTickets,
}) => {
  const client = useClient();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const fetchHolidays = async () => {
    setLoading(true);
    const res = await client.query(GET_HOLIDAYS_QUERY, {}, { requestPolicy: "network-only" }).toPromise();
    setLoading(false);
    if (res.data?.holidays) {
      setHolidays(res.data.holidays);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHolidays();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!date || !name.trim()) return;

    const res = await client.mutation(ADD_HOLIDAY_MUTATION, { date, name: name.trim() }).toPromise();
    if (res.error) {
      setError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      setDate("");
      setName("");
      fetchHolidays();
      onRefreshTickets();
    }
  };

  const handleRemoveHoliday = async (id: string) => {
    setError("");
    const res = await client.mutation(REMOVE_HOLIDAY_MUTATION, { id }).toPromise();
    if (res.error) {
      setError(res.error.message.replace(/\[GraphQL\]\s*/, ""));
    } else {
      fetchHolidays();
      onRefreshTickets();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
        
        {/* Header */}
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar size={20} color="#8b5cf6" /> Business Holiday Schedule
          </h2>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: "0.35rem" }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "1.5rem" }}>
          
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
            Holidays are automatically excluded from SLA minute calculations (09:00 - 17:00 IST).
          </p>

          {error && (
            <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid #ef4444", color: "#f87171", padding: "0.75rem 1rem", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Add Holiday Form */}
          <form onSubmit={handleAddHoliday} style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr auto", gap: "0.5rem", marginBottom: "1.5rem", background: "rgba(11, 15, 25, 0.5)", padding: "0.85rem", borderRadius: "10px", border: "1px solid var(--border-color)" }}>
            <input
              type="date"
              className="input-field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <input
              type="text"
              className="input-field"
              placeholder="Holiday Name (e.g. Independence Day)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" style={{ padding: "0.65rem 1rem" }}>
              <Plus size={16} /> Add
            </button>
          </form>

          {/* Holidays List */}
          <div style={{ maxHeight: 300, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>Loading holidays...</div>
            ) : holidays.length === 0 ? (
              <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-dim)" }}>No official holidays configured.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {holidays.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.75rem 1rem",
                      background: "rgba(19, 27, 46, 0.6)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "8px",
                    }}
                  >
                    <div>
                      <span className="mono-font" style={{ fontWeight: 700, fontSize: "0.85rem", color: "#c084fc", marginRight: "0.75rem" }}>
                        {h.date}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-main)" }}>
                        {h.name}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveHoliday(h.id)}
                      className="btn btn-danger"
                      style={{ padding: "0.35rem 0.6rem" }}
                      title="Remove Holiday"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
