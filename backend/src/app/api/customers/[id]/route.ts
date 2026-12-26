import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { requireAuth } from "@/utils/auth";
import { slDateKey } from "@/utils/dates";
import { DISBURSED_LOAN_STATUSES, getArrearsByLoan } from "@/utils/loanLedger";
import { round2 } from "@/utils/loanMath";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Login required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    await connectDB();

    // Try to find by customerId first, then by _id
    let customer = await Customer.findOne({ customerId: id }).populate(
      "assignedEmployeeId",
      "name email phone"
    );

    if (!customer && mongoose.Types.ObjectId.isValid(id)) {
      // If not found by customerId, try by _id
      customer = await Customer.findById(id).populate(
        "assignedEmployeeId",
        "name email phone"
      );
    }

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const loans = await Loan.find({ customerId: customer._id })
      .populate("loanProductId", "name durationDays")
      .sort({ createdAt: -1 });

    const loanIds = loans.map((l) => l._id);

    const collections = await Collection.find({
      $or: [
        { customerId: customer._id },
        ...(loanIds.length > 0 ? [{ loanId: { $in: loanIds } }] : []),
      ],
    })
      .populate("loanId", "loanId dailyInstallment principalAmount approvedAmount dailyInterestRate totalInterestAmount remainingBalance totalPayable")
      .populate("employeeId", "name")
      .sort({ collectedAt: -1 });

    const arrears = [...(await getArrearsByLoan(loans)).values()];
    const arrearsCount = arrears.reduce((sum, a) => sum + a.overdueCount, 0);
    const arrearsAmount = round2(arrears.reduce((sum, a) => sum + a.totalArrears, 0));

    // Applications that were never paid out are not money the customer owes
    const disbursedLoans = loans.filter((l) =>
      (DISBURSED_LOAN_STATUSES as readonly string[]).includes(l.status)
    );
    const totalLoanAmount = disbursedLoans.reduce(
      (sum, l) => sum + (l.approvedAmount || l.principalAmount),
      0
    );
    const outstandingBalance = round2(
      disbursedLoans.reduce((sum, l) => sum + l.remainingBalance, 0)
    );
    const totalPaid = round2(collections.reduce(
      (sum, c) => sum + (c.totalReceived || c.amountPaid || 0),
      0
    ));
    const lastPayment = collections[0];
    const lastPaymentDate = lastPayment?.collectedAt
      ? slDateKey(lastPayment.collectedAt)
      : "-";
    const lastPaymentAmount = lastPayment
      ? lastPayment.totalReceived || lastPayment.amountPaid || 0
      : 0;

    return NextResponse.json({
      customer,
      loans,
      collections,
      summary: {
        totalLoans: loans.length,
        activeLoans: loans.filter((l) => ["active", "overdue"].includes(l.status))
          .length,
        totalLoanAmount,
        outstandingBalance,
        totalPaid,
        lastPaymentDate,
        lastPaymentAmount,
        arrearsCount,
        arrearsAmount,
        totalArrears: arrearsAmount,
      },
    });
  } catch (error) {
    console.error("GET /api/customers/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer profile" },
      { status: 500 }
    );
  }
}
