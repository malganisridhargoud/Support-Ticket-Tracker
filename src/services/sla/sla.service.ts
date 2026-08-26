import {
  addBusinessMinutes,
  getRemainingBusinessMinutes,
  holidaySet,
} from "./business-hours.js";
import { SLA_POLICIES, SLA_AT_RISK_THRESHOLD } from "./sla-policies.js";
import type { PriorityLevel } from "./sla-policies.js";

export type SLAState = "ON_TRACK" | "AT_RISK" | "BREACHED";

export interface SLAInfo {
  firstResponseDueAt: Date;
  resolutionDueAt: Date;
  firstResponseState: SLAState;
  resolutionState: SLAState;
  firstResponseRemainingMinutes: number;
  resolutionRemainingMinutes: number;
}

interface SLAInput {
  priority: PriorityLevel;
  createdAt: Date;
  firstResponseAt: Date | null;
  resolvedAt: Date | null;
  holidays: Date[];
}

/**
 * Determine the SLA state based on consumed vs total budget.
 *
 * - ON_TRACK: 0% to 75% (inclusive) of budget consumed
 * - AT_RISK: >75% of budget consumed but not yet breached
 * - BREACHED: deadline has passed (remaining <= 0)
 */
function determineSLAState(
  remainingMinutes: number,
  totalMinutes: number
): SLAState {
  if (remainingMinutes <= 0) return "BREACHED";
  const consumed = totalMinutes - remainingMinutes;
  const percentage = consumed / totalMinutes;
  if (percentage > SLA_AT_RISK_THRESHOLD) return "AT_RISK";
  return "ON_TRACK";
}

/**
 * Calculate the complete SLA information for a ticket.
 *
 * @param input Ticket data needed for SLA calculation
 * @param now The current time (UTC) - parameterized for testability
 * @returns Computed SLA info
 */
export function calculateSLA(input: SLAInput, now: Date = new Date()): SLAInfo {
  const policy = SLA_POLICIES[input.priority];
  const holidays = holidaySet(input.holidays);

  const firstResponseTotalMinutes = policy.firstResponseHours * 60;
  const resolutionTotalMinutes = policy.resolutionHours * 60;

  // Calculate due times
  const firstResponseDueAt = addBusinessMinutes(
    input.createdAt,
    firstResponseTotalMinutes,
    holidays
  );
  const resolutionDueAt = addBusinessMinutes(
    input.createdAt,
    resolutionTotalMinutes,
    holidays
  );

  // First response SLA state
  let firstResponseRemainingMinutes: number;
  let firstResponseState: SLAState;

  if (input.firstResponseAt) {
    // SLA clock is frozen — calculate at the time of first response
    firstResponseRemainingMinutes = getRemainingBusinessMinutes(
      firstResponseDueAt,
      input.firstResponseAt,
      holidays
    );
    firstResponseState = determineSLAState(
      firstResponseRemainingMinutes,
      firstResponseTotalMinutes
    );
  } else {
    // SLA clock is still running
    firstResponseRemainingMinutes = getRemainingBusinessMinutes(
      firstResponseDueAt,
      now,
      holidays
    );
    firstResponseState = determineSLAState(
      firstResponseRemainingMinutes,
      firstResponseTotalMinutes
    );
  }

  // Resolution SLA state
  let resolutionRemainingMinutes: number;
  let resolutionState: SLAState;

  if (input.resolvedAt) {
    // SLA clock is frozen — calculate at the time of resolution
    resolutionRemainingMinutes = getRemainingBusinessMinutes(
      resolutionDueAt,
      input.resolvedAt,
      holidays
    );
    resolutionState = determineSLAState(
      resolutionRemainingMinutes,
      resolutionTotalMinutes
    );
  } else {
    // SLA clock is still running
    resolutionRemainingMinutes = getRemainingBusinessMinutes(
      resolutionDueAt,
      now,
      holidays
    );
    resolutionState = determineSLAState(
      resolutionRemainingMinutes,
      resolutionTotalMinutes
    );
  }

  return {
    firstResponseDueAt,
    resolutionDueAt,
    firstResponseState,
    resolutionState,
    firstResponseRemainingMinutes: Math.max(0, Math.round(firstResponseRemainingMinutes)),
    resolutionRemainingMinutes: Math.max(0, Math.round(resolutionRemainingMinutes)),
  };
}
