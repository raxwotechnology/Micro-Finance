import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Expense } from "@/models/Expense";
import { BankAccount } from "@/models/BankAccount";
import { Transaction } from "@/models/Transaction";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { getHolidayContext, nextWorkingDay } from "@/utils/holidays";

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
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

    await connectDB();
    const loan = await Loan.findById(loanId);
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    if (loan.status !== "pending") {
      return NextResponse.json(
        { error: "Loan must be in pending status to disburse" },
        { status: 400 }
      );
    }

    const amount = disbursementAmount || loan.approvedAmount || loan.principalAmount;

    if (paymentMethod === "bank") {
      if (!bankAccountId) {
        return NextResponse.json(
          { error: "bankAccountId is required for bank disbursement" },
          { status: 400 }
        );
      }
      const bankAccount = await BankAccount.findById(bankAccountId);
      if (!bankAccount) {
        return NextResponse.json(
          { error: "Bank account not found" },
          { status: 404 }
        );
      }
      if (bankAccount.currentBalance < amount) {
        return NextResponse.json(
          { error: `Insufficient balance in ${bankAccount.accountName} (Available: Rs. ${bankAccount.currentBalance.toLocaleString()})` },
          { status: 400 }
        );
      }
      bankAccount.currentBalance -= amount;
      await bankAccount.save();

      await Transaction.create({
        transactionId: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        bankAccountId: bankAccount._id,
        type: "loan_disbursement",
        amount,
        description: `Loan Disbursement - ${loan.loanId}`,
        reference: loan.loanId,
        balanceAfter: bankAccount.currentBalance,
        status: "posted",
      });
    }

    // Update loan status to active
    loan.status = "active";
    (loan as unknown as Record<string, unknown>).disbursementDate = new Date(disbursementDate);
    await loan.save();

    const customer = loan.customerId as unknown as { fullName?: string } | undefined;

    // Create cash expense entry only when disbursed via cash
    if (paymentMethod === "cash") {
      await Expense.create({
        title: `Loan Disbursement - ${loan.loanId}`,
        description: `Disbursed loan to customer for ${customer?.fullName || "Customer"}`,
        category: "loan_disbursement",
        amount: amount,
        date: new Date(disbursementDate),
        status: "approved",
        reference: loan.loanId,
        createdBy: "Admin",
      } as Record<string, unknown>);
    }

    // Generate repayment schedule starting from disbursement date (skipping holidays if enabled)
    const holidayCtx = await getHolidayContext();
    const cursor = new Date(disbursementDate);
    cursor.setHours(0, 0, 0, 0);
    const schedule = [];

    for (let i = 1; i <= loan.durationDays; i++) {
      cursor.setDate(cursor.getDate() + 1); // Next day is first installment
      const dueDate = holidayCtx.autoShiftSchedulesOnDisburse
        ? nextWorkingDay(cursor, holidayCtx)
        : new Date(cursor);
      cursor.setTime(dueDate.getTime());

      schedule.push({
        loanId: loan._id,
        installmentNumber: i,
        dueDate: dueDate,
        amount: loan.dailyInstallment,
        paidAmount: 0,
        status: "pending",
      });
    }

    await RepaymentSchedule.deleteMany({ loanId: loan._id });
    await RepaymentSchedule.insertMany(schedule);

    // Log the action
    await AuditLog.create({
      action: "DISBURSE_LOAN",
      entityType: "Loan",
      entityId: loan.loanId,
      previousValue: "pending",
      newValue: "active",
      performedBy: "Admin",
      remarks: `Loan disbursed on ${disbursementDate} · ${schedule.length} installments scheduled · Rs. ${amount.toLocaleString()}`,
    });

    return NextResponse.json({ 
      loan, 
      scheduleCount: schedule.length,
      message: "Loan disbursed successfully, expense created, and schedule generated" 
    });
  } catch (error) {
    console.error("POST /api/loans/disburse error:", error);
    return NextResponse.json(
      { error: "Failed to disburse loan" },
      { status: 500 }
    );
  }
}
