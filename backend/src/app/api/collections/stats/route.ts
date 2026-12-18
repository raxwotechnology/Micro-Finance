import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { CashHandover } from "@/models/CashHandover";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Today's expected payments from repayment schedule
    const todaySchedules = await RepaymentSchedule.find({
      dueDate: { $gte: today, $lt: tomorrow },
      status: { $in: ["pending", "partial", "missed"] },
    });
    const todayExpected = todaySchedules.reduce(
      (sum, sched) => sum + Math.max(0, (sched.amount ?? 0) - (sched.paidAmount ?? 0)),
      0
    );

    // Today's collected payments
    const todayCollections = await Collection.find({
      collectedAt: { $gte: today, $lt: tomorrow },
      status: { $in: ["paid", "partial"] },
    });
    const todayCollected = todayCollections.reduce(
      (sum, coll) => sum + (coll.totalReceived ?? 0),
      0
    );

    const remaining = Math.max(0, todayExpected - todayCollected);

    const pendingHandovers = await CashHandover.countDocuments({
      status: "pending",
    });

    const stats = {
      todayExpected,
      todayCollected,
      remaining,
      pendingHandovers,
      collectionPercentage:
        todayExpected > 0 ? (todayCollected / todayExpected) * 100 : 0,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/collections/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch collection stats" },
      { status: 500 }
    );
  }
}
