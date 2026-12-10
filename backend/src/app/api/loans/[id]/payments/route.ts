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
      .populate("employeeId", "fullName employeeId")
      .lean();

    const paymentHistory = payments.map((p) => ({
      _id: p._id?.toString(),
      receiptNumber: p.receiptNumber,
      date: p.collectedAt ? new Date(p.collectedAt).toISOString().split('T')[0] : "-",
      amountPaid: p.totalReceived,
      principal: p.principalPaid || 0,
      interest: p.interestAmount || 0,
      paymentMethod: p.paymentMethod || "Cash",
      status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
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
