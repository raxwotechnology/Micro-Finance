import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { addDays, slDay } from "@/utils/dates";
import { getHolidayContext } from "@/utils/holidays";
import { getInterestSettings, OPEN_LOAN_STATUSES } from "@/utils/loanLedger";
import {
  assessInstallment,
  resolveLateInterestPolicy,
  round2,
} from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const today = slDay();
    const [settings, holidayCtx, loans] = await Promise.all([
      getInterestSettings(),
      getHolidayContext(),
      Loan.find({ status: { $in: OPEN_LOAN_STATUSES } })
        .populate("customerId", "customerId fullName phone")
        .lean(),
    ]);
    const lateSchedules = await RepaymentSchedule.find({
      loanId: { $in: loans.map((l) => l._id) },
      status: { $in: ["pending", "partial", "missed"] },
      dueDate: { $lt: today },
    })
      .sort({ dueDate: 1 })
      .lean();

    const installmentDetails: any[] = [];
    const loanDetails: any[] = [];

    for (const loan of loans) {
      const policy = resolveLateInterestPolicy(loan, settings);
      const rows = lateSchedules
        .filter((s) => String(s.loanId) === String(loan._id))
        .map((schedule) => ({
          schedule,
          due: assessInstallment(schedule, loan, policy, holidayCtx, today),
        }))
        // Holidays do not count, so nothing is late until a working day passes
        .filter(({ due }) => due.isPastDue && due.overdueDays > 0);
      if (rows.length === 0) continue;

      const isPastGrace = rows.some(({ due }) => due.overdueDays > policy.graceDays);
      const overdueAmount = round2(rows.reduce((sum, r) => sum + r.due.unpaid, 0));
      const lateInterestAmount = round2(
        rows.reduce((sum, r) => sum + r.due.lateInterestDue, 0)
      );
      const customer = loan.customerId as unknown as {
        fullName?: string;
        customerId?: string;
        phone?: string;
      };
      loanDetails.push({
        loanId: loan.loanId,
        loanDbId: String(loan._id),
        customerName: customer?.fullName || "Unknown",
        customerCode: customer?.customerId || "",
        customerPhone: customer?.phone || "",
        missedInstallments: rows.length,
        overdueAmount,
        lateInterestAmount,
        totalOutstanding: round2(overdueAmount + lateInterestAmount),
        remainingBalance: loan.remainingBalance,
        withinGracePeriod: !isPastGrace,
        pastGracePeriod: isPastGrace,
      });

      for (const { schedule, due } of rows) {
        const pastGrace = due.overdueDays > policy.graceDays;
        installmentDetails.push({
          installmentId: String(schedule._id),
          loanId: String(loan._id),
          installmentNumber: schedule.installmentNumber,
          dueDate: schedule.dueDate,
          gracePeriodEndDate: addDays(slDay(schedule.dueDate), policy.graceDays),
          amount: schedule.amount,
          paidAmount: schedule.paidAmount,
          overdueAmount: due.unpaid,
          overdueDays: due.overdueDays,
          lateInterestAmount: due.lateInterestDue,
          totalOutstanding: round2(due.unpaid + due.lateInterestDue),
          status: schedule.status,
          withinGracePeriod: !pastGrace,
          pastGracePeriod: pastGrace,
        });
      }
    }

    const sum = (key: string) =>
      round2(loanDetails.reduce((total, l) => total + l[key], 0));
    const summaryPastGrace = loanDetails.filter((l) => l.pastGracePeriod).length;

    return NextResponse.json({
      summary: {
        overdueLoansCount: loanDetails.length,
        missedInstallmentsCount: installmentDetails.length,
        customersWithinGracePeriod: loanDetails.length - summaryPastGrace,
        customersExceedingGracePeriod: summaryPastGrace,
        totalOverdueAmount: sum("overdueAmount"),
        totalLateInterestAmount: sum("lateInterestAmount"),
        totalOutstanding: sum("totalOutstanding"),
      },
      loanDetails,
      installmentDetails,
      settings: {
        gracePeriodDays: settings.gracePeriodDays,
        lateInterestEnabled: settings.lateInterestEnabled,
        lateInterestRate: settings.lateInterestRate,
        lateInterestCalculationType: settings.lateInterestCalculationType,
      },
    });
  } catch (error) {
    console.error("GET /api/loans/late-payment-monitoring error:", error);
    return NextResponse.json(
      { error: "Failed to fetch late payment monitoring data" },
      { status: 500 }
    );
  }
}
