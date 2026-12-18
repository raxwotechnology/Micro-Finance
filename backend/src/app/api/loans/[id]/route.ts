import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Customer } from "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) return authErrorResponse();
  try {
    await connectDB();
    const { id } = await context.params;

    // Try to find by loanId first, then by _id
    let loan = await Loan.findOne({ loanId: id })
      .populate("customerId", "customerId fullName phone")
      .populate("loanProductId", "name durationDays")
      .populate("assignedEmployeeId", "name email");

    if (!loan) {
      // If not found by loanId, try by _id
      loan = await Loan.findById(id)
        .populate("customerId", "customerId fullName phone")
        .populate("loanProductId", "name durationDays")
        .populate("assignedEmployeeId", "name email");
    }

    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    if (auth.role === "customer") {
      const cust = await Customer.findOne({ userId: auth.userId }).select("_id").lean();
      if (!cust || String((loan.customerId as any)?._id || loan.customerId) !== String(cust._id)) {
        return authErrorResponse("Unauthorized access", 403);
      }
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
