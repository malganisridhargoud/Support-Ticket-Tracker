import { validationError } from "../errors/app-error.js";
import type { Priority, TicketStatus } from "@prisma/client";

const VALID_PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const VALID_STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export function validateTicketTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) throw validationError("Ticket title cannot be empty");
  if (trimmed.length > 500) throw validationError("Ticket title must be 500 characters or fewer");
  return trimmed;
}

export function validateTicketDescription(description: string): string {
  const trimmed = description.trim();
  if (!trimmed) throw validationError("Ticket description cannot be empty");
  return trimmed;
}

export function validatePriority(priority: string): Priority {
  if (!VALID_PRIORITIES.includes(priority as Priority)) {
    throw validationError(
      `Invalid priority '${priority}'. Must be one of: ${VALID_PRIORITIES.join(", ")}`
    );
  }
  return priority as Priority;
}

export function validateStatus(status: string): TicketStatus {
  if (!VALID_STATUSES.includes(status as TicketStatus)) {
    throw validationError(
      `Invalid status '${status}'. Must be one of: ${VALID_STATUSES.join(", ")}`
    );
  }
  return status as TicketStatus;
}

export function validateCommentContent(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) throw validationError("Comment content cannot be empty");
  return trimmed;
}

/**
 * Allowed ticket status transitions.
 *
 * OPEN → IN_PROGRESS (agent starts working)
 * OPEN → CLOSED (cancel without working)
 * IN_PROGRESS → RESOLVED (agent resolves)
 * IN_PROGRESS → OPEN (return to queue)
 * RESOLVED → CLOSED (confirmed resolution)
 * RESOLVED → IN_PROGRESS (reopen if resolution rejected)
 * CLOSED → OPEN (explicit reopen)
 *
 * Blocked:
 * CLOSED → IN_PROGRESS (must reopen to OPEN first)
 * CLOSED → RESOLVED
 * OPEN → RESOLVED (must go through IN_PROGRESS)
 * RESOLVED → OPEN
 */
const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["RESOLVED", "OPEN"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: ["OPEN"],
};

export function validateStatusTransition(
  currentStatus: TicketStatus,
  newStatus: TicketStatus
): void {
  if (currentStatus === newStatus) return; // No-op transition is fine

  const allowed = ALLOWED_TRANSITIONS[currentStatus];
  if (!allowed || !allowed.includes(newStatus)) {
    const { invalidStatusTransition } = require("../errors/app-error.js");
    throw invalidStatusTransition(currentStatus, newStatus);
  }
}
