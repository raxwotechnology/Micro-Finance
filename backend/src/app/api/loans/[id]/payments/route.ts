import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!requireAuth(req, ["admin", "employee", "customer"])) return authErrorResponse();
  try {
    await connectDB();
    const { id } = await context.params;

    const [loan, payments] = await Promise.all([
      Loan.findById(id).lean(),
      Collection.find({ loanId: id })
        .sort({ collectedAt: -1 })
        .populate("employeeId", "name employeeId")
        .lean(),
    ]);

    const loanPrincipal = Number(loan?.principalAmount || loan?.approvedAmount || 0);
    const dailyRate = Number(loan?.dailyInterestRate || 0);
    const dailyInst = Number(loan?.dailyInstallment || 0);
    const interestPerDay = Math.round(loanPrincipal * (dailyRate / 100) * 100) / 100;
    const capitalPerDay = Math.max(0, Math.round((dailyInst - interestPerDay) * 100) / 100);
    const capitalRatio = dailyInst > 0 ? capitalPerDay / dailyInst : 1;

    const paymentHistory = payments.map((p) => {
      const instPaid = Number(p.principalPaid || Math.max(0, (p.amountPaid || 0) - (p.lateInterestPaid || 0)));
      const capitalPaid = Math.round(instPaid * capitalRatio * 100) / 100;
      const normalInterestPaid = Math.max(0, Math.round((instPaid - capitalPaid) * 100) / 100);
      return {
        id: p.receiptNumber,
        receiptNumber: p.receiptNumber,
        date: p.collectedAt ? new Date(p.collectedAt).toISOString().split('T')[0] : "-",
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
        paymentMethod: p.paymentMethod || "Cash",
        method: p.paymentMethod || "Cash",
        status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
        reference: `TXN-${p.receiptNumber.replace('RCP-', '')}`,
        collectedBy: p.employeeId ? (p.employeeId as any).name : "System",
      };
    });

    return NextResponse.json({ payments: paymentHistory });
  } catch (error) {
    console.error("GET /api/loans/[id]/payments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payment history" },
      { status: 500 }
    );
  }
}
