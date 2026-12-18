import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Expense } from "@/models/Expense";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    const startDate = date ? new Date(date) : new Date();
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setHours(23, 59, 59, 999);

    // Fetch cash collections (paymentMethod: "cash")
    const cashCollections = await Collection.find({
      collectedAt: { $gte: startDate, $lte: endDate },
      paymentMethod: "cash",
      status: { $in: ["paid", "partial"] },
    });

    // Fetch cash expenses (exclude bank-paid expenses)
    const cashExpenses = await Expense.find({
      date: { $gte: startDate, $lte: endDate },
      status: "approved",
      paymentMethod: { $ne: "bank" },
    });

    const totalCashIn = cashCollections.reduce((sum, coll) => sum + coll.totalReceived, 0);
    const totalCashOut = cashExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    // Calculate opening balance (previous day's closing)
    const previousDay = new Date(startDate);
    previousDay.setDate(previousDay.getDate() - 1);
    const previousDayStart = new Date(previousDay);
    previousDayStart.setHours(0, 0, 0, 0);
    const previousDayEnd = new Date(previousDay);
    previousDayEnd.setHours(23, 59, 59, 999);

    const previousCollections = await Collection.find({
      collectedAt: { $gte: previousDayStart, $lte: previousDayEnd },
      paymentMethod: "cash",
      status: { $in: ["paid", "partial"] },
    });

    const previousExpenses = await Expense.find({
      date: { $gte: previousDayStart, $lte: previousDayEnd },
      status: "approved",
      paymentMethod: { $ne: "bank" },
    });

    const previousCashIn = previousCollections.reduce((sum, coll) => sum + coll.totalReceived, 0);
    const previousCashOut = previousExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const openingBalance = 50000 + previousCashIn - previousCashOut; // Base opening balance

    const closingBalance = openingBalance + totalCashIn - totalCashOut;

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
