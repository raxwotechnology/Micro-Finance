import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Loan } from "@/models/Loan";
import { Customer } from "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDay, slDayRange } from "@/utils/dates";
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
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "overdue";

    const today = slDay();
    const openLoans = await Loan.find({ status: { $in: OPEN_LOAN_STATUSES } })
      .select("_id")
      .lean();

    const query: Record<string, unknown> = {
      loanId: { $in: openLoans.map((l) => l._id) },
      status: { $in: ["pending", "missed", "partial"] },
      amount: { $gt: 0 },
    };
    if (status === "overdue") {
      query.dueDate = { $lt: slDayRange().start };
    }

    const [overdueSchedules, settings, holidayCtx] = await Promise.all([
      RepaymentSchedule.find(query)
        .populate({
          path: "loanId",
          populate: {
            path: "customerId",
            model: Customer,
            select: "fullName customerId phone",
          },
        })
        .sort({ dueDate: 1 }),
      getInterestSettings(),
      getHolidayContext(),
    ]);

    const results = overdueSchedules.map((schedule: any) => {
      const loan = schedule.loanId;
      const customer = loan?.customerId;
      const due = assessInstallment(
        schedule,
        loan,
        resolveLateInterestPolicy(loan, settings),
        holidayCtx,
        today
      );

      return {
        _id: schedule._id,
        scheduleId: schedule._id,
        loanId: loan?.loanId,
        customerId: customer?.customerId,
        customerName: customer?.fullName,
        customerPhone: customer?.phone,
        installmentNumber: schedule.installmentNumber,
        dueDate: schedule.dueDate,
        originalAmount: schedule.amount,
        paidAmount: schedule.paidAmount,
        remainingAmount: due.unpaid,
        overdueDays: due.overdueDays,
        lateInterestAmount: due.lateInterestDue,
        lateInterestPaid: schedule.lateInterestPaid || 0,
        totalOutstanding: round2(due.unpaid + due.lateInterestDue),
        status: schedule.status,
        gracePeriodApplied: schedule.gracePeriodApplied || false,
      };
    });

    return NextResponse.json({
      overduePayments: results,
      count: results.length,
    });
  } catch (error) {
    console.error("GET /api/repayment-schedule/overdue error:", error);
    return NextResponse.json(
      { error: "Failed to fetch overdue payments" },
      { status: 500 }
    );
  }
}
