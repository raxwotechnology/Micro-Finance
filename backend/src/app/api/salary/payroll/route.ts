import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Expense } from "@/models/Expense";
import { User } from "@/models/User";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month"); // YYYY-MM
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {
      category: { $in: ["salary", "commission"] },
    };
    if (status) filter.status = status;
    if (month) {
      const startDate = new Date(`${month}-01T00:00:00.000Z`);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);
      filter.date = { $gte: startDate, $lt: endDate };
    }

    const expenses = await Expense.find(filter)
      .populate("employeeId", "name email phone basicSalary bankAccount")
      .sort({ date: -1 });

    return NextResponse.json({ payrolls: expenses });
  } catch (error) {
    console.error("GET /api/salary/payroll error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payroll records" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const body = await req.json();
    const {
      employeeId,
      amount,
      basic = 0,
      commission = 0,
      allowances = 0,
      bonus = 0,
      deductions = 0,
      paymentMethod = "bank_transfer",
      paymentDate,
      referenceNumber,
      notes,
      month,
      year,
      status = "approved",
      category = "salary",
    } = body;

    if (!employeeId || amount === undefined) {
      return NextResponse.json(
        { error: "employeeId and amount are required" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return NextResponse.json({ error: "Invalid employeeId" }, { status: 400 });
    }

    const employee = await User.findById(employeeId);
    if (!employee || employee.role !== "employee") {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const payrollMonth =
      month && year
        ? `${year}-${String(month).padStart(2, "0")}`
        : paymentDate
          ? String(paymentDate).slice(0, 7)
          : new Date().toISOString().slice(0, 7);

    const expenseCategory = category === "commission" ? "commission" : "salary";
    const descriptionParts = [
      `${expenseCategory === "commission" ? "Commission" : "Salary"} for ${employee.name}`,
      payrollMonth,
      `basic=${basic}`,
      `commission=${commission}`,
      `allowances=${allowances}`,
      `bonus=${bonus}`,
      `deductions=${deductions}`,
      `method=${paymentMethod}`,
      notes ? `notes=${notes}` : null,
    ].filter(Boolean);

    const expense = await Expense.create({
      employeeId,
      category: expenseCategory,
      amount: Number(amount),
      description: descriptionParts.join(" | "),
      date: paymentDate ? new Date(paymentDate) : new Date(),
      status: status === "pending" ? "pending" : "approved",
      reference: referenceNumber || `PAY-${Date.now()}`,
      payrollMonth,
    });

    const populated = await Expense.findById(expense._id).populate(
      "employeeId",
      "name email phone basicSalary bankAccount"
    );

    return NextResponse.json({ payroll: populated }, { status: 201 });
  } catch (error) {
    console.error("POST /api/salary/payroll error:", error);
    return NextResponse.json(
      { error: "Failed to process payroll payment" },
      { status: 500 }
    );
  }
}
