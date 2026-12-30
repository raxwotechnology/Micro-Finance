import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { slDay } from "@/utils/dates";
import { loadAssessedSchedules, resolveLoanId } from "@/utils/loanLedger";
import {
  buildDueDates,
  round2,
  splitIntoInstallments,
  unpaidInstallment,
  unpaidLateInterest,
} from "@/utils/loanMath";

/**
 * Spreads the remaining balance over the unpaid installments plus `extendDays`
 * more days, starting tomorrow. No extra interest is added. Late interest that is
 * already due moves to the first new installment.
 */
export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const { loanId, extendDays, reason } = await req.json();
    const days = Number(extendDays);
    if (!loanId || !Number.isInteger(days) || days < 1 || days > 365) {
      return NextResponse.json(
        { error: "loanId and extendDays (1 to 365) are required" },
        { status: 400 }
      );
    }
    if (!reason || !String(reason).trim()) {
      return NextResponse.json({ error: "Reason is required" }, { status: 400 });
    }

    await connectDB();
    const id = await resolveLoanId(String(loanId).trim());
    const loan = id ? await Loan.findById(id) : null;
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }
    if (!["active", "overdue"].includes(loan.status) || loan.remainingBalance <= 0) {
      return NextResponse.json(
        { error: "Only active or overdue loans can be rescheduled" },
        { status: 400 }
      );
    }

    const { schedules, holidayCtx } = await loadAssessedSchedules(loan);
    const open = schedules.filter((s) => unpaidInstallment(s) > 0);
    const lateInterestDue = round2(
      open.reduce((sum, s) => sum + unpaidLateInterest(s), 0)
    );
    const previousInstallment = loan.dailyInstallment;
    const count = open.length + days;
    const amounts = splitIntoInstallments(loan.remainingBalance, count);
    const dueDates = buildDueDates(slDay(), count, holidayCtx, true);

    loan.dailyInstallment = amounts[0];
    loan.durationDays = loan.durationDays + days;
    loan.status = "active";
    await loan.save();

    // Part-paid installments are closed at what was paid; the rest are replaced
    const closed = open.filter((s) => s.paidAmount > 0);
    for (const schedule of closed) {
      schedule.amount = schedule.paidAmount;
      schedule.lateInterestAmount = schedule.lateInterestPaid || 0;
      schedule.lateInterestWaived = 0;
      schedule.totalOutstanding = 0;
      schedule.status = "paid";
      await schedule.save();
    }
    await RepaymentSchedule.deleteMany({
      _id: { $in: open.filter((s) => !(s.paidAmount > 0)).map((s) => s._id) },
    });
    const last = await RepaymentSchedule.findOne({ loanId: loan._id })
      .sort({ installmentNumber: -1 })
      .lean();
    const firstNumber = (last?.installmentNumber || 0) + 1;
    await RepaymentSchedule.insertMany(
      amounts.map((amount, index) => ({
        loanId: loan._id,
        installmentNumber: firstNumber + index,
        dueDate: dueDates[index],
        amount,
        paidAmount: 0,
        status: "pending" as const,
        lateInterestAmount: index === 0 ? lateInterestDue : 0,
        totalOutstanding: round2(amount + (index === 0 ? lateInterestDue : 0)),
      }))
    );

    await AuditLog.create({
      action: "RESCHEDULE_LOAN",
      entityType: "Loan",
      entityId: loan.loanId,
      previousValue: `${open.length} installments of Rs. ${previousInstallment}`,
      newValue: `${count} installments of Rs. ${amounts[0]}`,
      performedBy: admin.name || "Admin",
      remarks: `Extended by ${days} days · ${String(reason).trim()}`,
    });

    return NextResponse.json({
      loan,
      installments: count,
      firstDueDate: dueDates[0],
      lastDueDate: dueDates[count - 1],
      lateInterestDue,
    });
  } catch (error) {
    console.error("POST /api/loans/reschedule error:", error);
    return NextResponse.json(
      { error: "Failed to reschedule loan" },
      { status: 500 }
    );
  }
}
