import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { getHolidayContext } from "@/utils/holidays";
import {
  canViewLoan,
  describeInstallment,
  getInterestSettings,
  resolveLoanId,
} from "@/utils/loanLedger";
import { resolveLateInterestPolicy } from "@/utils/loanMath";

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
    const schedule = rows.map((row) =>
      describeInstallment(row, loan, policy, holidayCtx)
    );

    return NextResponse.json({ loan, schedule });
  } catch (error) {
    console.error("GET /api/loans/[id]/schedule error:", error);
    return NextResponse.json(
      { error: "Failed to fetch repayment schedule" },
      { status: 500 }
    );
  }
}
