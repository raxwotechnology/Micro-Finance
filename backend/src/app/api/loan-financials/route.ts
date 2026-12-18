import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const loanId = searchParams.get("loanId");
    const month = searchParams.get("month");

    const filter: Record<string, unknown> = {};
    if (loanId) filter.loanId = loanId;

    if (month) {
      const startDate = new Date(month);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);
      filter.collectedAt = { $gte: startDate, $lt: endDate };
    }

    const collections = await Collection.find(filter)
      .populate("loanId", "loanId dailyInstallment remainingBalance")
      .sort({ collectedAt: -1 });

    // Aggregate totals
    const totalPrincipalPaid = collections.reduce((sum, c) => sum + (c.principalPaid || 0), 0);
    const totalLateInterestPaid = collections.reduce((sum, c) => sum + (c.lateInterestPaid || 0), 0);
    const totalDocumentCharges = collections.reduce((sum, c) => sum + c.documentChargeAmount, 0);
    const totalCollected = collections.reduce((sum, c) => sum + c.totalReceived, 0);

    // Get total disbursements
    const loanFilter = loanId ? { _id: loanId } : {};
    const loans = await Loan.find(loanFilter);
    const totalDisbursed = loans.reduce((sum, l) => sum + (l.approvedAmount || l.principalAmount || 0), 0);
    const totalPrincipalRecovered = loans.reduce((sum, l) => sum + ((l.approvedAmount || l.principalAmount || 0) - l.remainingBalance), 0);

    return NextResponse.json({
      summary: {
        totalDisbursed,
        totalPrincipalRecovered,
        totalPrincipalPaid,
        totalLateInterestPaid,
        totalDocumentCharges,
        totalCollected,
      },
      collections,
    });
  } catch (error) {
    console.error("GET /api/loan-financials error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loan financials" },
      { status: 500 }
    );
  }
}
