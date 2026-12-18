import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Transaction } from "@/models/Transaction";
import { BankAccount } from "@/models/BankAccount";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const bankAccountId = searchParams.get("bankAccountId");
    const type = searchParams.get("type");
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {};
    if (bankAccountId) filter.bankAccountId = bankAccountId;
    if (type) filter.type = type;
    if (status) filter.status = status;

    const transactions = await Transaction.find(filter)
      .populate("bankAccountId", "accountName accountNumber bankName")
      .sort({ createdAt: -1 });

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error("GET /api/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const { bankAccountId, type, amount, description, reference } = body;

    if (!bankAccountId || !type || !amount || !description) {
      return NextResponse.json(
        { error: "bankAccountId, type, amount, and description are required" },
        { status: 400 }
      );
    }

    await connectDB();

    const bankAccount = await BankAccount.findById(bankAccountId);
    if (!bankAccount) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 }
      );
    }

    // Calculate balance after transaction
    let balanceAfter = bankAccount.currentBalance;
    if (type === "deposit" || type === "transfer_in" || type === "collection") {
      balanceAfter += Number(amount);
    } else if (
      type === "withdrawal" ||
      type === "transfer_out" ||
      type === "loan_disbursement" ||
      type === "expense" ||
      type === "salary_payment"
    ) {
      balanceAfter -= Number(amount);
    }

    if (balanceAfter < 0) {
      return NextResponse.json(
        { error: "Insufficient balance for this transaction" },
        { status: 400 }
      );
    }

    // Generate transaction ID
    const count = await Transaction.countDocuments();
    const transactionId = `TXN-${String(count + 1).padStart(6, "0")}`;

    const transaction = await Transaction.create({
      transactionId,
      bankAccountId,
      type,
      amount: Number(amount),
      description,
      reference,
      balanceAfter,
      status: "posted",
    });

    // Update bank account balance
    bankAccount.currentBalance = balanceAfter;
    await bankAccount.save();

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error("POST /api/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    );
  }
}
