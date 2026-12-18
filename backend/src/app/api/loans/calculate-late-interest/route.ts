import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { InterestSettings } from "@/models/InterestSettings";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { getHolidayContext, countWorkingDaysBetween } from "@/utils/holidays";

interface LateInterestCalculation {
  installmentId: string;
  installmentNumber: number;
  dueDate: Date;
  gracePeriodEndDate: Date;
  overdueDays: number;
  overdueAmount: number;
  lateInterestRate: number;
  lateInterestAmount: number;
  previousLateInterest: number;
  newLateInterest: number;
  totalLateInterest: number;
}

export async function POST(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const body = await req.json();
    const { loanId, forceRecalculate = false } = body;

    if (!loanId) {
      return NextResponse.json(
        { error: "loanId is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Fetch the loan
    const loan = await Loan.findById(loanId);
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    // Fetch interest settings & holiday context
    const [existingSettings, holidayCtx] = await Promise.all([
      InterestSettings.findOne(),
      getHolidayContext(),
    ]);
    let settings = existingSettings;
    if (!settings) {
      settings = await InterestSettings.create({});
    }

    const lateInterestEnabled = loan.lateInterestEnabled ?? settings.lateInterestEnabled;

    // If late interest is disabled, return early
    if (!lateInterestEnabled) {
      return NextResponse.json({
        message: "Late interest is disabled",
        calculations: [],
      });
    }

    const gracePeriodDays = loan.gracePeriodDays ?? settings.gracePeriodDays ?? 0;
    const lateInterestRate = loan.lateInterestRate ?? settings.lateInterestRate ?? 2;
    const lateInterestCalculationType =
      loan.lateInterestCalculationType || settings.lateInterestCalculationType || "monthly";
    const lateInterestCalculationBase =
      loan.lateInterestCalculationBase || settings.lateInterestCalculationBase || "overdue_installment";
    const compoundingMethod = loan.compoundingMethod || settings.compoundingMethod || "simple";

    // Fetch all repayment schedules for this loan
    const schedules = await RepaymentSchedule.find({ loanId }).sort({
      installmentNumber: 1,
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const calculations: LateInterestCalculation[] = [];
    let totalLateInterestAmount = 0;

    for (const schedule of schedules) {
      // Skip fully paid installments
      if (schedule.status === "paid") {
        continue;
      }

      const dueDate = new Date(schedule.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      // Calculate grace period end date
      const gracePeriodEndDate = new Date(dueDate);
      gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + gracePeriodDays);

      // Calculate overdue days excluding company holidays & weekly offs
      const workingDaysSinceDue = countWorkingDaysBetween(dueDate, today, holidayCtx);
      const overdueDays = Math.max(0, workingDaysSinceDue - gracePeriodDays);

      // Calculate overdue amount (remaining installment balance)
      const overdueAmount = Math.max(0, schedule.amount - schedule.paidAmount);

      // Calculate late interest
      let lateInterestAmount = 0;

      if (overdueDays > 0 && overdueAmount > 0) {
        // Calculation based on period type
        let periodDivider = 30; // Default for monthly
        if (lateInterestCalculationType === "daily") {
          periodDivider = 1;
        } else if (lateInterestCalculationType === "weekly") {
          periodDivider = 7;
        }

        // Calculate interest based on base
        const calculationBase = lateInterestCalculationBase === "outstanding_balance"
          ? loan.remainingBalance
          : overdueAmount;

        lateInterestAmount = Math.round(
          (calculationBase * (lateInterestRate / 100) * (overdueDays / periodDivider)) * 100
        ) / 100;

        // Apply max limit if set
        if (settings.maxLateInterestAmount && settings.maxLateInterestAmount > 0) {
          lateInterestAmount = Math.min(lateInterestAmount, settings.maxLateInterestAmount);
        }

        // For simple interest, only calculate new interest beyond what was already calculated
        if (compoundingMethod === "simple" && !forceRecalculate) {
          const previousLateInterest = schedule.lateInterestAmount || 0;
          lateInterestAmount = Math.max(0, lateInterestAmount - previousLateInterest);
        }
      }

      // Calculate total outstanding (overdue amount + total late interest)
      const totalLateInterest = (schedule.lateInterestAmount || 0) + lateInterestAmount;
      const totalOutstanding = overdueAmount + totalLateInterest;

      // Update the schedule
      if (overdueDays > 0) {
        schedule.overdueDays = overdueDays;
        schedule.lateInterestAmount = totalLateInterest;
        schedule.lastLateInterestCalculatedDate = new Date();
        schedule.gracePeriodApplied = today > gracePeriodEndDate;
        schedule.totalOutstanding = totalOutstanding;

        // Update status if overdue and not paid
        if (schedule.status === "pending" && today > dueDate) {
          schedule.status = "missed";
        }

        await schedule.save();
      }

      calculations.push({
        installmentId: schedule._id.toString(),
        installmentNumber: schedule.installmentNumber,
        dueDate,
        gracePeriodEndDate,
        overdueDays,
        overdueAmount,
        lateInterestRate,
        lateInterestAmount,
        previousLateInterest: schedule.lateInterestAmount || 0,
        newLateInterest: lateInterestAmount,
        totalLateInterest,
      });

      totalLateInterestAmount += totalLateInterest;
    }

    return NextResponse.json({
      message: "Late interest calculated successfully",
      calculations,
      totalLateInterestAmount,
      settings: {
        gracePeriodDays,
        lateInterestRate,
        lateInterestCalculationType,
        lateInterestCalculationBase,
        compoundingMethod,
      },
    });
  } catch (error) {
    console.error("POST /api/loans/calculate-late-interest error:", error);
    return NextResponse.json(
      { error: "Failed to calculate late interest" },
      { status: 500 }
    );
  }
}

// GET endpoint to get late interest status for a specific loan
export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const { searchParams } = new URL(req.url);
    const loanId = searchParams.get("loanId");

    if (!loanId) {
      return NextResponse.json(
        { error: "loanId is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const schedules = await RepaymentSchedule.find({ loanId }).sort({
      installmentNumber: 1,
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let settings = await InterestSettings.findOne();
    if (!settings) {
      settings = await InterestSettings.create({});
    }

    const gracePeriodDays = settings.gracePeriodDays || 0;

    const scheduleStatus = schedules.map((schedule) => {
      const dueDate = new Date(schedule.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      const gracePeriodEndDate = new Date(dueDate);
      gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + gracePeriodDays);

      let daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      let daysUntilGraceEnd = Math.ceil((gracePeriodEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      return {
        installmentId: schedule._id.toString(),
        installmentNumber: schedule.installmentNumber,
        dueDate: schedule.dueDate,
        amount: schedule.amount,
        paidAmount: schedule.paidAmount,
        status: schedule.status,
        overdueDays: schedule.overdueDays,
        lateInterestAmount: schedule.lateInterestAmount,
        lateInterestPaid: schedule.lateInterestPaid,
        gracePeriodApplied: schedule.gracePeriodApplied,
        totalOutstanding: schedule.totalOutstanding,
        daysUntilDue,
        daysUntilGraceEnd,
        withinGracePeriod: today > dueDate && today <= gracePeriodEndDate,
        pastGracePeriod: today > gracePeriodEndDate,
      };
    });

    return NextResponse.json({
      scheduleStatus,
      gracePeriodDays,
      lateInterestEnabled: settings.lateInterestEnabled,
    });
  } catch (error) {
    console.error("GET /api/loans/calculate-late-interest error:", error);
    return NextResponse.json(
      { error: "Failed to fetch late interest status" },
      { status: 500 }
    );
  }
}
