export interface SLAPolicy {
  firstResponseHours: number;
  resolutionHours: number;
}

export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

/**
 * Default SLA policies per priority level.
 * Times are in business hours.
 */
export const SLA_POLICIES: Record<PriorityLevel, SLAPolicy> = {
  URGENT: { firstResponseHours: 1, resolutionHours: 4 },
  HIGH: { firstResponseHours: 4, resolutionHours: 24 },
  MEDIUM: { firstResponseHours: 8, resolutionHours: 48 },
  LOW: { firstResponseHours: 24, resolutionHours: 72 },
};

/**
 * SLA state thresholds.
 * ON_TRACK: 0% to 75% (inclusive) of SLA budget consumed
 * AT_RISK:  >75% of SLA budget consumed
 * BREACHED: SLA deadline has passed
 */
export const SLA_AT_RISK_THRESHOLD = 0.75;
