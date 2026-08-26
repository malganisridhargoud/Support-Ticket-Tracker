import { config } from "../../config.js";

/**
 * Business hours calculation utilities.
 *
 * All public functions accept and return UTC Date objects.
 * Internal calculations are done in the configured business timezone.
 *
 * Business hours: Monday-Friday, BUSINESS_HOUR_START to BUSINESS_HOUR_END.
 * Weekends and configured holidays do not count.
 */

/** Represents a date string in YYYY-MM-DD format */
type DateString = string;

// ─── Timezone helpers ────────────────────────────────────────────────

/**
 * Format a UTC Date into components in the business timezone.
 */
function toBusinessTZ(utcDate: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number;
} {
  const tz = config.businessTimezone;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(utcDate);

  const get = (type: Intl.DateTimeFormatPartTypes): string => {
    const part = parts.find((p) => p.type === type);
    if (!part) throw new Error(`Missing date part: ${type}`);
    return part.value;
  };

  const year = parseInt(get("year"), 10);
  const month = parseInt(get("month"), 10);
  const day = parseInt(get("day"), 10);
  // Intl may return "24" for midnight in hour12:false — handle it
  let hour = parseInt(get("hour"), 10);
  if (hour === 24) hour = 0;
  const minute = parseInt(get("minute"), 10);
  const second = parseInt(get("second"), 10);

  // Calculate day of week in the business timezone
  const dayOfWeekStr = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "short",
  }).format(utcDate);

  const dayMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  const dayOfWeek = dayMap[dayOfWeekStr] ?? 0;

  return { year, month, day, hour, minute, second, dayOfWeek };
}

/**
 * Create a UTC Date from business timezone components.
 * We use a binary-search approach to find the UTC time that corresponds
 * to the given local time in the business timezone.
 */
function fromBusinessTZ(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number = 0
): Date {
  // Start with an estimate: create a Date as if it were UTC
  const estimate = new Date(Date.UTC(year, month - 1, day, hour, minute, second));

  // Get the offset by seeing what local time the estimate maps to
  const local = toBusinessTZ(estimate);
  const localMinutes = local.hour * 60 + local.minute;
  const targetMinutes = hour * 60 + minute;

  // Adjust by the difference
  const diffMinutes = localMinutes - targetMinutes;

  // Handle day boundary: if the local date is different, also account for that
  let dayDiff = 0;
  if (local.year !== year || local.month !== month || local.day !== day) {
    const localDate = new Date(local.year, local.month - 1, local.day);
    const targetDate = new Date(year, month - 1, day);
    dayDiff = Math.round((localDate.getTime() - targetDate.getTime()) / (24 * 60 * 60 * 1000));
  }

  const totalDiffMinutes = dayDiff * 24 * 60 + diffMinutes;
  const adjusted = new Date(estimate.getTime() - totalDiffMinutes * 60 * 1000);

  // Verify: the adjusted time should correspond to the target local time
  // Fine-tune if needed (handles DST edge cases)
  const verify = toBusinessTZ(adjusted);
  if (verify.hour !== hour || verify.minute !== minute) {
    const verifyMinutes = verify.hour * 60 + verify.minute;
    const remaining = verifyMinutes - targetMinutes;
    return new Date(adjusted.getTime() - remaining * 60 * 1000);
  }

  return adjusted;
}

/**
 * Get the YYYY-MM-DD string for a date in the business timezone.
 */
