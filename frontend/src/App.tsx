import React, { useState, useEffect } from "react";
import { useQuery } from "urql";
import { Ticket, TicketStatus, Priority, SLAState, TicketDashboard } from "./types";
import { useAuth } from "./context/AuthContext";
import { GET_DASHBOARD_QUERY, GET_TICKETS_QUERY } from "./graphql/queries";

import { Navbar } from "./components/Navbar";
import { DashboardStats } from "./components/DashboardStats";
import { TicketList } from "./components/TicketList";
import { TicketDetailModal } from "./components/TicketDetailModal";
import { CreateTicketModal } from "./components/CreateTicketModal";
import { HolidaysModal } from "./components/HolidaysModal";
import { LoginModal } from "./components/LoginModal";

import { ShieldCheck, Info, Sparkles, Clock, Calendar } from "lucide-react";

export const App: React.FC = () => {
  const { user } = useAuth();

  // Filters
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "ALL">("ALL");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "ALL">("ALL");
  const [slaFilter, setSlaFilter] = useState<SLAState | "ALL">("ALL");

  // Modals
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isHolidaysOpen, setIsHolidaysOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // URQL Queries with 10s polling for real-time SLA updates
  const [{ data: dashData, fetching: dashFetching }, reexecuteDash] = useQuery<{ dashboard: TicketDashboard }>({
    query: GET_DASHBOARD_QUERY,
    pause: !user,
  });

  const [{ data: ticketData, fetching: ticketsFetching }, reexecuteTickets] = useQuery<{ tickets: { nodes: Ticket[] } }>({
    query: GET_TICKETS_QUERY,
    variables: {
      status: statusFilter === "ALL" ? undefined : statusFilter,
      priority: priorityFilter === "ALL" ? undefined : priorityFilter,
      slaState: slaFilter === "ALL" ? undefined : slaFilter,
    },
    pause: !user,
  });

  // Polling every 10s for real-time countdown updates
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      reexecuteDash({ requestPolicy: "network-only" });
      reexecuteTickets({ requestPolicy: "network-only" });
    }, 10000);
    return () => clearInterval(interval);
  }, [user, reexecuteDash, reexecuteTickets]);

  const handleRefresh = () => {
    reexecuteDash({ requestPolicy: "network-only" });
    reexecuteTickets({ requestPolicy: "network-only" });
  };

  const handleSelectFilterFromCard = (status: TicketStatus | "ALL", sla: SLAState | "ALL") => {
    setStatusFilter(status);
    setSlaFilter(sla);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      
      {/* Top Navbar */}
      <Navbar
        onOpenCreateTicket={() => setIsCreateOpen(true)}
        onOpenHolidays={() => setIsHolidaysOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
      />

      {/* Main Workspace Container */}
      <main style={{ maxWidth: 1280, width: "100%", margin: "0 auto", padding: "1.5rem 1.5rem 3rem", flex: 1 }}>
        
        {!user ? (
          /* Unauthenticated Landing Card */
          <div className="glass-panel" style={{ padding: "3rem", borderRadius: "16px", textAlign: "center", maxWidth: 680, margin: "2rem auto" }}>
            <div style={{ background: "linear-gradient(135deg, rgba(59,130,246,0.2) 0%, rgba(139,92,246,0.2) 100%)", width: 64, height: 64, borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
              <ShieldCheck size={36} color="var(--primary)" />
            </div>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, marginBottom: "0.75rem" }}>
              Support Ticket & SLA Tracker
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "1.75rem" }}>
              Enterprise SLA engine featuring business-hours calculation (09:00 - 17:00 IST), weekend & holiday pausing, priority-based timers, and real-time risk alerts.
            </p>
            
            <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
              <button onClick={() => setIsLoginOpen(true)} className="btn btn-primary" style={{ padding: "0.75rem 1.5rem" }}>
                Sign In to Portal
              </button>
            </div>
          </div>
        ) : (
          /* Authenticated Dashboard View */
          <>
            {/* System Info Banner */}
            <div className="glass-panel" style={{ padding: "0.75rem 1.25rem", borderRadius: "10px", marginBottom: "1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", background: "rgba(19, 27, 46, 0.5)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.825rem", color: "var(--text-muted)" }}>
                <Clock size={16} color="var(--primary)" />
                <span>Business Hours: <strong>09:00 - 17:00 IST</strong> (Mon - Fri)</span>
                <span style={{ margin: "0 0.5rem", color: "var(--border-color)" }}>|</span>
                <Calendar size={16} color="#8b5cf6" />
                <span>Non-working: <strong>Weekends & Company Holidays</strong></span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "#34d399", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Sparkles size={13} /> SLA Engine Active
              </div>
            </div>

            {/* Metric Cards Grid */}
            <DashboardStats
              stats={dashData?.dashboard}
              loading={dashFetching}
              activeStatusFilter={statusFilter}
              activeSLAFilter={slaFilter}
              onSelectFilter={handleSelectFilterFromCard}
            />

            {/* Ticket Queue List */}
            <TicketList
              tickets={ticketData?.tickets?.nodes || []}
              loading={ticketsFetching}
              onSelectTicket={(t) => setSelectedTicket(t)}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              priorityFilter={priorityFilter}
              setPriorityFilter={setPriorityFilter}
              slaFilter={slaFilter}
              setSlaFilter={setSlaFilter}
              onRefresh={handleRefresh}
            />
          </>
        )}

      </main>

      {/* Modals */}
      <CreateTicketModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleRefresh}
      />

      <TicketDetailModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onRefresh={handleRefresh}
      />

      <HolidaysModal
        isOpen={isHolidaysOpen}
        onClose={() => setIsHolidaysOpen(false)}
        onRefreshTickets={handleRefresh}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
      />

    </div>
  );
};
