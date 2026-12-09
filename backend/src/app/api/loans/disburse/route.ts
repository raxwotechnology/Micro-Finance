import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Schedule } from "@/models/Schedule";
import { AuditLog } from "@/models/AuditLog";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { loanId, disbursementDate } = body;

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

    // Update loan status to active
    loan.status = "active";
    loan.disbursementDate = new Date(disbursementDate);
    await loan.save();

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
        principal: Math.round(loan.principalAmount / loan.durationDays),
        interest: Math.round((loan.dailyInstallment - (loan.principalAmount / loan.durationDays))),
        paidAmount: 0,
        status: "pending",
      });
    }

    // Save schedule to database
    await Schedule.insertMany(schedule);

    // Log the action
    await AuditLog.create({
      action: "DISBURSE_LOAN",
      entityType: "Loan",
      entityId: loan.loanId,
      previousValue: "pending",
      newValue: "active",
      performedBy: "Admin",
      remarks: `Loan disbursed on ${disbursementDate} · ${schedule.length} installments scheduled`,
    });

    return NextResponse.json({ 
      loan, 
      scheduleCount: schedule.length,
      message: "Loan disbursed successfully and schedule generated" 
    });
  } catch (error) {
    console.error("POST /api/loans/disburse error:", error);
    return NextResponse.json(
      { error: "Failed to disburse loan" },
      { status: 500 }
    );
  }
}