function getBusinessDateString(utcDate: Date): DateString {
  const { year, month, day } = toBusinessTZ(utcDate);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// ─── Holiday helpers ─────────────────────────────────────────────────

/**
 * Convert an array of holiday Date objects to a Set of YYYY-MM-DD strings
 * for efficient lookup.
 */
export function holidaySet(holidays: Date[]): Set<DateString> {
  const set = new Set<DateString>();
  for (const h of holidays) {
    // Holidays are stored as @db.Date, so they're already date-only in UTC
    const year = h.getUTCFullYear();
    const month = h.getUTCMonth() + 1;
    const day = h.getUTCDate();
    set.add(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  return set;
}

// ─── Core business hours logic ───────────────────────────────────────

/**
 * Check if a given date (in the business timezone) is a business day.
 * A business day is Mon-Fri and not a holiday.
 */
function isBusinessDay(
  year: number,
  month: number,
  day: number,
  dayOfWeek: number,
  holidays: Set<DateString>
): boolean {
  if (dayOfWeek === 0 || dayOfWeek === 6) return false; // Weekend
  const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  if (holidays.has(dateStr)) return false; // Holiday
  return true;
}

/**
 * Advance to the next calendar day's date components.
 */
function nextDay(year: number, month: number, day: number): { year: number; month: number; day: number; dayOfWeek: number } {
  // Use a UTC date to advance properly, including month/year boundaries
  const d = new Date(Date.UTC(year, month - 1, day + 1));
  const newYear = d.getUTCFullYear();
  const newMonth = d.getUTCMonth() + 1;
  const newDay = d.getUTCDate();
  const newDow = d.getUTCDay();
  return { year: newYear, month: newMonth, day: newDay, dayOfWeek: newDow };
}

/**
 * Snap a UTC time to the start of the current or next business period.
 *
 * If the time is during business hours on a business day, returns the same time.
 * If before business hours on a business day, snaps to BUSINESS_HOUR_START.
 * If after business hours, on a weekend, or on a holiday, snaps to BUSINESS_HOUR_START
 * of the next business day.
 */
export function snapToBusinessStart(utcDate: Date, holidays: Set<DateString>): Date {
  const btz = toBusinessTZ(utcDate);
  const startHour = config.businessHourStart;
  const endHour = config.businessHourEnd;

  // Check if today is a business day
  if (isBusinessDay(btz.year, btz.month, btz.day, btz.dayOfWeek, holidays)) {
    const currentMinutes = btz.hour * 60 + btz.minute;
    const startMinutes = startHour * 60;
    const endMinutes = endHour * 60;

    if (currentMinutes < startMinutes) {
      // Before business hours — snap to start of today
      return fromBusinessTZ(btz.year, btz.month, btz.day, startHour, 0);
    }

    if (currentMinutes < endMinutes) {
      // During business hours — return as-is
      return utcDate;
    }

    // After business hours — advance to next business day
  }

  // Not a business day or after hours — find next business day
  let { year, month, day, dayOfWeek } = nextDay(btz.year, btz.month, btz.day);
  while (!isBusinessDay(year, month, day, dayOfWeek, holidays)) {
    const n = nextDay(year, month, day);
    year = n.year;
    month = n.month;
    day = n.day;
    dayOfWeek = n.dayOfWeek;
  }

  return fromBusinessTZ(year, month, day, startHour, 0);
}

/**
 * Add a given number of business-hours minutes to a UTC start time.
 *
 * The start time is first snapped to the business period. Then we consume
 * business minutes day by day.
 *
 * @param startUtc The starting UTC time
 * @param minutes The number of business minutes to add
 * @param holidays Set of holiday date strings
 * @returns The resulting UTC time
 */
export function addBusinessMinutes(
  startUtc: Date,
  minutes: number,
  holidays: Set<DateString>
): Date {
  if (minutes <= 0) return startUtc;

  const startHour = config.businessHourStart;
  const endHour = config.businessHourEnd;
  const businessMinutesPerDay = (endHour - startHour) * 60;

  // Snap to business start
  const snapped = snapToBusinessStart(startUtc, holidays);
  const btz = toBusinessTZ(snapped);

  // Calculate remaining business minutes in the current day
  const currentMinutes = btz.hour * 60 + btz.minute;
  const endMinutes = endHour * 60;
  const remainingToday = endMinutes - currentMinutes;

  let remaining = minutes;

  if (remaining <= remainingToday) {
    // Fits within the current business day
    return new Date(snapped.getTime() + remaining * 60 * 1000);
  }

  // Consume rest of today
  remaining -= remainingToday;

  // Advance to next business days
  let { year, month, day, dayOfWeek } = nextDay(btz.year, btz.month, btz.day);

  while (remaining > 0) {
    // Find next business day
    while (!isBusinessDay(year, month, day, dayOfWeek, holidays)) {
      const n = nextDay(year, month, day);
      year = n.year;
      month = n.month;
      day = n.day;
      dayOfWeek = n.dayOfWeek;
    }

    if (remaining <= businessMinutesPerDay) {
      // Fits within this business day
      return fromBusinessTZ(year, month, day, startHour, 0 + remaining);
    }

    remaining -= businessMinutesPerDay;

    const n = nextDay(year, month, day);
    year = n.year;
    month = n.month;
    day = n.day;
    dayOfWeek = n.dayOfWeek;
  }

  // Should not reach here, but return the snap point
  return snapped;
}

/**
 * Calculate the number of business minutes between two UTC times.
 *
 * If `from` is after `to`, returns a negative number.
 *
 * @param fromUtc Start UTC time
 * @param toUtc End UTC time
 * @param holidays Set of holiday date strings
 * @returns Number of business minutes between the two times
 */
export function getBusinessMinutesBetween(
  fromUtc: Date,
  toUtc: Date,
  holidays: Set<DateString>
): number {
  if (fromUtc.getTime() >= toUtc.getTime()) {
    // If from is after to, return negative of the reverse
    if (fromUtc.getTime() === toUtc.getTime()) return 0;
    return -getBusinessMinutesBetween(toUtc, fromUtc, holidays);
  }

  const startHour = config.businessHourStart;
  const endHour = config.businessHourEnd;
  const startMinOfDay = startHour * 60;
  const endMinOfDay = endHour * 60;

  let totalMinutes = 0;

  // Walk day-by-day from fromUtc to toUtc
  let current = new Date(fromUtc.getTime());

  while (current.getTime() < toUtc.getTime()) {
    const btz = toBusinessTZ(current);

    if (!isBusinessDay(btz.year, btz.month, btz.day, btz.dayOfWeek, holidays)) {
      // Skip to next day
      const n = nextDay(btz.year, btz.month, btz.day);
      current = fromBusinessTZ(n.year, n.month, n.day, startHour, 0);
      continue;
    }

    const currentMin = btz.hour * 60 + btz.minute;

    if (currentMin >= endMinOfDay) {
      // After business hours, skip to next day
      const n = nextDay(btz.year, btz.month, btz.day);
      current = fromBusinessTZ(n.year, n.month, n.day, startHour, 0);
      continue;
    }

    // Clamp to business hours start
    const effectiveStart = Math.max(currentMin, startMinOfDay);

    // Get the end of business minutes for this day or the toUtc time, whichever is earlier
    const endBtz = toBusinessTZ(toUtc);
    const sameDay =
      btz.year === endBtz.year &&
      btz.month === endBtz.month &&
      btz.day === endBtz.day;

    let effectiveEnd: number;
    if (sameDay) {
      effectiveEnd = Math.min(endBtz.hour * 60 + endBtz.minute, endMinOfDay);
    } else {
      effectiveEnd = endMinOfDay;
    }

    if (effectiveEnd > effectiveStart) {
      totalMinutes += effectiveEnd - effectiveStart;
    }

    if (sameDay) {
      break;
    }

    // Advance to next day
    const n = nextDay(btz.year, btz.month, btz.day);
    current = fromBusinessTZ(n.year, n.month, n.day, startHour, 0);
  }

  return totalMinutes;
}

/**
 * Calculate the remaining business minutes from now until a due time.
 *
 * @param dueUtc The SLA due time (UTC)
 * @param nowUtc The current time (UTC)
 * @param holidays Set of holiday date strings
 * @returns Remaining business minutes (negative if breached)
 */
export function getRemainingBusinessMinutes(
  dueUtc: Date,
  nowUtc: Date,
  holidays: Set<DateString>
): number {
  return getBusinessMinutesBetween(nowUtc, dueUtc, holidays);
}
