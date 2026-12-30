import type { ILoan } from "@/models/Loan";
import type { IRepaymentSchedule } from "@/models/RepaymentSchedule";
import type { IInterestSettings } from "@/models/InterestSettings";
import {
  countWorkingDaysBetween,
  nextWorkingDay,
  type HolidayContext,
} from "@/utils/holidays";
import { addDays, slDay } from "@/utils/dates";

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Flat interest: principal × monthly rate × (days / 30). */
export function computeLoanTerms(
  principal: number,
  monthlyInterestRate: number,
  durationDays: number
) {
  const totalInterestAmount = Math.round(
    principal * (monthlyInterestRate / 100) * (durationDays / 30)
  );
  const totalPayable = round2(principal + totalInterestAmount);
  return {
    totalInterestAmount,
    totalPayable,
    dailyInstallment: round2(totalPayable / durationDays),
  };
}

/** Splits a total into equal installments; the last one absorbs the rounding difference. */
export function splitIntoInstallments(total: number, count: number): number[] {
  const regular = round2(total / count);
  const amounts: number[] = [];
  let left = round2(total);
  for (let i = 1; i <= count; i++) {
    const amount = i === count ? left : Math.min(regular, left);
    amounts.push(amount);
    left = round2(left - amount);
  }
  return amounts;
}

/** Daily due dates starting from `startDate` (when `includeStartDate` is true) or the day after, skipping holidays when the rule is on. */
export function buildDueDates(
  startDate: Date | string,
  count: number,
  holidayCtx: HolidayContext,
  includeStartDate = false
): Date[] {
  const dates: Date[] = [];
  let cursor = slDay(startDate);
  for (let i = 0; i < count; i++) {
    if (i > 0 || !includeStartDate) {
      cursor = addDays(cursor, 1);
    }
    if (holidayCtx.autoShiftSchedulesOnDisburse) {
      cursor = nextWorkingDay(cursor, holidayCtx);
    }
    dates.push(cursor);
  }
  return dates;
}

type InterestSplitLoan = {
  approvedAmount?: number;
  principalAmount?: number;
  totalInterestAmount?: number;
};

/** Splits an installment payment into loan capital and normal interest. */
export function splitCapitalAndInterest(
  loan: InterestSplitLoan | null | undefined,
  installmentPaid: number
): { capital: number; interest: number } {
  const principal = Number(loan?.approvedAmount || loan?.principalAmount || 0);
  const totalInterest = Number(loan?.totalInterestAmount || 0);
  const total = principal + totalInterest;
  const interest =
    total > 0 ? round2((installmentPaid * totalInterest) / total) : 0;
  return { capital: round2(installmentPaid - interest), interest };
}

/** The installment part of a collection, without late interest or document charge. */
export function installmentPartOf(collection: {
  principalPaid?: number;
  amountPaid?: number;
  lateInterestPaid?: number;
}): number {
  return Number(
    collection.principalPaid ||
      Math.max(
        0,
        round2((collection.amountPaid || 0) - (collection.lateInterestPaid || 0))
      )
  );
}

type ScheduleAmounts = Pick<IRepaymentSchedule, "amount" | "paidAmount"> &
  Partial<
    Pick<
      IRepaymentSchedule,
      "lateInterestAmount" | "lateInterestPaid" | "lateInterestWaived"
    >
  >;

export function unpaidInstallment(schedule: ScheduleAmounts): number {
  return Math.max(0, round2((schedule.amount || 0) - (schedule.paidAmount || 0)));
}

export function unpaidLateInterest(schedule: ScheduleAmounts): number {
  return Math.max(
    0,
    round2(
      (schedule.lateInterestAmount || 0) -
        (schedule.lateInterestPaid || 0) -
        (schedule.lateInterestWaived || 0)
    )
  );
}

export interface LateInterestPolicy {
  enabled: boolean;
  graceDays: number;
  rate: number;
  rateType: "percentage" | "fixed";
  type: "daily" | "weekly" | "monthly" | "one_time";
  base: "overdue_installment" | "outstanding_balance";
  compounding: "simple" | "compound";
  maxAmount: number;
}

