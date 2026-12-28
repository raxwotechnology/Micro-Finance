import mongoose from "mongoose";
import { Loan, type ILoan } from "@/models/Loan";
import { Customer } from "@/models/Customer";
import { InterestSettings } from "@/models/InterestSettings";
import {
  RepaymentSchedule,
  type IRepaymentSchedule,
} from "@/models/RepaymentSchedule";
import { getHolidayContext, type HolidayContext } from "@/utils/holidays";
import { addDays, slDay } from "@/utils/dates";
import type { TokenPayload } from "@/utils/auth";
import {
  applyAssessment,
  assessInstallment,
  resolveLateInterestPolicy,
  round2,
  type LateInterestPolicy,
} from "@/utils/loanMath";

/** Loan statuses that have been paid out and still owe money. */
export const OPEN_LOAN_STATUSES = ["active", "overdue"] as const;
/** Loan statuses where money was paid out to the customer at some point. */
export const DISBURSED_LOAN_STATUSES = [
  "active",
  "overdue",
  "completed",
  "settled",
] as const;

export async function getInterestSettings() {
  return (await InterestSettings.findOne()) || (await InterestSettings.create({}));
}

/** Accepts a loan code (LN-00001) or a database id. */
export async function resolveLoanId(id: string) {
  const byCode = await Loan.findOne({ loanId: id }).select("_id").lean();
  if (byCode) return byCode._id;
  return mongoose.Types.ObjectId.isValid(id)
    ? new mongoose.Types.ObjectId(id)
    : null;
}

export async function canViewLoan(
  auth: TokenPayload,
  loan: Pick<ILoan, "customerId">
): Promise<boolean> {
  if (auth.role !== "customer") return true;
  const customer = await Customer.findOne({ userId: auth.userId })
    .select("_id")
    .lean();
  const ownerId = (loan.customerId as any)?._id || loan.customerId;
  return !!customer && String(ownerId) === String(customer._id);
}

/** Unpaid installments of a loan with today's late interest applied (not saved). */
export async function loadAssessedSchedules(loan: ILoan) {
  const [settings, holidayCtx, schedules] = await Promise.all([
    getInterestSettings(),
    getHolidayContext(),
    RepaymentSchedule.find({
      loanId: loan._id,
      status: { $in: ["pending", "partial", "missed"] },
    }).sort({ installmentNumber: 1 }),
  ]);
  const policy = resolveLateInterestPolicy(loan, settings);
  const today = slDay();
  for (const schedule of schedules) {
    applyAssessment(
      schedule,
      assessInstallment(schedule, loan, policy, holidayCtx, today)
    );
  }
  return { schedules, policy, holidayCtx, today };
}

/**
 * What one installment owes today, for display. Every screen uses this, so they
 * all show the same figures that a payment will really use.
 */
export function describeInstallment<T extends object>(
  row: T,
  loan: Partial<ILoan>,
  policy: LateInterestPolicy,
  holidayCtx: HolidayContext,
  today: Date = slDay()
) {
  const schedule = row as unknown as IRepaymentSchedule;
  const isOpen = (OPEN_LOAN_STATUSES as readonly string[]).includes(
    String(loan.status)
  );
  if (!isOpen || schedule.status === "paid") {
    return { ...row, unpaidAmount: 0, lateInterestDue: 0, isPastDue: false };
  }
  const due = assessInstallment(schedule, loan, policy, holidayCtx, today);
  return {
    ...row,
    overdueDays: due.overdueDays,
    lateInterestAmount: due.lateInterestTotal,
    unpaidAmount: due.unpaid,
    lateInterestDue: due.lateInterestDue,
    totalOutstanding: round2(due.unpaid + due.lateInterestDue),
    isPastDue: due.isPastDue,
  };
}

export type ScheduleSummary = Pick<
  IRepaymentSchedule,
  "installmentNumber" | "dueDate" | "amount" | "paidAmount" | "status"
> & { unpaidAmount: number; lateInterestDue: number; isPastDue: boolean };

