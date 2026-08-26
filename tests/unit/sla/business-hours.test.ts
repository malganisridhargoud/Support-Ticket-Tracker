import { describe, it, expect } from "bun:test";
import {
  addBusinessMinutes,
  getBusinessMinutesBetween,
  getRemainingBusinessMinutes,
  holidaySet,
  snapToBusinessStart,
} from "../../../src/services/sla/business-hours.js";

// Mock holidays: Aug 15, 2026 (Saturday - wait, let's pick a weekday), e.g. Mon Aug 17, 2026
// Aug 17, 2026 is Monday.
const mockHolidays = [new Date("2026-08-17T00:00:00.000Z")];
const holidays = holidaySet(mockHolidays);

describe("Business Hours Engine", () => {
  describe("snapToBusinessStart", () => {
    it("should return same time if during business hours on a weekday", () => {
      // Friday Aug 14, 2026, 14:30 UTC -> 20:00 IST (wait! IST is UTC+5:30)
      // In IST (Asia/Kolkata):
      // 09:00 IST = 03:30 UTC
      // 18:00 IST = 12:30 UTC
      // Friday Aug 14 05:00 UTC = 10:30 IST (during business hours)
      const input = new Date("2026-08-14T05:00:00.000Z");
      const snapped = snapToBusinessStart(input, holidays);
      expect(snapped.toISOString()).toBe(input.toISOString());
    });

    it("should snap to 09:00 IST if created before business hours (07:00 IST = 01:30 UTC)", () => {
      // Friday Aug 14, 07:00 IST = 01:30 UTC
      const input = new Date("2026-08-14T01:30:00.000Z");
      const snapped = snapToBusinessStart(input, holidays);
      // Expected: Friday Aug 14, 09:00 IST = 03:30 UTC
      expect(snapped.toISOString()).toBe(new Date("2026-08-14T03:30:00.000Z").toISOString());
    });

    it("should snap to next business day 09:00 IST if created after business hours (20:00 IST = 14:30 UTC)", () => {
      // Friday Aug 14, 20:00 IST = 14:30 UTC
      const input = new Date("2026-08-14T14:30:00.000Z");
      const snapped = snapToBusinessStart(input, holidays);
      // Next business day: Aug 15 (Sat), Aug 16 (Sun), Aug 17 (Mon - Holiday!) -> Tuesday Aug 18 09:00 IST = 03:30 UTC
      expect(snapped.toISOString()).toBe(new Date("2026-08-18T03:30:00.000Z").toISOString());
    });

    it("should handle weekend creation (Saturday 12:00 IST)", () => {
      // Saturday Aug 15, 06:30 UTC = 12:00 IST
      const input = new Date("2026-08-15T06:30:00.000Z");
      const snapped = snapToBusinessStart(input, holidays);
      // Mon Aug 17 is holiday -> Tuesday Aug 18 09:00 IST = 03:30 UTC
      expect(snapped.toISOString()).toBe(new Date("2026-08-18T03:30:00.000Z").toISOString());
    });
  });

  describe("addBusinessMinutes", () => {
    it("should add minutes within the same business day", () => {
      // Friday Aug 14, 10:00 IST = 04:30 UTC
      const start = new Date("2026-08-14T04:30:00.000Z");
      // Add 2 hours (120 min) -> 12:00 IST = 06:30 UTC
      const result = addBusinessMinutes(start, 120, holidays);
      expect(result.toISOString()).toBe(new Date("2026-08-14T06:30:00.000Z").toISOString());
    });

    it("should cross overnight to next business day", () => {
      // Friday Aug 14, 17:00 IST = 11:30 UTC
      const start = new Date("2026-08-14T11:30:00.000Z");
      // Add 4 business hours (240 min):
      // Friday 17:00 -> 18:00 (1 business hour)
      // Sat/Sun: weekend (0)
      // Mon Aug 17: holiday (0)
      // Tue Aug 18: 09:00 -> 12:00 (3 business hours)
      // Expected: Tue Aug 18 12:00 IST = 06:30 UTC
      const result = addBusinessMinutes(start, 240, holidays);
      expect(result.toISOString()).toBe(new Date("2026-08-18T06:30:00.000Z").toISOString());
    });

    it("should handle Friday evening 17:59 IST correctly", () => {
      // Friday Aug 14, 17:59 IST = 12:29 UTC
      const start = new Date("2026-08-14T12:29:00.000Z");
      // Add 60 business minutes: 1 min on Friday, 59 min on Tuesday (Mon is holiday)
      // Tue Aug 18 09:59 IST = 04:29 UTC
      const result = addBusinessMinutes(start, 60, holidays);
      expect(result.toISOString()).toBe(new Date("2026-08-18T04:29:00.000Z").toISOString());
    });
  });

  describe("getBusinessMinutesBetween", () => {
    it("should calculate business minutes within same day", () => {
      const from = new Date("2026-08-14T04:30:00.000Z"); // 10:00 IST
      const to = new Date("2026-08-14T08:30:00.000Z");   // 14:00 IST
      const mins = getBusinessMinutesBetween(from, to, holidays);
      expect(mins).toBe(240); // 4 hours = 240 mins
    });

    it("should exclude non-business hours, weekends, and holidays", () => {
      const from = new Date("2026-08-14T11:30:00.000Z"); // Friday 17:00 IST
      const to = new Date("2026-08-18T06:30:00.000Z");   // Tuesday 12:00 IST (Mon is holiday)
      const mins = getBusinessMinutesBetween(from, to, holidays);
      // Friday 17:00-18:00 = 60 mins
      // Sat/Sun/Mon = 0
      // Tuesday 09:00-12:00 = 180 mins
      // Total = 240 mins
      expect(mins).toBe(240);
    });
  });
});
