/**
 * All business dates are Sri Lanka calendar dates (Asia/Colombo, UTC+05:30, no DST).
 * The server may run in any timezone (Vercel runs in UTC), so never rely on
 * setHours()/getDate() for business dates. Use these helpers instead.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const SL_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Sri Lanka calendar date of an instant, as "YYYY-MM-DD". */
export function slDateKey(date: Date | string = new Date()): string {
  return new Date(new Date(date).getTime() + SL_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/** Sri Lanka calendar date of an instant, stored as midnight UTC of that date. */
export function slDay(date: Date | string = new Date()): Date {
  return new Date(`${slDateKey(date)}T00:00:00.000Z`);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Instants covering one Sri Lanka day: start inclusive, end exclusive. */
export function slDayRange(date: Date | string = new Date()): {
  start: Date;
  end: Date;
} {
  const start = new Date(slDay(date).getTime() - SL_OFFSET_MS);
  return { start, end: addDays(start, 1) };
}

/** Instants covering one Sri Lanka month ("YYYY-MM"): start inclusive, end exclusive. */
export function slMonthRange(month: string): { start: Date; end: Date } | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])/.exec(month);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  return {
    start: new Date(Date.UTC(year, monthIndex, 1) - SL_OFFSET_MS),
    end: new Date(Date.UTC(year, monthIndex + 1, 1) - SL_OFFSET_MS),
  };
}