export function resolveLateInterestPolicy(
  loan: Partial<ILoan> | null | undefined,
  settings: Partial<IInterestSettings> | null | undefined
): LateInterestPolicy {
  return {
    enabled: loan?.lateInterestEnabled ?? settings?.lateInterestEnabled ?? true,
    graceDays: loan?.gracePeriodDays ?? settings?.gracePeriodDays ?? 0,
    rate: loan?.lateInterestRate ?? settings?.lateInterestRate ?? 2,
    rateType: settings?.lateInterestRateType || "percentage",
    type:
      loan?.lateInterestCalculationType ||
      settings?.lateInterestCalculationType ||
      "daily",
    base:
      loan?.lateInterestCalculationBase ||
      settings?.lateInterestCalculationBase ||
      "overdue_installment",
    compounding: loan?.compoundingMethod || settings?.compoundingMethod || "simple",
    maxAmount: settings?.maxLateInterestAmount ?? 0,
  };
}

/** Late interest for an amount that has been late for `days` chargeable days. */
export function lateInterestFor(
  base: number,
  days: number,
  policy: LateInterestPolicy
): number {
  if (days <= 0 || base <= 0) return 0;
  const periods =
    policy.type === "one_time"
      ? 1
      : policy.type === "weekly"
        ? days / 7
        : policy.type === "monthly"
          ? days / 30
          : days;
  if (policy.rateType === "fixed") return round2(policy.rate * periods);
  const rate = policy.rate / 100;
  return round2(
    policy.compounding === "compound"
      ? base * (Math.pow(1 + rate, periods) - 1)
      : base * rate * periods
  );
}

export interface InstallmentDue {
  overdueDays: number;
  unpaid: number;
  lateInterestTotal: number;
  lateInterestDue: number;
  isPastDue: boolean;
}

/**
 * What one installment owes today. Running it again on the same day always gives
 * the same answer, so it is safe to call from every screen and before every payment.
 */
export function assessInstallment(
  schedule: Pick<IRepaymentSchedule, "dueDate" | "overdueDays"> & ScheduleAmounts,
  loan: Partial<ILoan>,
  policy: LateInterestPolicy,
  holidayCtx: HolidayContext,
  today: Date = slDay()
): InstallmentDue {
  const unpaid = unpaidInstallment(schedule);
  const recorded = schedule.lateInterestAmount || 0;
  const dueDate = slDay(schedule.dueDate);
  const isPastDue = unpaid > 0 && dueDate < today;
  const overdueDays = isPastDue
    ? Math.max(
        0,
        countWorkingDaysBetween(dueDate, today, holidayCtx) - policy.graceDays
      )
    : 0;

  let lateInterestTotal = recorded;
  if (policy.enabled && overdueDays > 0) {
    const base =
      policy.base === "outstanding_balance"
        ? loan.remainingBalance || unpaid
        : unpaid;
    const full = lateInterestFor(base, overdueDays, policy);
    const alreadyCharged = Math.min(schedule.overdueDays || 0, overdueDays);
    // After a part payment only the days since the last calculation are charged on
    // the smaller amount; the interest already recorded for earlier days stays.
    lateInterestTotal =
      (schedule.paidAmount || 0) > 0 && alreadyCharged > 0
        ? recorded + Math.max(0, full - lateInterestFor(base, alreadyCharged, policy))
        : Math.max(recorded, full);
    if (policy.maxAmount > 0) {
      lateInterestTotal = Math.max(
        recorded,
        Math.min(lateInterestTotal, policy.maxAmount)
      );
    }
    lateInterestTotal = round2(lateInterestTotal);
  }

  return {
    overdueDays,
    unpaid,
    lateInterestTotal,
    lateInterestDue: unpaidLateInterest({
      ...pickAmounts(schedule),
      lateInterestAmount: lateInterestTotal,
    }),
    isPastDue,
  };
}

function pickAmounts(schedule: ScheduleAmounts): ScheduleAmounts {
  return {
    amount: schedule.amount,
    paidAmount: schedule.paidAmount,
    lateInterestPaid: schedule.lateInterestPaid,
    lateInterestWaived: schedule.lateInterestWaived,
  };
}

/** Writes today's late interest and status onto a schedule row (does not save it). */
export function applyAssessment(
  schedule: IRepaymentSchedule,
  due: InstallmentDue
): void {
  if (due.isPastDue) {
    schedule.overdueDays = due.overdueDays;
    schedule.lateInterestAmount = due.lateInterestTotal;
    schedule.gracePeriodApplied = due.overdueDays === 0;
    schedule.lastLateInterestCalculatedDate = new Date();
    if (schedule.status === "pending" && due.overdueDays > 0) {
      schedule.status = "missed";
    }
  }
  schedule.totalOutstanding = round2(due.unpaid + due.lateInterestDue);
}
