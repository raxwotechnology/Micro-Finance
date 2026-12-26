import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { slMonthRange } from "@/utils/dates";
import { DISBURSED_LOAN_STATUSES } from "@/utils/loanLedger";
import {
  installmentPartOf,
  round2,
  splitCapitalAndInterest,
} from "@/utils/loanMath";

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
      const range = slMonthRange(month);
      if (!range) {
        return NextResponse.json(
          { error: "month must be YYYY-MM" },
          { status: 400 }
        );
      }
      filter.collectedAt = { $gte: range.start, $lt: range.end };
    }

    const collections = await Collection.find(filter)
      .populate("loanId", "loanId dailyInstallment remainingBalance approvedAmount principalAmount totalInterestAmount")
      .sort({ collectedAt: -1 });

    let totalPrincipalPaid = 0;
    let totalInterestPaid = 0;
    for (const c of collections) {
      const { capital, interest } = splitCapitalAndInterest(
        c.loanId as any,
        installmentPartOf(c)
      );
      totalPrincipalPaid += capital;
      totalInterestPaid += interest;
    }
    const totalLateInterestPaid = collections.reduce((sum, c) => sum + (c.lateInterestPaid || 0), 0);
    const totalDocumentCharges = collections.reduce((sum, c) => sum + (c.documentChargeAmount || 0), 0);
    const totalCollected = collections.reduce((sum, c) => sum + c.totalReceived, 0);

    // Whole portfolio: only loans that were really paid out
    const loans = await Loan.find({
      status: { $in: DISBURSED_LOAN_STATUSES },
      ...(loanId ? { _id: loanId } : {}),
    }).lean();
    const totalDisbursed = loans.reduce(
      (sum, l) => sum + (l.approvedAmount || l.principalAmount || 0),
      0
    );
    const allCollections = await Collection.find({
      loanId: { $in: loans.map((l) => l._id) },
    }).lean();
    const loanById = new Map(loans.map((l) => [String(l._id), l]));
    const totalPrincipalRecovered = allCollections.reduce(
      (sum, c) =>
        sum +
        splitCapitalAndInterest(
          loanById.get(String(c.loanId)),
          installmentPartOf(c)
        ).capital,
      0
    );

    return NextResponse.json({
      summary: {
        totalDisbursed: round2(totalDisbursed),
        totalPrincipalRecovered: round2(totalPrincipalRecovered),
        totalPrincipalPaid: round2(totalPrincipalPaid),
        totalInterestPaid: round2(totalInterestPaid),
        totalLateInterestPaid: round2(totalLateInterestPaid),
        totalDocumentCharges: round2(totalDocumentCharges),
        totalCollected: round2(totalCollected),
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
