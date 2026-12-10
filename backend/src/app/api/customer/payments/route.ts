import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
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

    // Get all payments for customer
    const payments = await Collection.find({ customerId: customer._id })
      .sort({ collectedAt: -1 })
      .populate("loanId", "loanId")
      .populate("employeeId", "fullName")
      .lean();

    const paymentHistory = payments.map((p) => ({
      id: p.receiptNumber,
      date: p.collectedAt ? new Date(p.collectedAt).toISOString().split('T')[0] : "-",
      amount: p.totalReceived,
      status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
      reference: `TXN-${p.receiptNumber.replace('RCP-', '')}`,
      loanId: p.loanId ? (p.loanId as any).loanId : "-",
      collectedBy: p.employeeId ? (p.employeeId as any).fullName : "System",
      method: "Cash",
    }));

    const totalPayments = paymentHistory.length;
    const totalPaid = payments.reduce((sum, p) => sum + p.totalReceived, 0);
    const lastPayment = paymentHistory.length > 0 ? paymentHistory[0] : null;

    const stats = {
      totalPayments,
      totalPaid,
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
