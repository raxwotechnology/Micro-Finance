import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { InterestSettings } from "@/models/InterestSettings";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { getHolidayContext, countWorkingDaysBetween } from "@/utils/holidays";

export async function POST(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const [settings, holidayCtx] = await Promise.all([
      InterestSettings.findOne(),
      getHolidayContext(),
    ]);
    const graceDays = settings?.gracePeriodDays ?? 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueItems = await RepaymentSchedule.find({
      dueDate: { $lt: today },
      status: { $in: ["pending", "partial"] },
    });

    let updatedCount = 0;
    for (const item of overdueItems) {
      const workingDaysPastDue = countWorkingDaysBetween(
        new Date(item.dueDate),
        today,
        holidayCtx
      );
      if (workingDaysPastDue <= graceDays) {
        continue;
      }
      const unpaid = Math.max(0, item.amount - item.paidAmount);
      if (unpaid > 0) {
        item.status = "missed";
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
