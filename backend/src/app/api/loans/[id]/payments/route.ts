import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDateKey } from "@/utils/dates";
import { canViewLoan, resolveLoanId } from "@/utils/loanLedger";
import { installmentPartOf, splitCapitalAndInterest } from "@/utils/loanMath";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) return authErrorResponse();
  try {
    await connectDB();
    const { id } = await context.params;

    const loanId = await resolveLoanId(id);
    const loan = loanId ? await Loan.findById(loanId).lean() : null;
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }
    if (!(await canViewLoan(auth, loan))) {
      return authErrorResponse("Unauthorized access", 403);
    }

    const payments = await Collection.find({ loanId: loan._id })
      .sort({ collectedAt: -1 })
      .populate("employeeId", "name employeeId")
      .lean();

    const paymentHistory = payments.map((p) => {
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
