import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { addDays, slDateKey, slDay, slDayRange } from "@/utils/dates";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "today"; // today | overdue | all_open

    const today = slDay();
    const { start, end } = slDayRange();

    const baseQuery: Record<string, unknown> = {
      status: { $in: ["pending", "partial", "missed"] },
      amount: { $gt: 0 },
    };

    if (scope === "today") {
      baseQuery.dueDate = { $gte: start, $lt: end };
    } else if (scope === "overdue") {
      baseQuery.dueDate = { $lt: start };
    } else {
      // all open upcoming + overdue (next 30 days + overdue)
      baseQuery.dueDate = { $lt: addDays(start, 30) };
    }

    const schedules = await RepaymentSchedule.find(baseQuery)
      .populate({
        path: "loanId",
        select: "loanId customerId assignedEmployeeId status dailyInstallment",
        populate: [
          { path: "customerId", select: "fullName customerId phone nic" },
          { path: "assignedEmployeeId", select: "name" },
        ],
      })
      .sort({ dueDate: 1 })
      .lean();

    const results = schedules
      .filter((schedule: any) => ["active", "overdue"].includes(schedule.loanId?.status))
      .map((schedule: any) => {
        const loan = schedule.loanId;
        const customer = loan?.customerId;
        const unpaidAmount = Math.max(0, (schedule.amount || 0) - (schedule.paidAmount || 0));
        const dueDate = schedule.dueDate
          ? slDateKey(schedule.dueDate)
          : "-";
        const isOverdue = schedule.dueDate && slDay(schedule.dueDate) < today;

        let status: "Paid" | "Partial" | "Pending" | "Overdue" = "Pending";
        if (schedule.status === "paid") status = "Paid";
        else if (schedule.status === "partial") status = "Partial";
        else if (isOverdue || schedule.status === "missed") status = "Overdue";

        return {
          id: schedule._id?.toString(),
          customer: customer?.fullName || "Unknown",
          customerId: customer?.customerId || "-",
          loanId: loan?.loanId || "-",
          amount: unpaidAmount,
          dueDate,
          employee: loan?.assignedEmployeeId?.name || "Unassigned",
          status,
          installmentNumber: schedule.installmentNumber,
        };
      });

    return NextResponse.json({
      payments: results,
      count: results.length,
      scope,
    });
  } catch (error) {
    console.error("GET /api/repayment-schedule/due error:", error);
    return NextResponse.json(
      { error: "Failed to fetch due payments" },
      { status: 500 }
    );
  }
}
