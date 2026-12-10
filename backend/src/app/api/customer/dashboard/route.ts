import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { Customer } from "@/models/Customer";

export async function GET(req: NextRequest) {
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
    const activeLoans = loans.filter((l) => l.status === "active");
    const totalOutstanding = activeLoans.reduce((sum, l) => sum + l.remainingBalance, 0);
    const totalRepaid = loans.reduce((sum, l) => sum + (l.principalAmount - l.remainingBalance), 0);
    const totalBorrowed = loans.reduce((sum, l) => sum + l.principalAmount, 0);

    // Get next installment (from first active loan)
    const nextInstallment = activeLoans.length > 0 ? activeLoans[0].dailyInstallment : 0;
    const nextPaymentDate = activeLoans.length > 0 ? new Date().toISOString().split('T')[0] : "-";

    // Get recent payments
    const recentPayments = await Collection.find({ customerId: customer._id })
      .sort({ collectedAt: -1 })
      .limit(5)
      .populate("loanId", "loanId")
      .lean();

    const paymentHistory = recentPayments.map((p) => ({
      id: p.receiptNumber,
      date: p.collectedAt ? new Date(p.collectedAt).toISOString().split('T')[0] : "-",
      amount: p.totalReceived,
      status: p.status,
      loanId: p.loanId ? (p.loanId as any).loanId : "-",
    }));

    // Get upcoming payments (simplified - would use repayment schedule in real system)
    const upcomingPayments = activeLoans.slice(0, 5).map((l, idx) => ({
      no: idx + 1,
      dueDate: new Date().toISOString().split('T')[0],
      amount: `Rs. ${l.dailyInstallment.toLocaleString()}`,
      status: "Pending",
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
