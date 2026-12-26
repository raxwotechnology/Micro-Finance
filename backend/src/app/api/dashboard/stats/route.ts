import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { slDayRange } from "@/utils/dates";
import { OPEN_LOAN_STATUSES } from "@/utils/loanLedger";
import { round2 } from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();

    const totalCustomers = await Customer.countDocuments({ isActive: true });
    const loans = await Loan.find({ status: { $in: OPEN_LOAN_STATUSES } })
      .select("remainingBalance")
      .lean();
    const activeLoans = loans.length;
    const outstandingBalance = round2(
      loans.reduce((sum, loan) => sum + loan.remainingBalance, 0)
    );

    const { start, end } = slDayRange();
    const todayCollections = await Collection.find({
      collectedAt: { $gte: start, $lt: end },
      status: { $in: ["paid", "partial"] },
    });
    const todayCollectionAmount = todayCollections.reduce(
      (sum, coll) => sum + coll.totalReceived,
      0
    );

    const recentTransactions = await Collection.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("customerId", "fullName customerId")
      .populate("loanId", "loanId")
      .lean();

    const stats = {
      totalCustomers,
      activeLoans,
      outstandingBalance,
      todayCollectionAmount,
      recentTransactions: recentTransactions.map((tx) => ({
        id: tx.receiptNumber,
        date: tx.collectedAt,
        type: "Collection",
        ref: tx.loanId ? (tx.loanId as any).loanId : "-",
        amount: `+ Rs. ${tx.totalReceived.toLocaleString()}`,
        status: tx.status,
      })),
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/dashboard/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
