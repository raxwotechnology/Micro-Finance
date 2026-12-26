import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { DISBURSED_LOAN_STATUSES, getArrearsByLoan } from "@/utils/loanLedger";
import { round2 } from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();

    const totalApplications = await Loan.countDocuments({ status: "pending" });
    const completedLoans = await Loan.countDocuments({
      status: { $in: ["completed", "settled"] },
    });

    const disbursedLoans = await Loan.find({
      status: { $in: DISBURSED_LOAN_STATUSES },
    }).lean();
    const openLoans = disbursedLoans.filter(
      (loan) => loan.status === "active" || loan.status === "overdue"
    );
    const activeLoans = openLoans.length;
    const totalDisbursed = round2(
      disbursedLoans.reduce(
        (sum, loan) => sum + (loan.approvedAmount || loan.principalAmount),
        0
      )
    );
    const totalOutstanding = round2(
      openLoans.reduce((sum, loan) => sum + loan.remainingBalance, 0)
    );
    const arrears = await getArrearsByLoan(openLoans as any);
    const totalArrears = round2(
      [...arrears.values()].reduce((sum, row) => sum + row.totalArrears, 0)
    );

    const stats = {
      totalApplications,
      activeLoans,
      completedLoans,
      totalDisbursed,
      totalOutstanding,
      totalArrears,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/loans/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loan stats" },
      { status: 500 }
    );
  }
}
