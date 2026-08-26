import type { AuthContext } from "../../auth/middleware.js";
import { unauthorized, forbidden } from "../../errors/app-error.js";
import * as ticketService from "../../services/ticket/ticket.service.js";
import type { Priority, TicketStatus } from "@prisma/client";
import type { SLAState } from "../../services/sla/sla.service.js";

export const ticketResolvers = {
  Query: {
    tickets: async (
      _parent: unknown,
      args: {
        status?: TicketStatus;
        priority?: Priority;
        assigneeId?: string;
        slaState?: SLAState;
        take?: number;
        cursor?: string;
      },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      return ticketService.getTickets(args);
    },

    ticket: async (
      _parent: unknown,
      args: { id: string },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      const ticket = await ticketService.getTicketById(args.id);
      return ticket;
    },

    dashboard: async (
      _parent: unknown,
      _args: unknown,
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      return ticketService.getDashboard();
    },
  },

  Mutation: {
    createTicket: async (
      _parent: unknown,
      args: { title: string; description: string; priority: Priority },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      return ticketService.createTicket(
        args.title,
        args.description,
        args.priority,
        context.auth.user.userId
      );
    },

    assignTicket: async (
      _parent: unknown,
      args: { ticketId: string; assigneeId: string },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      if (context.auth.user.role !== "AGENT") {
        throw forbidden("Only agents can assign tickets");
      }
      return ticketService.assignTicket(args.ticketId, args.assigneeId);
    },

    changeTicketStatus: async (
      _parent: unknown,
      args: { ticketId: string; status: TicketStatus },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      if (context.auth.user.role !== "AGENT") {
        throw forbidden("Only agents can change ticket status");
      }
      return ticketService.changeTicketStatus(args.ticketId, args.status);
    },

    resolveTicket: async (
      _parent: unknown,
      args: { ticketId: string },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      if (context.auth.user.role !== "AGENT") {
        throw forbidden("Only agents can resolve tickets");
      }
      return ticketService.resolveTicket(args.ticketId);
    },
  },

  Ticket: {
    createdAt: (parent: { createdAt: Date }) => parent.createdAt.toISOString(),
    updatedAt: (parent: { updatedAt: Date }) => parent.updatedAt.toISOString(),
    firstResponseAt: (parent: { firstResponseAt: Date | null }) =>
      parent.firstResponseAt?.toISOString() ?? null,
    resolvedAt: (parent: { resolvedAt: Date | null }) =>
      parent.resolvedAt?.toISOString() ?? null,
    sla: (parent: { sla: ticketService.TicketWithSLA["sla"] }) => ({
      ...parent.sla,
      firstResponseDueAt: parent.sla.firstResponseDueAt.toISOString(),
      resolutionDueAt: parent.sla.resolutionDueAt.toISOString(),
    }),
  },
};
