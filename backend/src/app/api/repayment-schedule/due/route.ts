import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "today"; // today | overdue | all_open

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const baseQuery: Record<string, unknown> = {
      status: { $in: ["pending", "partial", "missed"] },
      amount: { $gt: 0 },
    };

    if (scope === "today") {
      baseQuery.dueDate = { $gte: today, $lt: tomorrow };
    } else if (scope === "overdue") {
      baseQuery.dueDate = { $lt: today };
      baseQuery.status = { $in: ["pending", "partial", "missed"] };
    } else {
      // all open upcoming + overdue (next 30 days + overdue)
      const windowEnd = new Date(today);
      windowEnd.setDate(windowEnd.getDate() + 30);
      baseQuery.dueDate = { $lt: windowEnd };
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
      .filter((schedule: any) => schedule.loanId && schedule.loanId.status === "active")
      .map((schedule: any) => {
        const loan = schedule.loanId;
        const customer = loan?.customerId;
        const unpaidAmount = Math.max(0, (schedule.amount || 0) - (schedule.paidAmount || 0));
        const dueDate = schedule.dueDate
          ? new Date(schedule.dueDate).toISOString().split("T")[0]
          : "-";
        const isOverdue = schedule.dueDate && new Date(schedule.dueDate) < today;

        let status: "Paid" | "Partial" | "Pending" | "Overdue" = "Pending";
        if (schedule.status === "paid") status = "Paid";
        else if (schedule.status === "partial") status = "Partial";
        else if (isOverdue || schedule.status === "missed") status = "Overdue";

        return {
          id: schedule._id?.toString(),
          customer: customer?.fullName || "Unknown",
          customerId: customer?.customerId || "-",
          loanId: loan?.loanId || "-",
          amount: unpaidAmount || loan?.dailyInstallment || schedule.amount || 0,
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
