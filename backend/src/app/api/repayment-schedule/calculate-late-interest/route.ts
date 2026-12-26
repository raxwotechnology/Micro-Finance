import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDay } from "@/utils/dates";
import { getHolidayContext } from "@/utils/holidays";
import { getInterestSettings, OPEN_LOAN_STATUSES } from "@/utils/loanLedger";
import {
  applyAssessment,
  assessInstallment,
  resolveLateInterestPolicy,
} from "@/utils/loanMath";

/** Records today's late interest for every late installment of open loans. */
export async function POST(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const { scheduleId } = await req.json().catch(() => ({ scheduleId: undefined }));

    await connectDB();
    const today = slDay();
    const [settings, holidayCtx, openLoans] = await Promise.all([
      getInterestSettings(),
      getHolidayContext(),
      Loan.find({ status: { $in: OPEN_LOAN_STATUSES } }),
    ]);
    const loanById = new Map(openLoans.map((l) => [String(l._id), l]));

    const schedules = await RepaymentSchedule.find({
      loanId: { $in: openLoans.map((l) => l._id) },
      status: { $in: ["pending", "partial", "missed"] },
      dueDate: { $lt: today },
      ...(scheduleId ? { _id: scheduleId } : {}),
    });

    const results: Array<Record<string, unknown>> = [];
    const overdueLoanIds = new Set<string>();
    for (const schedule of schedules) {
      const loan = loanById.get(String(schedule.loanId))!;
      const due = assessInstallment(
        schedule,
        loan,
        resolveLateInterestPolicy(loan, settings),
        holidayCtx,
        today
      );
      if (!due.isPastDue) continue;
      applyAssessment(schedule, due);
      await schedule.save();
      if (due.overdueDays === 0) continue;

      overdueLoanIds.add(String(loan._id));
      results.push({
        scheduleId: schedule._id,
        loanId: loan.loanId,
        installmentNumber: schedule.installmentNumber,
        overdueDays: due.overdueDays,
        lateInterest: due.lateInterestDue,
        totalOutstanding: schedule.totalOutstanding,
      });
    }

    await Loan.updateMany(
      { _id: { $in: [...overdueLoanIds] }, status: "active" },
      { status: "overdue" }
    );

    return NextResponse.json({
      message: `Processed ${results.length} overdue installment(s)`,
      processedCount: results.length,
      results,
    });
  } catch (error) {
    console.error(
      "POST /api/repayment-schedule/calculate-late-interest error:",
      error
    );
    return NextResponse.json(
      { error: "Failed to calculate late interest" },
      { status: 500 }
    );
  }
}
