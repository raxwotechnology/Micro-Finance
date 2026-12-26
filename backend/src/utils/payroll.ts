import { slMonthRange } from "@/utils/dates";

/**
 * Payroll records that belong to a month. A salary for March is often paid in
 * April, so the payroll month decides; old records without one use the pay date.
 */
export function payrollMonthFilter(
  month: string
): Record<string, unknown> | null {
  const range = slMonthRange(month);
  if (!range) return null;
  return {
    $or: [
      { payrollMonth: month },
      {
        payrollMonth: { $in: [null, ""] },
        date: { $gte: range.start, $lt: range.end },
      },
    ],
  };
}
