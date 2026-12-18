import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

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

    const paid = Number(finalPaymentAmount ?? loan.remainingBalance);
    const discount = Number(discountAmount || 0);

    loan.remainingBalance = 0;
    loan.status = "completed";
    await loan.save();

    const count = await Collection.countDocuments();
    const receiptNumber = `STL-${String(count + 1).padStart(6, "0")}`;

    const collection = await Collection.create({
      receiptNumber,
      loanId: loan._id,
      customerId: loan.customerId,
      employeeId: loan.assignedEmployeeId,
      amountPaid: paid,
      documentChargeAmount: 0,
      totalReceived: paid,
      paymentMethod: "cash",
      status: "paid",
    });

    await AuditLog.create({
      action: "SETTLE_LOAN",
      entityType: "Loan",
      entityId: loan.loanId,
      previousValue: "active",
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
