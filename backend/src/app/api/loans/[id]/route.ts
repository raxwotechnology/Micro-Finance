import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { canViewLoan, resolveLoanId } from "@/utils/loanLedger";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) return authErrorResponse();
  try {
    await connectDB();
    const { id } = await context.params;

    const loanId = await resolveLoanId(id);
    const loan = loanId
      ? await Loan.findById(loanId)
          .populate("customerId", "customerId fullName phone")
          .populate("loanProductId", "name durationDays")
          .populate("assignedEmployeeId", "name email")
      : null;

    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    if (!(await canViewLoan(auth, loan))) {
      return authErrorResponse("Unauthorized access", 403);
    }

    return NextResponse.json({ loan });
  } catch (error) {
    console.error("GET /api/loans/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loan details" },
      { status: 500 }
    );
  }
}
