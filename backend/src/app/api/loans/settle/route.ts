import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { createWithCode } from "@/utils/codes";
import { round2 } from "@/utils/loanMath";

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const { loanId, discountAmount, finalPaymentAmount, approvedBy } = body;

    if (!loanId) {
      return NextResponse.json(
        { error: "loanId is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const loan = await Loan.findById(loanId);
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    if (!["active", "overdue"].includes(loan.status)) {
      return NextResponse.json(
        { error: `A loan that is ${loan.status} cannot be settled` },
        { status: 400 }
      );
    }

    const balance = loan.remainingBalance;
    const previousStatus = loan.status;
    const discount = round2(Number(discountAmount || 0));
    if (!Number.isFinite(discount) || discount < 0 || discount > balance) {
      return NextResponse.json(
        { error: `Discount must be between 0 and Rs. ${balance.toLocaleString()}` },
        { status: 400 }
      );
    }
    const paid = round2(balance - discount);
    if (
      finalPaymentAmount !== undefined &&
      Math.abs(Number(finalPaymentAmount) - paid) > 0.01
    ) {
      return NextResponse.json(
        {
          error: `The balance has changed. The final payment is now Rs. ${paid.toLocaleString()}. Please refresh and try again.`,
        },
        { status: 409 }
      );
    }

    loan.remainingBalance = 0;
    loan.status = "completed";
    loan.markModified("remainingBalance");
    await loan.save();

    // Close the remaining installments, otherwise they keep showing as arrears
    await RepaymentSchedule.updateMany(
      { loanId: loan._id, status: { $ne: "paid" } },
      [
        {
          $set: {
            status: "paid",
            paidAmount: "$amount",
            totalOutstanding: 0,
            lateInterestWaived: {
              $max: [
                0,
                {
                  $subtract: [
                    { $ifNull: ["$lateInterestAmount", 0] },
                    { $ifNull: ["$lateInterestPaid", 0] },
                  ],
                },
              ],
            },
          },
        },
      ],
      { updatePipeline: true }
    );

    const collection = await createWithCode(Collection, "receiptNumber", "STL", 6, {
      loanId: loan._id,
      customerId: loan.customerId,
      employeeId: loan.assignedEmployeeId,
      amountPaid: paid,
      principalPaid: paid,
      documentChargeAmount: 0,
      totalReceived: paid,
      balanceAfter: 0,
      paymentMethod: "cash",
      status: "paid",
      notes: discount > 0 ? `Settlement discount Rs. ${discount}` : undefined,
    });
    const receiptNumber = collection.receiptNumber;

    await AuditLog.create({
      action: "SETTLE_LOAN",
      entityType: "Loan",
      entityId: loan.loanId,
      previousValue: previousStatus,
      newValue: "completed",
      performedBy: approvedBy || "Admin",
      remarks: `Settled with Rs. ${paid} (Discount: Rs. ${discount}) · Receipt ${receiptNumber}`,
    });

    return NextResponse.json({ loan, collection });
  } catch (error) {
    console.error("POST /api/loans/settle error:", error);
    return NextResponse.json(
      { error: "Failed to settle loan" },
      { status: 500 }
    );
  }
}
