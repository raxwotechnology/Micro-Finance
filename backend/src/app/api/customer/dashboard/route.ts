import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Customer } from "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDateKey, slDay } from "@/utils/dates";
import { DISBURSED_LOAN_STATUSES, OPEN_LOAN_STATUSES, getSchedulesByLoan } from "@/utils/loanLedger";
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

    // Assessed schedules for active loans (includes overdue + today's due + late interest)
    const todayKey = slDateKey();
    const schedulesByLoan = await getSchedulesByLoan(activeLoans);
    const allOpenSchedules = activeLoans
      .flatMap((l) => schedulesByLoan.get(String(l._id)) || [])
      .filter((s) => s.status !== "paid" && (s.unpaidAmount > 0 || s.lateInterestDue > 0))
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    const dueUpToToday = allOpenSchedules.filter(
      (s) => slDateKey(s.dueDate) <= todayKey
    );
    const nextInstallment =
      dueUpToToday.length > 0
        ? round2(
            dueUpToToday.reduce(
              (sum, s) => sum + (s.unpaidAmount || 0) + (s.lateInterestDue || 0),
              0
            )
          )
        : allOpenSchedules[0]
          ? round2((allOpenSchedules[0].unpaidAmount || 0) + (allOpenSchedules[0].lateInterestDue || 0))
          : 0;
    const nextPaymentDate = allOpenSchedules[0]
      ? slDateKey(allOpenSchedules[0].dueDate)
      : "-";
    const openInstallments = allOpenSchedules.slice(0, 5);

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
      amount: `Rs. ${round2((s.unpaidAmount || 0) + (s.lateInterestDue || 0)).toLocaleString()}`,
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
