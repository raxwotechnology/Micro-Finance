import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { getHolidayContext } from "@/utils/holidays";
import {
  canViewLoan,
  getInterestSettings,
  OPEN_LOAN_STATUSES,
  resolveLoanId,
} from "@/utils/loanLedger";
import {
  assessInstallment,
  resolveLateInterestPolicy,
  round2,
} from "@/utils/loanMath";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) return authErrorResponse();
  try {
    const { id } = await context.params;
    await connectDB();

    const loanId = await resolveLoanId(id);
    const loan = loanId
      ? await Loan.findById(loanId).populate(
          "customerId",
          "customerId fullName phone"
        )
      : null;

    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    if (!(await canViewLoan(auth, loan))) {
      return authErrorResponse("Unauthorized access", 403);
    }

    const [rows, settings, holidayCtx] = await Promise.all([
      RepaymentSchedule.find({ loanId: loan._id })
        .sort({ installmentNumber: 1 })
        .lean(),
      getInterestSettings(),
      getHolidayContext(),
    ]);
    const policy = resolveLateInterestPolicy(loan, settings);
    const isOpen = (OPEN_LOAN_STATUSES as readonly string[]).includes(loan.status);

    // What each installment owes today, so that every screen shows the same
    // figures that the payment will really use
    const schedule = rows.map((row) => {
      if (!isOpen || row.status === "paid") {
        return { ...row, unpaidAmount: 0, lateInterestDue: 0, isPastDue: false };
      }
      const due = assessInstallment(row as any, loan, policy, holidayCtx);
      return {
        ...row,
        overdueDays: due.overdueDays,
        lateInterestAmount: due.lateInterestTotal,
        unpaidAmount: due.unpaid,
        lateInterestDue: due.lateInterestDue,
        totalOutstanding: round2(due.unpaid + due.lateInterestDue),
        isPastDue: due.isPastDue,
      };
    });

    return NextResponse.json({ loan, schedule });
  } catch (error) {
    console.error("GET /api/loans/[id]/schedule error:", error);
    return NextResponse.json(
      { error: "Failed to fetch repayment schedule" },
      { status: 500 }
    );
  }
}
