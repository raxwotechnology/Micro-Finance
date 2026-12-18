import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { InterestSettings } from "@/models/InterestSettings";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { getHolidayContext, countWorkingDaysBetween } from "@/utils/holidays";

function getSriLankaHour(): number {
  const now = new Date();
  const slTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    hour: "numeric",
    hour12: false,
  }).format(now);
  return Number(slTime);
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return authErrorResponse();
  }

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const loanId = searchParams.get("loanId");

    const filter: Record<string, unknown> = {};
    if (loanId) filter.loanId = loanId;

    // Only apply employeeId filter if it's a valid ObjectId
    // Skip if it's a string like "EMP-001" for now
    if (employeeId && mongoose.Types.ObjectId.isValid(employeeId)) {
      filter.employeeId = employeeId;
    }

    const collections = await Collection.find(filter)
      .populate("customerId", "customerId fullName phone nic")
      .populate("loanId", "loanId dailyInstallment remainingBalance principalAmount approvedAmount dailyInterestRate totalPayable")
      .populate("employeeId", "name")
      .sort({ collectedAt: -1 });

    return NextResponse.json({ collections });
  } catch (error) {
    console.error("GET /api/collections error:", error);
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return authErrorResponse();
  }

  try {
    const body = await req.json();
    const { loanId, employeeId, amountPaid, paymentMethod, adminOverride, installmentDates, notes } = body;

    // Server-side 7:00 AM - 7:00 PM Sri Lanka Time restriction
    const currentHour = getSriLankaHour();
    if (!adminOverride && (currentHour < 7 || currentHour >= 19)) {
      return NextResponse.json(
        {
          error:
            "Daily collections are only allowed between 7:00 AM and 7:00 PM (Asia/Colombo).",
        },
        { status: 403 }
      );
    }

    if (!loanId || amountPaid === undefined) {
      return NextResponse.json(
        { error: "loanId and amountPaid are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const loan = await Loan.findById(loanId);
    if (!loan || loan.status !== "active") {
      return NextResponse.json(
        { error: "Active loan not found" },
        { status: 404 }
      );
    }

    const paid = Number(amountPaid);
    let documentChargeAmount = 0;

    // Apply document charge on first payment only (calculated on loan principal)
    if (!loan.documentChargePaid && loan.documentChargePercent > 0) {
      const docBaseAmount = loan.approvedAmount || loan.principalAmount || 0;
      documentChargeAmount =
        Math.round(((docBaseAmount * loan.documentChargePercent) / 100) * 100) / 100;
      loan.documentChargePaid = true;
    }

    // Calculate late interest on overdue installments before recording payment
    const [existingSettings, holidayCtx] = await Promise.all([
      InterestSettings.findOne(),
      getHolidayContext(),
    ]);
    let settings = existingSettings;
    if (!settings) {
      settings = await InterestSettings.create({});
    }

    const lateInterestEnabled = loan.lateInterestEnabled ?? settings.lateInterestEnabled;

    let totalLateInterestPaid = 0;
    let totalPrincipalPaid = 0;
    let paymentAllocation: any[] = [];

    if (lateInterestEnabled) {
      // Fetch all pending/partial/missed schedules for this loan
      const schedules = await RepaymentSchedule.find({
        loanId: loan._id,
        status: { $in: ["pending", "partial", "missed"] },
      }).sort({ installmentNumber: 1 });

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const gracePeriodDays = loan.gracePeriodDays ?? settings.gracePeriodDays ?? 0;
      const lateInterestRate = loan.lateInterestRate ?? settings.lateInterestRate ?? 2;
      const lateInterestCalculationType =
        loan.lateInterestCalculationType || settings.lateInterestCalculationType || "monthly";
      const lateInterestCalculationBase =
        loan.lateInterestCalculationBase || settings.lateInterestCalculationBase || "overdue_installment";
      const compoundingMethod = loan.compoundingMethod || settings.compoundingMethod || "simple";

      let remainingPayment = paid;

      // First, calculate and pay off late interest from overdue installments
      for (const schedule of schedules) {
        const dueDate = new Date(schedule.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        const gracePeriodEndDate = new Date(dueDate);
        gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + gracePeriodDays);

        // Calculate overdue days excluding company holidays & weekly offs
        const workingDaysSinceDue = countWorkingDaysBetween(dueDate, today, holidayCtx);
        const overdueDays = Math.max(0, workingDaysSinceDue - gracePeriodDays);

        // Calculate overdue amount
        const overdueAmount = Math.max(0, schedule.amount - schedule.paidAmount);

        // Calculate late interest
        let lateInterestAmount = 0;
        if (overdueDays > 0 && overdueAmount > 0) {
          let periodDivider = 30; // Default for monthly
          if (lateInterestCalculationType === "daily") {
            periodDivider = 1;
          } else if (lateInterestCalculationType === "weekly") {
            periodDivider = 7;
          }

          const calculationBase = lateInterestCalculationBase === "outstanding_balance"
            ? loan.remainingBalance
            : overdueAmount;

          lateInterestAmount = Math.round(
            (calculationBase * (lateInterestRate / 100) * (overdueDays / periodDivider)) * 100
          ) / 100;

          if (settings.maxLateInterestAmount && settings.maxLateInterestAmount > 0) {
            lateInterestAmount = Math.min(lateInterestAmount, settings.maxLateInterestAmount);
          }

          // For simple interest, only calculate new interest beyond what was already calculated
          if (compoundingMethod === "simple") {
            const previousLateInterest = schedule.lateInterestAmount || 0;
            lateInterestAmount = Math.max(0, lateInterestAmount - previousLateInterest);
          }
        }

        // Update schedule with new late interest
        if (overdueDays > 0) {
          schedule.overdueDays = overdueDays;
          schedule.lateInterestAmount = (schedule.lateInterestAmount || 0) + lateInterestAmount;
          schedule.lastLateInterestCalculatedDate = new Date();
          schedule.gracePeriodApplied = today > gracePeriodEndDate;
          schedule.totalOutstanding = overdueAmount + schedule.lateInterestAmount;

          if (schedule.status === "pending" && today > dueDate) {
            schedule.status = "missed";
          }
          await schedule.save();
        }

        // Allocate payment to late interest first
        const unpaidLateInterest = schedule.lateInterestAmount - (schedule.lateInterestPaid || 0);
        if (unpaidLateInterest > 0 && remainingPayment > 0) {
          const lateInterestPayment = Math.min(remainingPayment, unpaidLateInterest);
          schedule.lateInterestPaid = (schedule.lateInterestPaid || 0) + lateInterestPayment;
          remainingPayment -= lateInterestPayment;
          totalLateInterestPaid += lateInterestPayment;

          paymentAllocation.push({
            installmentNumber: schedule.installmentNumber,
            type: "late_interest",
            amount: lateInterestPayment,
          });

          await schedule.save();
        }
      }

      // Then, allocate remaining payment to installment amounts (oldest first)
      for (const schedule of schedules) {
        if (remainingPayment <= 0) break;

        const overdueAmount = Math.max(0, schedule.amount - schedule.paidAmount);
        if (overdueAmount > 0) {
          const installmentPayment = Math.min(remainingPayment, overdueAmount);
          schedule.paidAmount += installmentPayment;
          remainingPayment -= installmentPayment;
          totalPrincipalPaid += installmentPayment;

          // Update status
          if (schedule.paidAmount >= schedule.amount) {
            schedule.status = "paid";
          } else if (schedule.paidAmount > 0) {
            schedule.status = "partial";
          }

          // Recalculate total outstanding
          schedule.totalOutstanding = Math.max(0, schedule.amount - schedule.paidAmount) + (schedule.lateInterestAmount - (schedule.lateInterestPaid || 0));

          paymentAllocation.push({
            installmentNumber: schedule.installmentNumber,
            type: "principal",
            amount: installmentPayment,
          });

          await schedule.save();
        }
      }
    } else {
      // When late interest is disabled, still allocate payment to schedules
      const schedules = await RepaymentSchedule.find({
        loanId: loan._id,
        status: { $in: ["pending", "partial", "missed"] },
      }).sort({ installmentNumber: 1 });

      let remainingPayment = paid;

      for (const schedule of schedules) {
        if (remainingPayment <= 0) break;

        const overdueAmount = Math.max(0, schedule.amount - schedule.paidAmount);
        if (overdueAmount > 0) {
          const installmentPayment = Math.min(remainingPayment, overdueAmount);
          schedule.paidAmount += installmentPayment;
          remainingPayment -= installmentPayment;
          totalPrincipalPaid += installmentPayment;

          // Update status
          if (schedule.paidAmount >= schedule.amount) {
            schedule.status = "paid";
          } else if (schedule.paidAmount > 0) {
            schedule.status = "partial";
          }

          // Recalculate total outstanding
          schedule.totalOutstanding = Math.max(0, schedule.amount - schedule.paidAmount);

          paymentAllocation.push({
            installmentNumber: schedule.installmentNumber,
            type: "principal",
            amount: installmentPayment,
          });

          await schedule.save();
        }
      }
    }

    const totalReceived = Math.round((paid + documentChargeAmount) * 100) / 100;
    const status =
      paid === 0
        ? "missed"
        : paid < loan.dailyInstallment
        ? "partial"
        : "paid";

    // Update loan remaining balance based on principal paid
    loan.remainingBalance = Math.max(
      0,
      Math.round((loan.remainingBalance - totalPrincipalPaid) * 100) / 100
    );
    if (loan.remainingBalance === 0) {
      loan.status = "completed";
    }
    await loan.save();

    const count = await Collection.countDocuments();
    const receiptNumber = `RCP-${String(count + 1).padStart(6, "0")}`;

    const collection = await Collection.create({
      receiptNumber,
      loanId: loan._id,
      customerId: loan.customerId,
      employeeId: employeeId || loan.assignedEmployeeId,
      amountPaid: paid,
      principalPaid: totalPrincipalPaid,
      lateInterestPaid: totalLateInterestPaid,
      documentChargeAmount,
      totalReceived,
      paymentMethod: paymentMethod || "cash",
      status,
      paymentAllocation,
      installmentDates,
      notes,
    });

    return NextResponse.json({ collection, loan, paymentAllocation }, { status: 201 });
  } catch (error) {
    console.error("POST /api/collections error:", error);
    return NextResponse.json(
      { error: "Failed to record collection" },
      { status: 500 }
    );
  }
}
