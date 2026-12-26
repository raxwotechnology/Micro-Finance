import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Expense } from "@/models/Expense";
import { requireAuth, requireAdmin, authErrorResponse } from "@/utils/auth";
import { debitBankAccount } from "@/utils/bank";
import { round2 } from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) return authErrorResponse();
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    // Employees only see their own expenses
    const employeeId =
      auth.role === "employee" ? auth.userId : searchParams.get("employeeId");
    const filter = employeeId ? { employeeId } : {};

    const expenses = await Expense.find(filter).sort({ date: -1 });
    return NextResponse.json({ expenses });
  } catch (error) {
    console.error("GET /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) return authErrorResponse();
  try {
    const body = await req.json();
    const {
      employeeId,
      category,
      amount,
      description,
      date,
      status,
      paymentMethod = "cash",
      bankAccountId,
    } = body;

    if (!category || !amount || !description) {
      return NextResponse.json(
        { error: "Category, amount, and description are required" },
        { status: 400 }
      );
    }

    const numericAmount = round2(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    const isAdmin = auth.role === "admin";
    const finalStatus = isAdmin ? (status || "approved") : "pending";
    const finalMethod = paymentMethod === "bank" ? "bank" : "cash";

    await connectDB();

    if (finalStatus === "approved" && finalMethod === "bank") {
      if (!bankAccountId) {
        return NextResponse.json(
          { error: "Please select a bank account for bank payment" },
          { status: 400 }
        );
      }
      const debit = await debitBankAccount({
        bankAccountId,
        amount: numericAmount,
        type: "expense",
        description: `Expense - ${description}`,
        reference: category,
      });
      if (debit.error) {
        return NextResponse.json({ error: debit.error }, { status: debit.status });
      }
    }

    const expense = await Expense.create({
      employeeId: (isAdmin ? employeeId : auth.userId) || undefined,
      category,
      amount: numericAmount,
      description,
      date: date ? new Date(date) : new Date(),
      status: finalStatus,
      paymentMethod: finalMethod,
      bankAccountId: finalMethod === "bank" && bankAccountId ? bankAccountId : undefined,
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    console.error("POST /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const { expenseId, status } = await req.json();
    if (!expenseId || !status) {
      return NextResponse.json(
        { error: "expenseId and status are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await Expense.findById(expenseId);
    if (!existing) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    if (!["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    if (existing.status === status) {
      return NextResponse.json({ expense: existing });
    }
    if (existing.status === "approved") {
      return NextResponse.json(
        { error: "This expense is already approved and paid, so it cannot be changed" },
        { status: 409 }
      );
    }

    // Claim the status first, so that two approvals at once pay only once
    const expense = await Expense.findOneAndUpdate(
      { _id: expenseId, status: existing.status },
      { status },
      { new: true }
    );
    if (!expense) {
      return NextResponse.json(
        { error: "This expense was just changed. Please refresh." },
        { status: 409 }
      );
    }

    if (status === "approved" && expense.paymentMethod === "bank") {
      const debit = expense.bankAccountId
        ? await debitBankAccount({
            bankAccountId: String(expense.bankAccountId),
            amount: expense.amount,
            type: "expense",
            description: `Expense - ${expense.description}`,
            reference: expense.category,
          })
        : { error: "This expense has no bank account to pay from", status: 400 };
      if (debit.error) {
        await Expense.updateOne({ _id: expenseId }, { status: existing.status });
        return NextResponse.json({ error: debit.error }, { status: debit.status });
      }
    }

    return NextResponse.json({ expense });
  } catch (error) {
    console.error("PATCH /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to update expense" },
      { status: 500 }
    );
  }
}
