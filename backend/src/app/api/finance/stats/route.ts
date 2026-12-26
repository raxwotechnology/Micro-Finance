import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { BankAccount } from "@/models/BankAccount";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { Expense } from "@/models/Expense";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { slMonthRange } from "@/utils/dates";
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
    const month = searchParams.get("month");

    const bankAccounts = await BankAccount.find({ status: "active" });
    const totalBankBalance = bankAccounts.reduce((sum, acc) => sum + acc.currentBalance, 0);

    let totalIncome = 0;
    let totalExpenses = 0;
    let interestIncome = 0;
    let lateInterestIncome = 0;
    let documentChargeIncome = 0;
    let capitalRecovered = 0;

    if (month) {
      const range = slMonthRange(month);
      if (!range) {
        return NextResponse.json(
          { error: "month must be YYYY-MM" },
          { status: 400 }
        );
      }

      const monthlyCollections = await Collection.find({
        collectedAt: { $gte: range.start, $lt: range.end },
        status: { $in: ["paid", "partial"] },
      })
        .populate({
          path: "loanId",
          model: Loan,
          select: "approvedAmount principalAmount totalInterestAmount",
        })
        .lean();

      // Repaid loan capital is the company's own money coming back, not income
      for (const coll of monthlyCollections) {
        const { capital, interest } = splitCapitalAndInterest(
          coll.loanId as any,
          installmentPartOf(coll)
        );
        capitalRecovered += capital;
        interestIncome += interest;
        lateInterestIncome += coll.lateInterestPaid || 0;
        documentChargeIncome += coll.documentChargeAmount || 0;
      }
      totalIncome = interestIncome + lateInterestIncome + documentChargeIncome;

      // Paying out a loan creates a receivable, so it is not an expense either
      const monthlyExpenses = await Expense.find({
        date: { $gte: range.start, $lt: range.end },
        status: "approved",
        category: { $ne: "loan_disbursement" },
      }).lean();
      totalExpenses = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    }

    const stats = {
      totalBankBalance: round2(totalBankBalance),
      totalIncome: round2(totalIncome),
      interestIncome: round2(interestIncome),
      lateInterestIncome: round2(lateInterestIncome),
      documentChargeIncome: round2(documentChargeIncome),
      capitalRecovered: round2(capitalRecovered),
      totalExpenses: round2(totalExpenses),
      operatingSurplus: round2(totalIncome - totalExpenses),
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/finance/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch finance stats" },
      { status: 500 }
    );
  }
}
