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
    const body = await req.json();
    const { scheduleId } = body;

    await connectDB();
    const [settings, holidayCtx] = await Promise.all([
      InterestSettings.findOne(),
      getHolidayContext(),
    ]);

    if (!settings || !settings.lateInterestEnabled) {
      return NextResponse.json({
        message: "Late interest is disabled in settings",
        processed: 0,
      });
    }

    const graceDays = settings.gracePeriodDays || 0;
    const calculationType = settings.lateInterestCalculationType || "daily";
    const interestRate = settings.lateInterestRate || 2;
    const rateType = settings.lateInterestRateType || "percentage";
    const calculationBase = settings.lateInterestCalculationBase || "overdue_installment";
    const maxInterest = settings.maxLateInterestAmount || 5000;
    const compoundingMethod = settings.compoundingMethod || "simple";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let query: any = {
      status: { $in: ["pending", "partial", "missed"] },
      dueDate: { $lt: today },
    };

    if (scheduleId) {
      query._id = scheduleId;
    }

    const overdueSchedules = await RepaymentSchedule.find(query).populate("loanId");

    let processedCount = 0;
    const results: any[] = [];

    for (const schedule of overdueSchedules) {
      const loan = schedule.loanId as any;
      const unpaidAmount = Math.max(0, schedule.amount - schedule.paidAmount);

      if (unpaidAmount <= 0) {
        // Fully paid, skip
        continue;
      }

      if (loan && loan.lateInterestEnabled === false) {
        continue;
      }

      const loanGraceDays = loan?.gracePeriodDays ?? graceDays;
      const loanCalculationType = loan?.lateInterestCalculationType || calculationType;
      const loanInterestRate = loan?.lateInterestRate ?? interestRate;
      const loanCalculationBase = loan?.lateInterestCalculationBase || calculationBase;
      const loanCompoundingMethod = loan?.compoundingMethod || compoundingMethod;

      const dueDate = new Date(schedule.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      // Calculate overdue days excluding company holidays & weekly offs
      const daysSinceDue = countWorkingDaysBetween(dueDate, today, holidayCtx);

      const chargeableDays = Math.max(0, daysSinceDue - loanGraceDays);

      if (chargeableDays <= 0) {
        // Still within grace period
        schedule.gracePeriodApplied = true;
        schedule.overdueDays = 0;
        schedule.totalOutstanding = unpaidAmount;
        await schedule.save();
        continue;
      }

      schedule.gracePeriodApplied = false;
      schedule.overdueDays = chargeableDays;

      // Determine base amount for calculation
      let baseAmount = unpaidAmount;
      if (loanCalculationBase === "outstanding_balance" && loan) {
        baseAmount = loan.remainingBalance || unpaidAmount;
      }

      // Calculate late interest based on calculation type
      let newLateInterest = 0;

      if (loanCalculationType === "daily") {
        if (rateType === "percentage") {
          // Daily percentage: Base × (Rate/100) × Days
          newLateInterest = baseAmount * (loanInterestRate / 100) * chargeableDays;
        } else {
          // Fixed daily penalty: Fixed Amount × Days
          newLateInterest = loanInterestRate * chargeableDays;
        }
      } else if (loanCalculationType === "weekly") {
        const weeksLate = Math.ceil(chargeableDays / 7);
        if (rateType === "percentage") {
          newLateInterest = baseAmount * (loanInterestRate / 100) * weeksLate;
        } else {
          newLateInterest = loanInterestRate * weeksLate;
        }
      } else if (loanCalculationType === "monthly") {
        const monthsLate = Math.ceil(chargeableDays / 30);
        if (rateType === "percentage") {
          newLateInterest = baseAmount * (loanInterestRate / 100) * monthsLate;
        } else {
          newLateInterest = loanInterestRate * monthsLate;
        }
      } else if (loanCalculationType === "one_time") {
        // One-time penalty only once per overdue installment
        if (schedule.lateInterestAmount === 0) {
          if (rateType === "percentage") {
            newLateInterest = baseAmount * (loanInterestRate / 100);
          } else {
            newLateInterest = loanInterestRate;
          }
        }
      }

      // Apply maximum cap
      if (maxInterest > 0 && newLateInterest > maxInterest) {
        newLateInterest = maxInterest;
      }

      // For simple interest, only calculate the difference from already charged
      if (loanCompoundingMethod === "simple") {
        newLateInterest = Math.max(0, newLateInterest - schedule.lateInterestPaid);
      }

      // Round to 2 decimal places
      newLateInterest = Math.round(newLateInterest * 100) / 100;

      // Update schedule
      schedule.lateInterestAmount = newLateInterest;
      schedule.lastLateInterestCalculatedDate = today;
      schedule.totalOutstanding = unpaidAmount + newLateInterest;

      await schedule.save();

      // Update loan status if it's overdue
      if (schedule.status === "missed" && loan && loan.status !== "overdue") {
        await Loan.findByIdAndUpdate(loan._id, { status: "overdue" });
      }

      processedCount++;
      results.push({
        scheduleId: schedule._id,
        loanId: schedule.loanId,
        installmentNumber: schedule.installmentNumber,
        overdueDays: chargeableDays,
        lateInterest: newLateInterest,
        totalOutstanding: schedule.totalOutstanding,
      });
    }

    return NextResponse.json({
      message: `Processed ${processedCount} overdue installment(s)`,
      processedCount,
      results,
    });
  } catch (error) {
    console.error("POST /api/repayment-schedule/calculate-late-interest error:", error);
    return NextResponse.json(
      { error: "Failed to calculate late interest" },
      { status: 500 }
    );
  }
}
