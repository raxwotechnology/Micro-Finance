import { Holiday } from "@/models/Holiday";
import { HolidayConfig } from "@/models/HolidayConfig";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";

export interface HolidayContext {
  holidaySet: Set<string>;
  weeklyOffSet: Set<number>;
  autoShiftSchedulesOnDisburse: boolean;
  excludeHolidaysFromArrears: boolean;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function getHolidayContext(): Promise<HolidayContext> {
  const [holidays, config] = await Promise.all([
    Holiday.find({}, "date").lean(),
    HolidayConfig.findOne().lean(),
  ]);

  const holidaySet = new Set<string>(
    holidays.map((h: { date: string }) => h.date)
  );
  const weeklyOffSet = new Set<number>(
    Array.isArray(config?.weeklyOffDays) ? config.weeklyOffDays : []
  );

  return {
    holidaySet,
    weeklyOffSet,
    autoShiftSchedulesOnDisburse:
      config?.autoShiftSchedulesOnDisburse !== undefined
        ? Boolean(config.autoShiftSchedulesOnDisburse)
        : true,
    excludeHolidaysFromArrears:
      config?.excludeHolidaysFromArrears !== undefined
        ? Boolean(config.excludeHolidaysFromArrears)
        : true,
  };
}

export function isHolidayDate(date: Date, ctx: HolidayContext): boolean {
  const key = formatDateKey(date);
  if (ctx.holidaySet.has(key)) return true;
  if (ctx.weeklyOffSet.has(date.getDay())) return true;
  return false;
}

/**
 * Returns the same date if it is a working day, or advances forward
 * until a non-holiday working day is found (capped at 60 days for safety).
 */
export function nextWorkingDay(date: Date, ctx: HolidayContext): Date {
  const cursor = new Date(date);
  cursor.setHours(0, 0, 0, 0);
  for (let i = 0; i < 60; i++) {
    if (!isHolidayDate(cursor, ctx)) {
      return cursor;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return cursor;
}

/**
 * Counts working days strictly after `startDate` up to and including `endDate`.
 * If `excludeHolidaysFromArrears` is false, falls back to calendar day difference.
 */
export function countWorkingDaysBetween(
  startDate: Date,
  endDate: Date,
  ctx: HolidayContext
): number {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  if (end <= start) return 0;

  if (!ctx.excludeHolidaysFromArrears) {
    return Math.floor(
      (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    );
  }

  let count = 0;
  const cursor = new Date(start);
  cursor.setDate(cursor.getDate() + 1);

  while (cursor <= end) {
    if (!isHolidayDate(cursor, ctx)) {
      count++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return count;
}

/**
 * Shifts all unpaid RepaymentSchedule installments (`pending`, `partial`, `missed`)
 * of active/overdue loans on or after `holidayDateStr` forward by 1 working day,
 * preserving sequential installment ordering and skipping holidays/weekly offs.
 */
export async function shiftActiveSchedulesForHoliday(
  holidayDateStr: string
): Promise<{ shiftedLoansCount: number; shiftedInstallmentsCount: number }> {
  const ctx = await getHolidayContext();
  // Ensure the target holiday date is treated as a holiday even if called before/during save
  ctx.holidaySet.add(holidayDateStr);

  const activeLoans = await Loan.find(
    { status: { $in: ["active", "overdue"] } },
    "_id"
  ).lean();

  if (activeLoans.length === 0) {
    return { shiftedLoansCount: 0, shiftedInstallmentsCount: 0 };
  }

  const loanIds = activeLoans.map((l) => l._id);

  const schedules = await RepaymentSchedule.find({
    loanId: { $in: loanIds },
    status: { $in: ["pending", "partial", "missed"] },
  }).sort({ loanId: 1, installmentNumber: 1 });

  // Group schedules by loanId
  const byLoan = new Map<string, typeof schedules>();
  for (const s of schedules) {
    const key = s.loanId.toString();
    const list = byLoan.get(key) || [];
    list.push(s);
    byLoan.set(key, list);
  }

  let shiftedLoansCount = 0;
  let shiftedInstallmentsCount = 0;

  for (const [, loanSchedules] of byLoan.entries()) {
    let loanTouched = false;
    let prevShiftedDate: Date | null = null;

    for (const schedule of loanSchedules) {
      const currentKey = formatDateKey(new Date(schedule.dueDate));
      if (currentKey < holidayDateStr && !prevShiftedDate) {
        continue;
      }

      const candidate = new Date(schedule.dueDate);
      candidate.setHours(0, 0, 0, 0);

      // Shift forward if it's on/after the holiday, or if a previous installment shifted into/past it
      if (currentKey >= holidayDateStr) {
        candidate.setDate(candidate.getDate() + 1);
      }

      if (prevShiftedDate && candidate <= prevShiftedDate) {
        candidate.setTime(prevShiftedDate.getTime());
        candidate.setDate(candidate.getDate() + 1);
      }

      const finalDate = nextWorkingDay(candidate, ctx);
      const finalKey = formatDateKey(finalDate);

      if (finalKey !== currentKey) {
        schedule.dueDate = finalDate;
        await schedule.save();
        shiftedInstallmentsCount++;
        loanTouched = true;
      }

      prevShiftedDate = finalDate;
    }

    if (loanTouched) {
      shiftedLoansCount++;
    }
  }

  return { shiftedLoansCount, shiftedInstallmentsCount };
}
