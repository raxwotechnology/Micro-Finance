import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();

    const totalApplications = await Loan.countDocuments({ status: "pending" });
    const activeLoans = await Loan.countDocuments({ status: "active" });
    const completedLoans = await Loan.countDocuments({ status: { $in: ["completed", "settled"] } });

    const activeLoansData = await Loan.find({ status: "active" });
    const totalDisbursed = activeLoansData.reduce((sum, loan) => sum + (loan.approvedAmount || loan.principalAmount), 0);

    const totalOutstanding = activeLoansData.reduce((sum, loan) => sum + loan.remainingBalance, 0);

    const stats = {
      totalApplications,
      activeLoans,
      completedLoans,
      totalDisbursed,
      totalOutstanding,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/loans/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loan stats" },
      { status: 500 }
    );
  }
}
