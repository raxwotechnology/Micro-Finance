import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { requireAuth } from "@/utils/auth";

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

    if (!customer) {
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
      .populate("loanId", "loanId dailyInstallment principalAmount approvedAmount dailyInterestRate remainingBalance totalPayable")
      .populate("employeeId", "name")
      .sort({ collectedAt: -1 });
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueSchedules = await RepaymentSchedule.find({
      loanId: { $in: loanIds },
      status: { $in: ["pending", "partial", "missed"] },
      dueDate: { $lt: today },
    });

    const arrearsAmount = overdueSchedules.reduce((sum, s) => {
      const remaining = Math.max(0, (s.amount || 0) - (s.paidAmount || 0));
      return sum + remaining + (s.lateInterestAmount || 0) - (s.lateInterestPaid || 0);
    }, 0);

    const totalLoanAmount = loans.reduce((sum, l) => sum + l.principalAmount, 0);
    const outstandingBalance = loans.reduce(
      (sum, l) => sum + l.remainingBalance,
      0
    );
    const totalPaid = collections.reduce(
      (sum, c) => sum + (c.totalReceived || c.amountPaid || 0),
      0
    );
    const lastPayment = collections[0];
    const lastPaymentDate = lastPayment?.collectedAt
      ? new Date(lastPayment.collectedAt).toISOString().split("T")[0]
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
        activeLoans: loans.filter((l) => l.status === "active").length,
        totalLoanAmount,
        outstandingBalance,
        totalPaid,
        lastPaymentDate,
        lastPaymentAmount,
        arrearsCount: overdueSchedules.length,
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
