const SL_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Sri Lanka calendar date of an instant, as "YYYY-MM-DD".
 * `toISOString()` alone gives the UTC date, which is the previous day until 5:30 AM.
 */
export function toSLDate(date: Date | string | number = new Date()): string {
  return new Date(new Date(date).getTime() + SL_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/** Sri Lanka calendar month of an instant, as "YYYY-MM". */
export function toSLMonth(date: Date | string | number = new Date()): string {
  return toSLDate(date).slice(0, 7);
}

/** "YYYY-MM-DD" moved by a number of days. */
export function addDaysToKey(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
