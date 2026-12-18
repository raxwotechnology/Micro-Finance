import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!requireAuth(req, ["admin", "employee", "customer"])) return authErrorResponse();
  try {
    const { id } = await context.params;
    await connectDB();

    // Try to find by loanId first, then by _id
    let loan = await Loan.findOne({ loanId: id }).populate(
      "customerId",
      "customerId fullName phone"
    );

    if (!loan) {
      // If not found by loanId, try by _id
      loan = await Loan.findById(id).populate(
        "customerId",
        "customerId fullName phone"
      );
    }

    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    const schedule = await RepaymentSchedule.find({ loanId: loan._id }).sort({
      installmentNumber: 1,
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
