import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { Expense } from "@/models/Expense";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { round2 } from "@/utils/loanMath";
import { payrollMonthFilter } from "@/utils/payroll";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");

    const employees = await User.countDocuments({ role: "employee", isActive: true });

    let totalMonthlyPayroll = 0;
    let pendingSalaries = 0;
    let paidSalaries = 0;

    if (month) {
      const inMonth = payrollMonthFilter(month);
      if (!inMonth) {
        return NextResponse.json(
          { error: "month must be YYYY-MM" },
          { status: 400 }
        );
      }
      const payrolls = await Expense.find({
        ...inMonth,
        category: { $in: ["salary", "commission"] },
        status: { $ne: "rejected" },
      }).lean();
      const sumOf = (status?: string) =>
        round2(
          payrolls
            .filter((p) => !status || p.status === status)
            .reduce((sum, p) => sum + p.amount, 0)
        );
      totalMonthlyPayroll = sumOf();
      pendingSalaries = sumOf("pending");
      paidSalaries = sumOf("approved");
    } else {
      // Fallback: sum of employee basic salaries when no month filter
      const employeeDocs = await User.find({ role: "employee", isActive: true }).select(
        "basicSalary"
      );
      totalMonthlyPayroll = employeeDocs.reduce(
        (sum, emp) => sum + (emp.basicSalary || 0),
        0
      );
    }

    const stats = {
      employees,
      totalMonthlyPayroll,
      pendingSalaries,
      paidSalaries,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/salary/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch salary stats" },
      { status: 500 }
    );
  }
}
