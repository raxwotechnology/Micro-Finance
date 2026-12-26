import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Customer } from "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDateKey, slDay } from "@/utils/dates";
import { DISBURSED_LOAN_STATUSES, OPEN_LOAN_STATUSES } from "@/utils/loanLedger";
import {
  installmentPartOf,
  round2,
  splitCapitalAndInterest,
  unpaidInstallment,
} from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) {
    return authErrorResponse();
  }

  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get("customerId");

    if (!customerId) {
      return NextResponse.json(
        { error: "Customer ID is required" },
        { status: 400 }
      );
    }

    // If customer role, verify they can only access their own data
    if (auth.role === "customer") {
      // Find customer by userId (from token)
      const customer = await Customer.findOne({ userId: auth.userId });
      if (!customer || customer.customerId !== customerId) {
        return NextResponse.json(
          { error: "Unauthorized access" },
          { status: 403 }
        );
      }
    }

    // Find customer
    const customer = await Customer.findOne({ customerId });
    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Get customer's loans
    const loans = await Loan.find({ customerId: customer._id });
    const disbursedLoans = loans.filter((l) =>
      (DISBURSED_LOAN_STATUSES as readonly string[]).includes(l.status)
    );
    const activeLoans = loans.filter((l) =>
      (OPEN_LOAN_STATUSES as readonly string[]).includes(l.status)
    );
    const totalOutstanding = round2(
      activeLoans.reduce((sum, l) => sum + l.remainingBalance, 0)
    );
    const totalBorrowed = round2(
      disbursedLoans.reduce((sum, l) => sum + (l.approvedAmount || l.principalAmount), 0)
    );
    const totalPayable = round2(
      disbursedLoans.reduce((sum, l) => sum + l.totalPayable, 0)
    );
    const totalRepaid = round2(
      disbursedLoans.reduce((sum, l) => sum + (l.totalPayable - l.remainingBalance), 0)
    );

    // Next installments from the real repayment schedule
    const openInstallments = await RepaymentSchedule.find({
      loanId: { $in: activeLoans.map((l) => l._id) },
      status: { $in: ["pending", "partial", "missed"] },
    })
      .sort({ dueDate: 1, installmentNumber: 1 })
      .limit(5)
      .lean();
    const nextInstallment = openInstallments[0]
      ? unpaidInstallment(openInstallments[0])
      : 0;
    const nextPaymentDate = openInstallments[0]
      ? slDateKey(openInstallments[0].dueDate)
      : "-";

    // Get recent payments
    const recentPayments = await Collection.find({ customerId: customer._id })
      .sort({ collectedAt: -1 })
      .limit(5)
      .populate("loanId", "loanId approvedAmount principalAmount totalInterestAmount")
      .populate("employeeId", "name employeeId")
      .lean();

    const paymentHistory = recentPayments.map((p) => ({
      id: p.receiptNumber,
      receiptNumber: p.receiptNumber,
      date: p.collectedAt ? slDateKey(p.collectedAt) : "-",
      amount: p.totalReceived,
      amountPaid: p.amountPaid,
      principal: splitCapitalAndInterest(p.loanId as any, installmentPartOf(p)).capital,
      interest: splitCapitalAndInterest(p.loanId as any, installmentPartOf(p)).interest,
      principalPaid: p.principalPaid || 0,
      lateInterestPaid: p.lateInterestPaid || 0,
      documentChargeAmount: p.documentChargeAmount || 0,
      status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
      reference: `TXN-${p.receiptNumber.replace('RCP-', '')}`,
      loanId: p.loanId ? (p.loanId as any).loanId : "-",
      collectedBy: p.employeeId ? (p.employeeId as any).name : "System",
      method: p.paymentMethod || "Cash",
      paymentMethod: p.paymentMethod || "Cash",
    }));

    const today = slDay();
    const upcomingPayments = openInstallments.map((s, idx) => ({
      no: idx + 1,
      dueDate: slDateKey(s.dueDate),
      amount: `Rs. ${unpaidInstallment(s).toLocaleString()}`,
      status: slDay(s.dueDate) < today ? "Overdue" : "Pending",
    }));

    const stats = {
      customer: {
        fullName: customer.fullName,
        customerId: customer.customerId,
        phone: customer.phone,
      },
      totalOutstanding,
      activeLoans: activeLoans.length,
      nextInstallment,
      nextPaymentDate,
      totalRepaid,
      totalBorrowed,
      totalPayable,
      paymentHistory,
      upcomingPayments,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/customer/dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer dashboard data" },
      { status: 500 }
    );
  }
}
