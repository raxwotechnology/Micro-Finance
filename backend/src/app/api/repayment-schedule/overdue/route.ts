import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Loan } from "@/models/Loan";
import { Customer } from "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "overdue";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let query: any = {
      status: { $in: ["missed", "partial"] },
      amount: { $gt: 0 },
    };

    if (status === "overdue") {
      query.dueDate = { $lt: today };
    }

    const overdueSchedules = await RepaymentSchedule.find(query)
      .populate("loanId", "loanId customerId")
      .populate({
        path: "loanId",
        populate: {
          path: "customerId",
          select: "fullName customerId phone",
        },
      })
      .sort({ dueDate: 1 });

    const results = overdueSchedules.map((schedule: any) => {
      const loan = schedule.loanId;
      const customer = loan?.customerId;
      const unpaidAmount = Math.max(0, schedule.amount - schedule.paidAmount);

      return {
        _id: schedule._id,
        scheduleId: schedule._id,
        loanId: loan?.loanId,
        customerId: customer?.customerId,
        customerName: customer?.fullName,
        customerPhone: customer?.phone,
        installmentNumber: schedule.installmentNumber,
        dueDate: schedule.dueDate,
        originalAmount: schedule.amount,
        paidAmount: schedule.paidAmount,
        remainingAmount: unpaidAmount,
        overdueDays: schedule.overdueDays || 0,
        lateInterestAmount: schedule.lateInterestAmount || 0,
        lateInterestPaid: schedule.lateInterestPaid || 0,
        totalOutstanding: schedule.totalOutstanding || unpaidAmount,
        status: schedule.status,
        gracePeriodApplied: schedule.gracePeriodApplied || false,
      };
    });

    return NextResponse.json({
      overduePayments: results,
      count: results.length,
    });
  } catch (error) {
    console.error("GET /api/repayment-schedule/overdue error:", error);
    return NextResponse.json(
      { error: "Failed to fetch overdue payments" },
      { status: 500 }
    );
  }
}
