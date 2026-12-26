import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Expense } from "@/models/Expense";
import { User } from "@/models/User";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { debitBankAccount } from "@/utils/bank";
import { slDateKey } from "@/utils/dates";
import { round2 } from "@/utils/loanMath";
import { payrollMonthFilter } from "@/utils/payroll";

/** Older payroll records keep their figures only inside the description text. */
function breakdownFromDescription(expense: {
  description?: string;
  category: string;
  amount: number;
}) {
  const read = (key: string) => {
    const match = new RegExp(`\\b${key}=(-?[\\d.]+)`).exec(expense.description || "");
    return match ? Number(match[1]) || 0 : 0;
  };
  const breakdown = {
    basic: read("basic"),
    commission: read("commission"),
    allowances: read("allowances"),
    bonus: read("bonus"),
    deductions: read("deductions"),
  };
  if (Object.values(breakdown).every((value) => value === 0)) {
    if (expense.category === "commission") breakdown.commission = expense.amount;
    else breakdown.basic = expense.amount;
  }
  return breakdown;
}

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
      const inMonth = payrollMonthFilter(month);
      if (!inMonth) {
        return NextResponse.json(
          { error: "month must be YYYY-MM" },
          { status: 400 }
        );
      }
      Object.assign(filter, inMonth);
    }

    const expenses = await Expense.find(filter)
      .populate("employeeId", "name email phone basicSalary bankAccount")
      .sort({ date: -1 })
      .lean();

    const payrolls = expenses.map((expense) => ({
      ...expense,
      payrollMonth: expense.payrollMonth || slDateKey(expense.date).slice(0, 7),
      payrollBreakdown:
        expense.payrollBreakdown || breakdownFromDescription(expense),
    }));

    return NextResponse.json({ payrolls });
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
      bankAccountId,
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

    const numericAmount = round2(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Net salary must be greater than 0" },
        { status: 400 }
      );
    }
    const payrollBreakdown = {
      basic: round2(Number(basic) || 0),
      commission: round2(Number(commission) || 0),
      allowances: round2(Number(allowances) || 0),
      bonus: round2(Number(bonus) || 0),
      deductions: round2(Number(deductions) || 0),
    };

    const payrollMonth =
      month && year
        ? `${year}-${String(month).padStart(2, "0")}`
        : paymentDate
          ? String(paymentDate).slice(0, 7)
          : slDateKey(new Date()).slice(0, 7);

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

    const isApproved = status !== "pending";
    // Accepts "bank", "bank_transfer", "bank-transfer" and "Bank Transfer"
    const isBankTransfer = /^bank([\s_-]*transfer)?$/i.test(
      String(paymentMethod).trim()
    );
    const reference = referenceNumber || `PAY-${Date.now()}`;

    if (isApproved && isBankTransfer) {
      if (!bankAccountId) {
        return NextResponse.json(
          { error: "Please select the bank account this salary is paid from" },
          { status: 400 }
        );
      }
      const debit = await debitBankAccount({
        bankAccountId,
        amount: numericAmount,
        type: "salary_payment",
        description: `Salary Payment - ${employee.name} (${payrollMonth})`,
        reference,
      });
      if (debit.error) {
        return NextResponse.json(
          { error: debit.error },
          { status: debit.status }
        );
      }
    }

    const expense = await Expense.create({
      employeeId,
      category: expenseCategory,
      amount: numericAmount,
      description: descriptionParts.join(" | "),
      date: paymentDate ? new Date(paymentDate) : new Date(),
      status: isApproved ? "approved" : "pending",
      paymentMethod: isBankTransfer ? "bank" : "cash",
      bankAccountId: isBankTransfer && bankAccountId ? bankAccountId : undefined,
      reference,
      payrollMonth,
      payrollBreakdown,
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
