import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Expense } from "@/models/Expense";
import { AuditLog } from "@/models/AuditLog";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { loanId, disbursementDate, disbursementAmount } = body;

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

    // Update loan status to active
    loan.status = "active";
    (loan as unknown as Record<string, unknown>).disbursementDate = new Date(disbursementDate);
    await loan.save();

    const customer = loan.customerId as unknown as { fullName?: string } | undefined;

    // Create expense entry for loan disbursement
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

    // Generate repayment schedule starting from disbursement date
    const startDate = new Date(disbursementDate);
    const schedule = [];
    
    for (let i = 1; i <= loan.durationDays; i++) {
      const dueDate = new Date(startDate);
      dueDate.setDate(dueDate.getDate() + i); // Next day is first installment
      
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
