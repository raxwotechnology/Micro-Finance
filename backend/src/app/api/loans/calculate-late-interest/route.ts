import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { addDays, slDay } from "@/utils/dates";
import {
  getInterestSettings,
  loadAssessedSchedules,
  resolveLoanId,
} from "@/utils/loanLedger";
import {
  resolveLateInterestPolicy,
  round2,
  unpaidInstallment,
  unpaidLateInterest,
} from "@/utils/loanMath";

export async function POST(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const { loanId } = await req.json();
    if (!loanId) {
      return NextResponse.json({ error: "loanId is required" }, { status: 400 });
    }

    await connectDB();
    const id = await resolveLoanId(String(loanId));
    const loan = id ? await Loan.findById(id) : null;
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }
    if (!["active", "overdue"].includes(loan.status)) {
      return NextResponse.json({
        message: `No late interest: this loan is ${loan.status}`,
        calculations: [],
        totalLateInterestAmount: 0,
      });
    }

    const { schedules, policy } = await loadAssessedSchedules(loan);
    if (!policy.enabled) {
      return NextResponse.json({
        message: "Late interest is disabled",
        calculations: [],
        totalLateInterestAmount: 0,
      });
    }
    await Promise.all(schedules.map((s) => s.save()));

    const late = schedules.filter((s) => (s.lateInterestAmount || 0) > 0);
    return NextResponse.json({
      message: "Late interest calculated successfully",
      calculations: late.map((s) => ({
        installmentId: s._id.toString(),
        installmentNumber: s.installmentNumber,
        dueDate: s.dueDate,
        gracePeriodEndDate: addDays(slDay(s.dueDate), policy.graceDays),
        overdueDays: s.overdueDays,
        overdueAmount: unpaidInstallment(s),
        lateInterestRate: policy.rate,
        lateInterestAmount: unpaidLateInterest(s),
        lateInterestPaid: s.lateInterestPaid || 0,
        totalLateInterest: s.lateInterestAmount || 0,
      })),
      totalLateInterestAmount: round2(
        late.reduce((sum, s) => sum + unpaidLateInterest(s), 0)
      ),
      settings: {
        gracePeriodDays: policy.graceDays,
        lateInterestRate: policy.rate,
        lateInterestCalculationType: policy.type,
        lateInterestCalculationBase: policy.base,
        compoundingMethod: policy.compounding,
      },
    });
  } catch (error) {
    console.error("POST /api/loans/calculate-late-interest error:", error);
    return NextResponse.json(
      { error: "Failed to calculate late interest" },
      { status: 500 }
    );
  }
}

// GET endpoint to get late interest status for a specific loan
export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const { searchParams } = new URL(req.url);
    const loanId = searchParams.get("loanId");

    if (!loanId) {
      return NextResponse.json(
        { error: "loanId is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const id = await resolveLoanId(loanId);
    const loan = id ? await Loan.findById(id) : null;
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    // Worked out for today but not saved: a GET must not change data
    const isOpen = ["active", "overdue"].includes(loan.status);
    const { schedules, policy } = isOpen
      ? await loadAssessedSchedules(loan)
      : {
          schedules: await RepaymentSchedule.find({ loanId: loan._id }).sort({
            installmentNumber: 1,
          }),
          policy: resolveLateInterestPolicy(loan, await getInterestSettings()),
        };
    const gracePeriodDays = policy.graceDays;
    const today = slDay();

    const scheduleStatus = schedules.map((schedule) => {
      const dueDate = slDay(schedule.dueDate);
      const gracePeriodEndDate = addDays(dueDate, gracePeriodDays);

      const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      const daysUntilGraceEnd = Math.ceil((gracePeriodEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      return {
        installmentId: schedule._id.toString(),
        installmentNumber: schedule.installmentNumber,
        dueDate: schedule.dueDate,
        amount: schedule.amount,
        paidAmount: schedule.paidAmount,
        status: schedule.status,
        overdueDays: schedule.overdueDays,
        lateInterestAmount: schedule.lateInterestAmount,
        lateInterestPaid: schedule.lateInterestPaid,
        gracePeriodApplied: schedule.gracePeriodApplied,
        totalOutstanding: schedule.totalOutstanding,
        daysUntilDue,
        daysUntilGraceEnd,
        withinGracePeriod: today > dueDate && today <= gracePeriodEndDate,
        pastGracePeriod: today > gracePeriodEndDate,
      };
    });

    return NextResponse.json({
      scheduleStatus,
      gracePeriodDays,
      lateInterestEnabled: policy.enabled,
      totalLateInterestAmount: isOpen
        ? round2(schedules.reduce((sum, s) => sum + unpaidLateInterest(s), 0))
        : 0,
      settings: {
        gracePeriodDays,
        lateInterestRate: policy.rate,
        lateInterestCalculationType: policy.type,
      },
    });
  } catch (error) {
    console.error("GET /api/loans/calculate-late-interest error:", error);
    return NextResponse.json(
      { error: "Failed to fetch late interest status" },
      { status: 500 }
    );
  }
}