/**
 * Schedules of many loans in one query, keyed by loan id. Closed loans only get
 * the installment due today, because nothing else on them is still to be paid.
 */
export async function getSchedulesByLoan(
  loans: Array<Partial<ILoan> & { _id: unknown }>
) {
  const result = new Map<string, ScheduleSummary[]>();
  if (loans.length === 0) return result;

  const today = slDay();
  const openIds: string[] = [];
  const closedIds: string[] = [];
  for (const loan of loans) {
    const isOpen = (OPEN_LOAN_STATUSES as readonly string[]).includes(
      String(loan.status)
    );
    (isOpen ? openIds : closedIds).push(String(loan._id));
  }
  const [settings, holidayCtx, rows] = await Promise.all([
    getInterestSettings(),
    getHolidayContext(),
    RepaymentSchedule.find({
      $or: [
        { loanId: { $in: openIds } },
        {
          loanId: { $in: closedIds },
          dueDate: { $gte: today, $lt: addDays(today, 1) },
        },
      ],
    })
      .select(
        "loanId installmentNumber dueDate amount paidAmount status overdueDays lateInterestAmount lateInterestPaid lateInterestWaived"
      )
      .sort({ loanId: 1, installmentNumber: 1 })
      .lean(),
  ]);

  const loanById = new Map(
    loans.map((loan) => [
      String(loan._id),
      { loan, policy: resolveLateInterestPolicy(loan, settings) },
    ])
  );
  for (const row of rows) {
    const key = String(row.loanId);
    const { loan, policy } = loanById.get(key)!;
    const list = result.get(key) || [];
    const due = describeInstallment(row, loan, policy, holidayCtx, today);
    // Only what the lists use: the hosting refuses answers over 4.5 MB
    list.push({
      installmentNumber: row.installmentNumber,
      dueDate: row.dueDate,
      amount: row.amount,
      paidAmount: row.paidAmount,
      status: row.status,
      unpaidAmount: due.unpaidAmount,
      lateInterestDue: due.lateInterestDue,
      isPastDue: due.isPastDue,
    });
    result.set(key, list);
  }
  return result;
}

export interface LoanArrears {
  overdueCount: number;
  overdueAmount: number;
  lateInterestDue: number;
  totalArrears: number;
  daysOverdue: number;
}

/** Arrears as of today for a set of loans, keyed by loan id. Only reads data. */
export async function getArrearsByLoan(
  loans: Array<Partial<ILoan> & { _id: unknown }>
): Promise<Map<string, LoanArrears>> {
  const result = new Map<string, LoanArrears>();
  const open = loans.filter((l) =>
    (OPEN_LOAN_STATUSES as readonly string[]).includes(String(l.status))
  );
  if (open.length === 0) return result;

  const today = slDay();
  const [settings, holidayCtx, schedules] = await Promise.all([
    getInterestSettings(),
    getHolidayContext(),
    RepaymentSchedule.find({
      loanId: { $in: open.map((l) => String(l._id)) },
      status: { $in: ["pending", "partial", "missed"] },
      dueDate: { $lt: today },
    }).lean(),
  ]);
  const loanById = new Map(open.map((l) => [String(l._id), l]));

  for (const schedule of schedules) {
    const key = String(schedule.loanId);
    const loan = loanById.get(key)!;
    const due = assessInstallment(
      schedule as any,
      loan,
      resolveLateInterestPolicy(loan, settings),
      holidayCtx,
      today
    );
    if (!due.isPastDue) continue;
    const row = result.get(key) || {
      overdueCount: 0,
      overdueAmount: 0,
      lateInterestDue: 0,
      totalArrears: 0,
      daysOverdue: 0,
    };
    row.overdueCount += 1;
    row.overdueAmount = round2(row.overdueAmount + due.unpaid);
    row.lateInterestDue = round2(row.lateInterestDue + due.lateInterestDue);
    row.totalArrears = round2(row.overdueAmount + row.lateInterestDue);
    row.daysOverdue = Math.max(row.daysOverdue, due.overdueDays);
    result.set(key, row);
  }
  return result;
}
