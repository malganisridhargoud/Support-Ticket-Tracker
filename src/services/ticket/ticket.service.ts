import prisma from "../../db/client.js";
import type { Priority, TicketStatus, Prisma } from "@prisma/client";
import { ticketNotFound, userNotFound, forbidden } from "../../errors/app-error.js";
import {
  validateTicketTitle,
  validateTicketDescription,
  validatePriority,
  validateStatusTransition,
} from "../../validation/ticket.validation.js";
import { calculateSLA } from "../sla/sla.service.js";
import { getHolidayDates } from "../holiday/holiday.service.js";
import type { SLAInfo, SLAState } from "../sla/sla.service.js";

// Full ticket with relations
type TicketWithRelations = Prisma.TicketGetPayload<{
  include: { reporter: true; assignee: true; comments: { include: { author: true } } };
}>;

export interface TicketWithSLA extends TicketWithRelations {
  sla: SLAInfo;
}

export interface PaginatedTickets {
  nodes: TicketWithSLA[];
  pageInfo: {
    hasNextPage: boolean;
    endCursor: string | null;
  };
}

const DEFAULT_PAGE_SIZE = 20;

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(`${createdAt.toISOString()}|${id}`).toString("base64");
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  const decoded = Buffer.from(cursor, "base64").toString("utf-8");
  const [isoDate, id] = decoded.split("|");
  return { createdAt: new Date(isoDate), id };
}

