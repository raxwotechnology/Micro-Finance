import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Expense } from "@/models/Expense";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { getHolidayContext } from "@/utils/holidays";
import { debitBankAccount } from "@/utils/bank";
import {
  buildDueDates,
  computeLoanTerms,
  round2,
  splitIntoInstallments,
} from "@/utils/loanMath";

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const { loanId, disbursementDate, disbursementAmount, paymentMethod = "cash", bankAccountId } = body;

    if (!loanId) {
      return NextResponse.json(
        { error: "loanId is required" },
        { status: 400 }
      );
    }

    if (!disbursementDate) {
      return NextResponse.json(
        { error: "disbursementDate is required" },
        { status: 400 }
      );
    }

    const disbursedOn = new Date(disbursementDate);
    if (Number.isNaN(disbursedOn.getTime())) {
      return NextResponse.json(
        { error: "disbursementDate is not a valid date" },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = mongoose.Types.ObjectId.isValid(loanId)
      ? await Loan.findById(loanId).populate("customerId", "fullName")
      : null;
    if (!existing) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }
    const previousStatus = existing.status;
    if (previousStatus !== "approved" && previousStatus !== "pending") {
      return NextResponse.json(
        { error: "Loan must be approved or pending to disburse" },
        { status: 400 }
      );
    }

    const plannedAmount = existing.approvedAmount || existing.principalAmount;
    const amount = round2(Number(disbursementAmount || plannedAmount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Disbursement amount must be greater than 0" },
        { status: 400 }
      );
    }
    if (paymentMethod === "bank" && !mongoose.Types.ObjectId.isValid(bankAccountId)) {
      return NextResponse.json(
        { error: "bankAccountId is required for bank disbursement" },
        { status: 400 }
      );
    }

    // Interest and installments always follow the amount that is really paid out
    const terms =
      amount !== plannedAmount
        ? computeLoanTerms(amount, existing.monthlyInterestRate, existing.durationDays)
        : {
            totalInterestAmount: existing.totalInterestAmount,
            totalPayable: existing.totalPayable,
            dailyInstallment: existing.dailyInstallment,
          };

    // Claim the loan in one step so that a double click cannot pay it out twice
    const loan = await Loan.findOneAndUpdate(
      { _id: existing._id, status: previousStatus },
      {
        ...terms,
        remainingBalance: terms.totalPayable,
        approvedAmount: amount,
        ...(previousStatus === "pending"
          ? { approvedBy: admin.name || "Admin", approvedAt: new Date() }
          : {}),
        status: "active",
        disbursementDate: disbursedOn,
      },
      { new: true }
    );
    if (!loan) {
      return NextResponse.json(
        { error: "This loan has just been disbursed" },
        { status: 409 }
      );
    }

    const customerName =
      (existing.customerId as unknown as { fullName?: string })?.fullName ||
      "Customer";

    if (paymentMethod === "bank") {
      const debit = await debitBankAccount({
        bankAccountId,
        amount,
        type: "loan_disbursement",
        description: `Loan Disbursement - ${loan.loanId}`,
        reference: loan.loanId,
      });
      if (debit.error) {
        // Money did not leave the bank, so put the loan back as it was
        await Loan.updateOne(
          { _id: loan._id },
          {
            $set: {
              status: previousStatus,
              totalInterestAmount: existing.totalInterestAmount,
              totalPayable: existing.totalPayable,
              dailyInstallment: existing.dailyInstallment,
              remainingBalance: existing.remainingBalance,
              ...(existing.approvedAmount
                ? { approvedAmount: existing.approvedAmount }
                : {}),
            },
            $unset: {
              disbursementDate: 1,
              ...(existing.approvedAmount ? {} : { approvedAmount: 1 }),
              ...(previousStatus === "pending"
                ? { approvedBy: 1, approvedAt: 1 }
                : {}),
            },
          }
        );
        return NextResponse.json({ error: debit.error }, { status: debit.status });
      }
    } else {
      // Cash leaves the cashbook
      await Expense.create({
        description: `Loan Disbursement - ${loan.loanId} (${customerName})`,
        category: "loan_disbursement",
        amount,
        date: disbursedOn,
        status: "approved",
        paymentMethod: "cash",
        reference: loan.loanId,
      });
    }

    // One installment per day starting on the disbursement date, skipping holidays if enabled
    const holidayCtx = await getHolidayContext();
    const dueDates = buildDueDates(disbursedOn, loan.durationDays, holidayCtx, true);
    const schedule = splitIntoInstallments(
      loan.totalPayable,
      loan.durationDays
    ).map((installment, index) => ({
      loanId: loan._id,
      installmentNumber: index + 1,
      dueDate: dueDates[index],
      amount: installment,
      paidAmount: 0,
      status: "pending" as const,
      totalOutstanding: installment,
    }));

    await RepaymentSchedule.deleteMany({ loanId: loan._id });
    await RepaymentSchedule.insertMany(schedule);

    // Log the action
    await AuditLog.create({
      action: "DISBURSE_LOAN",
      entityType: "Loan",
      entityId: loan.loanId,
      previousValue: previousStatus,
      newValue: "active",
      performedBy: admin.name || "Admin",
      remarks: `Loan disbursed on ${disbursementDate} · ${schedule.length} installments scheduled · Rs. ${amount.toLocaleString()}`,
    });

    return NextResponse.json({ 
      loan, 
      scheduleCount: schedule.length,
      message: "Loan disbursed successfully and repayment schedule created" 
    });
  } catch (error) {
    console.error("POST /api/loans/disburse error:", error);
    return NextResponse.json(
      { error: "Failed to disburse loan" },
      { status: 500 }
    );
  }
}
