import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDateKey } from "@/utils/dates";
import { DISBURSED_LOAN_STATUSES } from "@/utils/loanLedger";
import { installmentPartOf, round2, splitCapitalAndInterest } from "@/utils/loanMath";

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

    // Get customer's loans for loan summary
    const loans = await Loan.find({
      customerId: customer._id,
      status: { $in: DISBURSED_LOAN_STATUSES },
    });
    const totalBorrowed = loans.reduce((sum, l) => sum + (l.approvedAmount || l.principalAmount), 0);

    // Get all payments for customer
    const payments = await Collection.find({ customerId: customer._id })
      .sort({ collectedAt: -1 })
      .populate("loanId", "loanId principalAmount approvedAmount dailyInterestRate totalInterestAmount dailyInstallment remainingBalance totalPayable")
      .populate("employeeId", "name employeeId")
      .lean();

    const paymentHistory = payments.map((p) => {
      const loan = p.loanId as any;
      const loanPrincipal = Number(loan?.approvedAmount || loan?.principalAmount || 0);
      const { capital: capitalPaid, interest: normalInterestPaid } =
        splitCapitalAndInterest(loan, installmentPartOf(p));

      return {
        id: p.receiptNumber,
        receiptNumber: p.receiptNumber,
        date: p.collectedAt ? slDateKey(p.collectedAt) : "-",
        amount: p.totalReceived,
        amountPaid: p.amountPaid,
        totalReceived: p.totalReceived,
        principal: capitalPaid,
        interest: normalInterestPaid,
        capitalPaid,
        normalInterestPaid,
        principalPaid: p.principalPaid || 0,
        lateInterestPaid: p.lateInterestPaid || 0,
        documentChargeAmount: p.documentChargeAmount || 0,
        status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
        reference: `TXN-${p.receiptNumber.replace('RCP-', '')}`,
        loanId: loan ? loan.loanId : "-",
        loanAmount: loanPrincipal,
        totalPayable: Number(loan?.totalPayable || loanPrincipal),
        forwardBalance: Number(loan?.remainingBalance || 0),
        customerName: customer.fullName,
        customerId: customer.customerId,
        customerPhone: customer.phone,
        collectedBy: p.employeeId ? (p.employeeId as any).name : "System",
        method: p.paymentMethod || "Cash",
        paymentMethod: p.paymentMethod || "Cash",
      };
    });

    const totalPayments = paymentHistory.length;
    const totalPaid = round2(
      payments.reduce((sum, p) => sum + p.totalReceived, 0)
    );
    const lastPayment = paymentHistory.length > 0 ? paymentHistory[0] : null;

    const outstanding = round2(
      loans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0)
    );

    const stats = {
      totalPayments,
      totalPaid,
      totalBorrowed,
      outstanding,
      lastPayment,
      paymentHistory,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/customer/payments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer payments" },
      { status: 500 }
    );
  }
}
