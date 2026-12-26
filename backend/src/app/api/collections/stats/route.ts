import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Loan } from "@/models/Loan";
import { CashHandover } from "@/models/CashHandover";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDayRange } from "@/utils/dates";
import { DISBURSED_LOAN_STATUSES } from "@/utils/loanLedger";
import { round2, unpaidInstallment } from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();

    const { start, end } = slDayRange();

    // Everything due today, including what has already been paid
    const disbursedLoans = await Loan.find({
      status: { $in: DISBURSED_LOAN_STATUSES },
    })
      .select("_id")
      .lean();
    const todaySchedules = await RepaymentSchedule.find({
      loanId: { $in: disbursedLoans.map((l) => l._id) },
      dueDate: { $gte: start, $lt: end },
    }).lean();
    const todayExpected = round2(
      todaySchedules.reduce((sum, sched) => sum + (sched.amount ?? 0), 0)
    );
    const remaining = round2(
      todaySchedules.reduce((sum, sched) => sum + unpaidInstallment(sched), 0)
    );

    // Today's collected payments
    const todayCollections = await Collection.find({
      collectedAt: { $gte: start, $lt: end },
      status: { $in: ["paid", "partial"] },
    });
    const todayCollected = round2(
      todayCollections.reduce((sum, coll) => sum + (coll.totalReceived ?? 0), 0)
    );

    const pendingHandovers = await CashHandover.countDocuments({
      status: "pending",
    });

    const stats = {
      todayExpected,
      todayCollected,
      remaining,
      pendingHandovers,
      collectionPercentage:
        todayExpected > 0
          ? round2(((todayExpected - remaining) / todayExpected) * 100)
          : 0,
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
