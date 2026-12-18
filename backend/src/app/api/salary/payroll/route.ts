import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Expense } from "@/models/Expense";
import { User } from "@/models/User";
import { BankAccount } from "@/models/BankAccount";
import { Transaction } from "@/models/Transaction";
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

    const isApproved = status !== "pending";
    const isBankTransfer =
      paymentMethod === "bank-transfer" || paymentMethod === "bank_transfer" || paymentMethod === "bank";
    const numericAmount = Number(amount);

    if (isApproved && isBankTransfer && bankAccountId) {
      const bankAccount = await BankAccount.findById(bankAccountId);
      if (!bankAccount) {
        return NextResponse.json(
          { error: "Selected bank account not found" },
          { status: 404 }
        );
      }
      if (bankAccount.currentBalance < numericAmount) {
        return NextResponse.json(
          {
            error: `Insufficient balance in ${bankAccount.accountName} (Available: Rs. ${bankAccount.currentBalance.toLocaleString()})`,
          },
          { status: 400 }
        );
      }
      bankAccount.currentBalance =
        Math.round((bankAccount.currentBalance - numericAmount) * 100) / 100;
      await bankAccount.save();

      await Transaction.create({
        transactionId: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        bankAccountId: bankAccount._id,
        type: "salary_payment",
        amount: numericAmount,
        description: `Salary Payment - ${employee.name} (${payrollMonth})`,
        reference: referenceNumber || `PAY-${Date.now()}`,
        balanceAfter: bankAccount.currentBalance,
        status: "posted",
      });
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
