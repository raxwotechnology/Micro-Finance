import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { InterestSettings } from "@/models/InterestSettings";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDay } from "@/utils/dates";
import { OPEN_LOAN_STATUSES } from "@/utils/loanLedger";
import { getHolidayContext, countWorkingDaysBetween } from "@/utils/holidays";

export async function POST(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const today = slDay();
    const [settings, holidayCtx, openLoans] = await Promise.all([
      InterestSettings.findOne(),
      getHolidayContext(),
      Loan.find({ status: { $in: OPEN_LOAN_STATUSES } }).lean(),
    ]);
    const loanById = new Map(openLoans.map((l) => [String(l._id), l]));

    const overdueItems = await RepaymentSchedule.find({
      loanId: { $in: openLoans.map((l) => l._id) },
      dueDate: { $lt: today },
      status: { $in: ["pending", "partial"] },
    });

    let updatedCount = 0;
    for (const item of overdueItems) {
      const graceDays =
        loanById.get(String(item.loanId))?.gracePeriodDays ??
        settings?.gracePeriodDays ??
        0;
      const workingDaysPastDue = countWorkingDaysBetween(
        new Date(item.dueDate),
        today,
        holidayCtx
      );
      if (workingDaysPastDue <= graceDays || workingDaysPastDue === 0) {
        continue;
      }
      const unpaid = Math.max(0, item.amount - item.paidAmount);
      if (unpaid > 0) {
        // A part-paid installment stays "partial" so its payment is not hidden
        if (item.status === "pending") item.status = "missed";
        await item.save();
        await Loan.findByIdAndUpdate(item.loanId, { status: "overdue" });
        updatedCount++;
      }
    }

    return NextResponse.json({
      message: `Processed missed payments: ${updatedCount} installment(s) marked missed.`,
      updatedCount,
    });
  } catch (error) {
    console.error("POST /api/collections/missed error:", error);
    return NextResponse.json(
      { error: "Failed to process missed payments" },
      { status: 500 }
    );
  }
}
