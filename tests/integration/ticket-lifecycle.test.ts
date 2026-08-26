import { describe, it, expect, beforeAll } from "bun:test";
import prisma from "../../src/db/client.js";
import * as authService from "../../src/services/auth/auth.service.js";
import * as ticketService from "../../src/services/ticket/ticket.service.js";
import * as commentService from "../../src/services/comment/comment.service.js";

describe("Integration Test: Ticket Lifecycle Persistence", () => {
  let reporterId: string;
  let agentId: string;
  let ticketId: string;

  beforeAll(async () => {
    // Clean test data
    await prisma.comment.deleteMany({ where: { ticket: { title: { startsWith: "[TEST]" } } } });
    await prisma.ticket.deleteMany({ where: { title: { startsWith: "[TEST]" } } });

    // Create test reporter & agent
    const reporterRes = await authService.register(
      "Test Reporter",
      `test.reporter.${Date.now()}@example.com`,
      "password123",
      "REPORTER"
    );
    reporterId = reporterRes.user.id;

    const agentRes = await authService.register(
      "Test Agent",
      `test.agent.${Date.now()}@example.com`,
      "password123",
      "AGENT"
    );
    agentId = agentRes.user.id;
  });

  it("should complete full ticket lifecycle and record first response & resolution", async () => {
    // Step 1: Create a ticket
    const ticket = await ticketService.createTicket(
      "[TEST] Integration Test Ticket",
      "Testing ticket creation and comment flow",
      "HIGH",
      reporterId
    );

    expect(ticket.id).toBeDefined();
    expect(ticket.status).toBe("OPEN");
    expect(ticket.firstResponseAt).toBeNull();
    expect(ticket.resolvedAt).toBeNull();
    ticketId = ticket.id;

    // Step 2: Assign ticket to agent
    const assigned = await ticketService.assignTicket(ticketId, agentId);
    expect(assigned.assigneeId).toBe(agentId);

    // Step 3: Reporter adds a comment (should NOT count as first response)
    await commentService.addComment(ticketId, "Reporter follow up", reporterId);
    let currentTicket = await ticketService.getTicketById(ticketId);
    expect(currentTicket?.firstResponseAt).toBeNull();

    // Step 4: Agent adds a comment (SHOULD set firstResponseAt!)
    const agentComment = await commentService.addComment(ticketId, "Agent response", agentId);
    expect(agentComment.id).toBeDefined();

    currentTicket = await ticketService.getTicketById(ticketId);
    expect(currentTicket?.firstResponseAt).not.toBeNull();
    const firstResponseTime = currentTicket?.firstResponseAt;

    // Step 5: Agent adds another comment (firstResponseAt MUST NOT change!)
    await commentService.addComment(ticketId, "Agent second response", agentId);
    currentTicket = await ticketService.getTicketById(ticketId);
    expect(currentTicket?.firstResponseAt?.getTime()).toBe(firstResponseTime?.getTime());

    // Step 6: Change status to IN_PROGRESS and then RESOLVE
    await ticketService.changeTicketStatus(ticketId, "IN_PROGRESS");
    const resolved = await ticketService.resolveTicket(ticketId);

    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolvedAt).not.toBeNull();
    expect(resolved.sla.resolutionState).toBeDefined();

    // Step 7: Verify database persistence directly with Prisma
    const dbTicket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { comments: true },
    });

    expect(dbTicket?.status).toBe("RESOLVED");
    expect(dbTicket?.comments.length).toBe(3);
    expect(dbTicket?.firstResponseAt).not.toBeNull();
    expect(dbTicket?.resolvedAt).not.toBeNull();
  });
});
