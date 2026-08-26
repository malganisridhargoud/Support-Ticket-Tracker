import { describe, it, expect } from "bun:test";
import { calculateSLA } from "../../../src/services/sla/sla.service.js";

const mockHolidays = [new Date("2026-08-17T00:00:00.000Z")]; // Mon Aug 17 is holiday

describe("SLA Calculation Engine", () => {
  it("should calculate correct due times for URGENT ticket (1h response, 4h resolution)", () => {
    // Created Friday Aug 14, 2026 10:00 IST = 04:30 UTC
    const createdAt = new Date("2026-08-14T04:30:00.000Z");
    const sla = calculateSLA({
      priority: "URGENT",
      createdAt,
      firstResponseAt: null,
      resolvedAt: null,
      holidays: mockHolidays,
    }, new Date("2026-08-14T04:30:00.000Z"));

    // First response target: 1 business hour -> 11:00 IST = 05:30 UTC
    expect(sla.firstResponseDueAt.toISOString()).toBe("2026-08-14T05:30:00.000Z");
    // Resolution target: 4 business hours -> 14:00 IST = 08:30 UTC
    expect(sla.resolutionDueAt.toISOString()).toBe("2026-08-14T08:30:00.000Z");
    expect(sla.firstResponseState).toBe("ON_TRACK");
    expect(sla.resolutionState).toBe("ON_TRACK");
  });

  it("should transition to AT_RISK when >75% of budget is consumed", () => {
    // Created Friday Aug 14, 09:00 IST = 03:30 UTC.
    // URGENT ticket first response budget: 60 minutes.
    // 75% of 60 mins = 45 mins.
    // At 46 minutes consumed (09:46 IST = 04:16 UTC), remaining is 14 mins.
    const createdAt = new Date("2026-08-14T03:30:00.000Z");
    const nowAt46Min = new Date("2026-08-14T04:16:00.000Z"); // 46 mins elapsed

    const sla = calculateSLA({
      priority: "URGENT",
      createdAt,
      firstResponseAt: null,
      resolvedAt: null,
      holidays: mockHolidays,
    }, nowAt46Min);

    expect(sla.firstResponseState).toBe("AT_RISK");
  });

  it("should transition to BREACHED when deadline passes", () => {
    // Created Friday Aug 14, 09:00 IST = 03:30 UTC.
    // URGENT first response due at 10:00 IST = 04:30 UTC.
    // At 10:01 IST = 04:31 UTC -> BREACHED
    const createdAt = new Date("2026-08-14T03:30:00.000Z");
    const nowAfterDue = new Date("2026-08-14T04:31:00.000Z");

    const sla = calculateSLA({
      priority: "URGENT",
      createdAt,
      firstResponseAt: null,
      resolvedAt: null,
      holidays: mockHolidays,
    }, nowAfterDue);

    expect(sla.firstResponseState).toBe("BREACHED");
    expect(sla.firstResponseRemainingMinutes).toBe(0);
  });

  it("should FREEZE SLA clock once first response occurs", () => {
    // Created Friday Aug 14, 09:00 IST = 03:30 UTC.
    // Agent responded at 09:30 IST (30 mins in = ON_TRACK)
    const createdAt = new Date("2026-08-14T03:30:00.000Z");
    const firstResponseAt = new Date("2026-08-14T04:00:00.000Z");

    // Even if current time is 3 days later, firstResponseState must remain ON_TRACK
    const threeDaysLater = new Date("2026-08-17T12:00:00.000Z");

    const sla = calculateSLA({
      priority: "URGENT",
      createdAt,
      firstResponseAt,
      resolvedAt: null,
      holidays: mockHolidays,
    }, threeDaysLater);

    expect(sla.firstResponseState).toBe("ON_TRACK");
  });

  it("should FREEZE resolution SLA once ticket is resolved", () => {
    // Created Friday Aug 14, 09:00 IST = 03:30 UTC.
    // Resolved at 11:00 IST = 05:30 UTC (2 business hours in = ON_TRACK for 4h budget)
    const createdAt = new Date("2026-08-14T03:30:00.000Z");
    const resolvedAt = new Date("2026-08-14T05:30:00.000Z");

    const oneWeekLater = new Date("2026-08-21T12:00:00.000Z");

    const sla = calculateSLA({
      priority: "URGENT",
      createdAt,
      firstResponseAt: null,
      resolvedAt,
      holidays: mockHolidays,
    }, oneWeekLater);

    expect(sla.resolutionState).toBe("ON_TRACK");
  });
});
