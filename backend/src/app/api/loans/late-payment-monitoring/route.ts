import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { InterestSettings } from "@/models/InterestSettings";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { getHolidayContext, countWorkingDaysBetween } from "@/utils/holidays";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Fetch interest settings & holiday context
    const [existingSettings, holidayCtx] = await Promise.all([
      InterestSettings.findOne(),
      getHolidayContext(),
    ]);
    let settings = existingSettings;
    if (!settings) {
      settings = await InterestSettings.create({});
    }

    const gracePeriodDays = settings.gracePeriodDays || 0;

    // Get all overdue/partial repayment schedules
    const overdueSchedules = await RepaymentSchedule.find({
      status: { $in: ["pending", "partial", "missed"] },
    }).populate("loanId");

    // Get unique overdue loan IDs
    const overdueLoanIds = [
      ...new Set(
        overdueSchedules
          .filter((s) => s.loanId)
          .map((s) => s.loanId._id.toString())
      ),
    ];

    // Fetch overdue loans
    const overdueLoans = await Loan.find({
      _id: { $in: overdueLoanIds },
      status: { $in: ["active", "overdue"] },
    }).populate("customerId", "customerId fullName phone");

    // Calculate statistics
    let totalOverdueAmount = 0;
    let totalLateInterestAmount = 0;
    let totalOutstanding = 0;
    let missedInstallmentsCount = 0;
    let customersWithinGracePeriod = 0;
    let customersExceedingGracePeriod = 0;

    const loanDetails: any[] = [];
    const installmentDetails: any[] = [];

    for (const schedule of overdueSchedules) {
      const dueDate = new Date(schedule.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      const loanGracePeriodDays =
        (schedule.loanId as any)?.gracePeriodDays ?? gracePeriodDays;
      const gracePeriodEndDate = new Date(dueDate);
      gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + loanGracePeriodDays);

      const overdueAmount = Math.max(0, schedule.amount - schedule.paidAmount);
      const lateInterestAmount = schedule.lateInterestAmount || 0;
      const totalOutstandingAmount = schedule.totalOutstanding || (overdueAmount + lateInterestAmount);

      // Only count if due date has passed and at least 1 working day has elapsed
      const workingDaysSinceDue = countWorkingDaysBetween(dueDate, today, holidayCtx);
      const pastGrace = workingDaysSinceDue > loanGracePeriodDays;

      if (today > dueDate && workingDaysSinceDue > 0) {
        totalOverdueAmount += overdueAmount;
        totalLateInterestAmount += lateInterestAmount;
        totalOutstanding += totalOutstandingAmount;
        missedInstallmentsCount++;

        if (!pastGrace) {
          customersWithinGracePeriod++;
        } else {
          customersExceedingGracePeriod++;
        }

        installmentDetails.push({
          installmentId: schedule._id.toString(),
          loanId: schedule.loanId?._id?.toString(),
          installmentNumber: schedule.installmentNumber,
          dueDate: schedule.dueDate,
          gracePeriodEndDate,
          amount: schedule.amount,
          paidAmount: schedule.paidAmount,
          overdueAmount,
          overdueDays: schedule.overdueDays,
          lateInterestAmount,
          totalOutstanding: totalOutstandingAmount,
          status: schedule.status,
          withinGracePeriod: !pastGrace,
          pastGracePeriod: pastGrace,
        });
      }
    }

    // Calculate loan-level details
    for (const loan of overdueLoans) {
      const loanSchedules = overdueSchedules.filter(
        (s) => s.loanId?._id?.toString() === loan._id.toString()
      );

      let loanOverdueAmount = 0;
      let loanLateInterest = 0;
      let loanMissedCount = 0;
      let loanWithinGrace = false;
      let loanPastGrace = false;

      for (const schedule of loanSchedules) {
        const dueDate = new Date(schedule.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        if (today > dueDate) {
          loanOverdueAmount += Math.max(0, schedule.amount - schedule.paidAmount);
          loanLateInterest += schedule.lateInterestAmount || 0;
          loanMissedCount++;

          const gracePeriodEndDate = new Date(dueDate);
          gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + gracePeriodDays);

          if (today <= gracePeriodEndDate) {
            loanWithinGrace = true;
          } else {
            loanPastGrace = true;
          }
        }
      }

      if (loanMissedCount > 0) {
        const customer = loan.customerId as unknown as {
          fullName?: string;
          customerId?: string;
          phone?: string;
        } | undefined;
        loanDetails.push({
          loanId: loan.loanId,
          loanId_db: loan._id.toString(),
          customerName: customer?.fullName,
          customerId: customer?.customerId,
          customerPhone: customer?.phone,
          principalAmount: loan.principalAmount,
          remainingBalance: loan.remainingBalance,
          overdueAmount: loanOverdueAmount,
          lateInterestAmount: loanLateInterest,
          totalOutstanding: loanOverdueAmount + loanLateInterest,
          missedInstallments: loanMissedCount,
          withinGracePeriod: loanWithinGrace && !loanPastGrace,
          pastGracePeriod: loanPastGrace,
          status: loan.status,
        });
      }
    }

    // Sort loan details by total outstanding (descending)
    loanDetails.sort((a, b) => b.totalOutstanding - a.totalOutstanding);

    // Sort installment details by due date (ascending)
    installmentDetails.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    return NextResponse.json({
      summary: {
        totalOverdueLoans: overdueLoans.length,
        totalMissedInstallments: missedInstallmentsCount,
        customersWithinGracePeriod,
        customersExceedingGracePeriod,
        totalOverdueAmount,
        totalLateInterestAmount,
        totalOutstanding,
      },
      loanDetails,
      installmentDetails,
      settings: {
        gracePeriodDays,
        lateInterestEnabled: settings.lateInterestEnabled,
        lateInterestRate: settings.lateInterestRate,
        lateInterestCalculationType: settings.lateInterestCalculationType,
      },
    });
  } catch (error) {
    console.error("GET /api/loans/late-payment-monitoring error:", error);
    return NextResponse.json(
      { error: "Failed to fetch late payment monitoring data" },
      { status: 500 }
    );
  }
}
