import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Expense } from "@/models/Expense";
import { BankAccount } from "@/models/BankAccount";
import { Transaction } from "@/models/Transaction";
import { requireAuth, requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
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

    const numericAmount = Number(amount);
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
      const bankAccount = await BankAccount.findById(bankAccountId);
      if (!bankAccount) {
        return NextResponse.json(
          { error: "Bank account not found" },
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
        type: "expense",
        amount: numericAmount,
        description: `Expense - ${description}`,
        reference: category,
        balanceAfter: bankAccount.currentBalance,
        status: "posted",
      });
    }

    const expense = await Expense.create({
      employeeId: employeeId || undefined,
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

    if (
      existing.status !== "approved" &&
      status === "approved" &&
      existing.paymentMethod === "bank" &&
      existing.bankAccountId
    ) {
      const bankAccount = await BankAccount.findById(existing.bankAccountId);
      if (bankAccount) {
        if (bankAccount.currentBalance < existing.amount) {
          return NextResponse.json(
            {
              error: `Insufficient balance in ${bankAccount.accountName}`,
            },
            { status: 400 }
          );
        }
        bankAccount.currentBalance =
          Math.round((bankAccount.currentBalance - existing.amount) * 100) / 100;
        await bankAccount.save();

        await Transaction.create({
          transactionId: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          bankAccountId: bankAccount._id,
          type: "expense",
          amount: existing.amount,
          description: `Expense - ${existing.description}`,
          reference: existing.category,
          balanceAfter: bankAccount.currentBalance,
          status: "posted",
        });
      }
    }

    const expense = await Expense.findByIdAndUpdate(
      expenseId,
      { status },
      { new: true }
    );
    return NextResponse.json({ expense });
  } catch (error) {
    console.error("PATCH /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to update expense" },
      { status: 500 }
    );
  }
}
