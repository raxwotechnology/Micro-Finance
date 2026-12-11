import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;

    const payments = await Collection.find({ loanId: id })
      .sort({ collectedAt: -1 })
      .populate("employeeId", "name employeeId")
      .lean();

    const paymentHistory = payments.map((p) => ({
      id: p.receiptNumber,
      receiptNumber: p.receiptNumber,
      date: p.collectedAt ? new Date(p.collectedAt).toISOString().split('T')[0] : "-",
      amount: p.totalReceived,
      amountPaid: p.totalReceived,
      principal: p.principalPaid || 0,
      interest: p.lateInterestPaid || 0,
      principalPaid: p.principalPaid || 0,
      lateInterestPaid: p.lateInterestPaid || 0,
      documentChargeAmount: p.documentChargeAmount || 0,
      paymentMethod: p.paymentMethod || "Cash",
      method: p.paymentMethod || "Cash",
      status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
      reference: `TXN-${p.receiptNumber.replace('RCP-', '')}`,
      collectedBy: p.employeeId ? (p.employeeId as any).name : "System",
    }));

    return NextResponse.json({ payments: paymentHistory });
  } catch (error) {
    console.error("GET /api/loans/[id]/payments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payment history" },
      { status: 500 }
    );
  }
}
