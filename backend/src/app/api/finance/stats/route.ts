import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { BankAccount } from "@/models/BankAccount";
import { Collection } from "@/models/Collection";
import { Expense } from "@/models/Expense";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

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

    if (month) {
      const startDate = new Date(month);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);

      const monthlyCollections = await Collection.find({
        collectedAt: { $gte: startDate, $lt: endDate },
        status: "paid",
      });
      totalIncome = monthlyCollections.reduce((sum, coll) => sum + coll.totalReceived, 0);

      const monthlyExpenses = await Expense.find({
        date: { $gte: startDate, $lt: endDate },
        status: "approved",
      });
      totalExpenses = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    }

    const stats = {
      totalBankBalance,
      totalIncome,
      totalExpenses,
      operatingSurplus: totalIncome - totalExpenses,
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
