import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Expense } from "@/models/Expense";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { slDayRange } from "@/utils/dates";
import { round2 } from "@/utils/loanMath";

/** Cash in hand before the first recorded transaction. */
const STARTING_CASH = Number(process.env.CASHBOOK_STARTING_CASH ?? 50000);

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "date must be YYYY-MM-DD" },
        { status: 400 }
      );
    }
    const { start, end } = slDayRange(date || new Date());

    // Fetch cash collections (paymentMethod: "cash")
    const cashCollections = await Collection.find({
      collectedAt: { $gte: start, $lt: end },
      paymentMethod: "cash",
      status: { $in: ["paid", "partial"] },
    });

    // Fetch cash expenses (exclude bank-paid expenses)
    const cashExpenses = await Expense.find({
      date: { $gte: start, $lt: end },
      status: "approved",
      paymentMethod: { $ne: "bank" },
    });

    const totalCashIn = round2(
      cashCollections.reduce((sum, coll) => sum + coll.totalReceived, 0)
    );
    const totalCashOut = round2(
      cashExpenses.reduce((sum, exp) => sum + exp.amount, 0)
    );

    // Opening balance = starting cash + every cash movement before this day
    const [cashInBefore, cashOutBefore] = await Promise.all([
      Collection.aggregate([
        {
          $match: {
            collectedAt: { $lt: start },
            paymentMethod: "cash",
            status: { $in: ["paid", "partial"] },
          },
        },
        { $group: { _id: null, total: { $sum: "$totalReceived" } } },
      ]),
      Expense.aggregate([
        {
          $match: {
            date: { $lt: start },
            status: "approved",
            paymentMethod: { $ne: "bank" },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);
    const openingBalance = round2(
      STARTING_CASH +
        (cashInBefore[0]?.total || 0) -
        (cashOutBefore[0]?.total || 0)
    );
    const closingBalance = round2(openingBalance + totalCashIn - totalCashOut);

    const entries = [
      { description: "Opening Balance", cashIn: openingBalance, cashOut: 0 },
      ...cashCollections.map((c) => ({
        description: `Collection - ${c.receiptNumber}`,
        cashIn: c.totalReceived,
        cashOut: 0,
      })),
      ...cashExpenses.map((e) => ({
        description: `Expense - ${e.description}`,
        cashIn: 0,
        cashOut: e.amount,
      })),
      { description: "Closing Balance", cashIn: closingBalance, cashOut: 0, isTotal: true },
    ];

    return NextResponse.json({
      openingBalance,
      totalCashIn,
      totalCashOut,
      closingBalance,
      entries,
    });
  } catch (error) {
    console.error("GET /api/cashbook error:", error);
    return NextResponse.json(
      { error: "Failed to fetch cashbook data" },
      { status: 500 }
    );
  }
}
