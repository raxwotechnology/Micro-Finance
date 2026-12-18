import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { Expense } from "@/models/Expense";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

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
      const startDate = new Date(`${month}-01T00:00:00.000Z`);
      const endDate = new Date(startDate);
      endDate.setUTCMonth(endDate.getUTCMonth() + 1);

      const salaryCategories = { $in: ["salary", "commission"] as const };

      const monthlyExpenses = await Expense.find({
        date: { $gte: startDate, $lt: endDate },
        category: salaryCategories,
      } as Record<string, unknown>);
      totalMonthlyPayroll = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);

      const pendingExpenses = await Expense.find({
        date: { $gte: startDate, $lt: endDate },
        category: salaryCategories,
        status: "pending",
      } as Record<string, unknown>);
      pendingSalaries = pendingExpenses.reduce((sum, exp) => sum + exp.amount, 0);

      const paidExpenses = await Expense.find({
        date: { $gte: startDate, $lt: endDate },
        category: salaryCategories,
        status: "approved",
      });
      paidSalaries = paidExpenses.reduce((sum, exp) => sum + exp.amount, 0);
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
