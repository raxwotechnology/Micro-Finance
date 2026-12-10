import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;

    const loan = await Loan.findById(id)
      .populate("customerId", "customerId fullName phone")
      .populate("loanProductId", "name durationDays")
      .populate("assignedEmployeeId", "name email");

    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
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