export async function getTickets(filters: {
  status?: TicketStatus;
  priority?: Priority;
  assigneeId?: string;
  slaState?: SLAState;
  take?: number;
  cursor?: string;
}): Promise<PaginatedTickets> {
  const take = Math.min(filters.take ?? DEFAULT_PAGE_SIZE, 100);

  const where: Prisma.TicketWhereInput = {};
  if (filters.status) where.status = filters.status;
  if (filters.priority) where.priority = filters.priority;
  if (filters.assigneeId) where.assigneeId = filters.assigneeId;

  let cursorClause: Prisma.TicketWhereInput | undefined;
  if (filters.cursor) {
    const { createdAt, id } = decodeCursor(filters.cursor);
    cursorClause = {
      OR: [
        { createdAt: { lt: createdAt } },
        { createdAt: createdAt, id: { lt: id } },
      ],
    };
  }

  const finalWhere: Prisma.TicketWhereInput = cursorClause
    ? { AND: [where, cursorClause] }
    : where;

  // Fetch one extra to determine hasNextPage
  const tickets = await prisma.ticket.findMany({
    where: finalWhere,
    take: take + 1,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: {
      reporter: true,
      assignee: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const hasNextPage = tickets.length > take;
  const resultTickets = hasNextPage ? tickets.slice(0, take) : tickets;

  const holidays = await getHolidayDates();
  const now = new Date();

  const ticketsWithSLA: TicketWithSLA[] = resultTickets.map((ticket) => ({
    ...ticket,
    sla: calculateSLA(
      {
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        firstResponseAt: ticket.firstResponseAt,
        resolvedAt: ticket.resolvedAt,
        holidays,
      },
      now
    ),
  }));

  // Filter by SLA state if requested (post-calculation filter)
  let filtered = ticketsWithSLA;
  if (filters.slaState) {
    filtered = ticketsWithSLA.filter(
      (t) =>
        t.sla.firstResponseState === filters.slaState ||
        t.sla.resolutionState === filters.slaState
    );
  }

  const lastTicket = filtered[filtered.length - 1];
  const endCursor = lastTicket
    ? encodeCursor(lastTicket.createdAt, lastTicket.id)
    : null;

  return {
    nodes: filtered,
    pageInfo: {
      hasNextPage,
      endCursor,
    },
  };
}

export async function getTicketById(id: string): Promise<TicketWithSLA | null> {
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      reporter: true,
      assignee: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!ticket) return null;

  const holidays = await getHolidayDates();

  return {
    ...ticket,
    sla: calculateSLA(
      {
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        firstResponseAt: ticket.firstResponseAt,
        resolvedAt: ticket.resolvedAt,
        holidays,
      },
      new Date()
    ),
  };
}

export async function createTicket(
  title: string,
  description: string,
  priority: string,
  reporterId: string
): Promise<TicketWithSLA> {
  const validTitle = validateTicketTitle(title);
  const validDesc = validateTicketDescription(description);
  const validPriority = validatePriority(priority);

  const ticket = await prisma.ticket.create({
    data: {
      title: validTitle,
      description: validDesc,
      priority: validPriority,
      reporterId,
    },
    include: {
      reporter: true,
      assignee: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const holidays = await getHolidayDates();

  return {
    ...ticket,
    sla: calculateSLA(
      {
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        firstResponseAt: ticket.firstResponseAt,
        resolvedAt: ticket.resolvedAt,
        holidays,
      },
      new Date()
    ),
  };
}

export async function assignTicket(
  ticketId: string,
  assigneeId: string
): Promise<TicketWithSLA> {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw ticketNotFound(ticketId);

  const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
  if (!assignee) throw userNotFound(assigneeId);
  if (assignee.role !== "AGENT") throw forbidden("Can only assign tickets to agents");

  const updated = await prisma.ticket.update({
    where: { id: ticketId },
    data: { assigneeId },
    include: {
      reporter: true,
      assignee: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const holidays = await getHolidayDates();

  return {
    ...updated,
    sla: calculateSLA(
      {
        priority: updated.priority,
        createdAt: updated.createdAt,
        firstResponseAt: updated.firstResponseAt,
        resolvedAt: updated.resolvedAt,
        holidays,
      },
      new Date()
    ),
  };
}

export async function changeTicketStatus(
  ticketId: string,
  newStatus: TicketStatus
): Promise<TicketWithSLA> {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw ticketNotFound(ticketId);

  validateStatusTransition(ticket.status, newStatus);

  const data: Prisma.TicketUpdateInput = { status: newStatus };

  // Clear resolvedAt if reopening from RESOLVED
  if (ticket.status === "RESOLVED" && newStatus === "IN_PROGRESS") {
    data.resolvedAt = null;
  }

  const updated = await prisma.ticket.update({
    where: { id: ticketId },
    data,
    include: {
      reporter: true,
      assignee: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const holidays = await getHolidayDates();

  return {
    ...updated,
    sla: calculateSLA(
      {
        priority: updated.priority,
        createdAt: updated.createdAt,
        firstResponseAt: updated.firstResponseAt,
        resolvedAt: updated.resolvedAt,
        holidays,
      },
      new Date()
    ),
  };
}

export async function resolveTicket(ticketId: string): Promise<TicketWithSLA> {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw ticketNotFound(ticketId);

  validateStatusTransition(ticket.status, "RESOLVED");

  const now = new Date();

  const updated = await prisma.ticket.update({
    where: { id: ticketId },
    data: {
      status: "RESOLVED",
      resolvedAt: now,
    },
    include: {
      reporter: true,
      assignee: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const holidays = await getHolidayDates();

  return {
    ...updated,
    sla: calculateSLA(
      {
        priority: updated.priority,
        createdAt: updated.createdAt,
        firstResponseAt: updated.firstResponseAt,
        resolvedAt: updated.resolvedAt,
        holidays,
      },
      new Date()
    ),
  };
}

export async function getDashboard() {
  const holidays = await getHolidayDates();
  const now = new Date();

  // Get active tickets (not CLOSED)
  const activeTickets = await prisma.ticket.findMany({
    where: {
      status: { not: "CLOSED" },
    },
    select: {
      priority: true,
      status: true,
      createdAt: true,
      firstResponseAt: true,
      resolvedAt: true,
    },
  });

  let openTickets = 0;
  let inProgressTickets = 0;
  let atRiskTickets = 0;
  let breachedTickets = 0;

  for (const ticket of activeTickets) {
    if (ticket.status === "OPEN") openTickets++;
    if (ticket.status === "IN_PROGRESS") inProgressTickets++;

    const sla = calculateSLA(
      {
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        firstResponseAt: ticket.firstResponseAt,
        resolvedAt: ticket.resolvedAt,
        holidays,
      },
      now
    );

    if (
      sla.firstResponseState === "BREACHED" ||
      sla.resolutionState === "BREACHED"
    ) {
      breachedTickets++;
    } else if (
      sla.firstResponseState === "AT_RISK" ||
      sla.resolutionState === "AT_RISK"
    ) {
      atRiskTickets++;
    }
  }

  return {
    openTickets,
    inProgressTickets,
    atRiskTickets,
    breachedTickets,
  };
}
