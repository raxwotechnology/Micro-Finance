import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Transaction } from "@/models/Transaction";
import { BankAccount } from "@/models/BankAccount";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { createWithCode } from "@/utils/codes";
import { round2 } from "@/utils/loanMath";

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

    const numericAmount = round2(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    await connectDB();

    const isCredit = ["deposit", "transfer_in", "collection"].includes(type);
    const isDebit = [
      "withdrawal",
      "transfer_out",
      "loan_disbursement",
      "expense",
      "salary_payment",
    ].includes(type);
    if (!isCredit && !isDebit) {
      return NextResponse.json(
        { error: "Invalid transaction type" },
        { status: 400 }
      );
    }

    const account = await BankAccount.findById(bankAccountId);
    if (!account) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 }
      );
    }

    // Check and change the balance in one step, so that two entries at once
    // cannot overwrite each other
    const change = isCredit ? numericAmount : -numericAmount;
    const updated = await BankAccount.findOneAndUpdate(
      {
        _id: bankAccountId,
        ...(isDebit ? { currentBalance: { $gte: numericAmount } } : {}),
      },
      [
        {
          $set: {
            currentBalance: { $round: [{ $add: ["$currentBalance", change] }, 2] },
          },
        },
      ],
      { new: true, updatePipeline: true }
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Insufficient balance for this transaction" },
        { status: 400 }
      );
    }

    const transaction = await createWithCode(
      Transaction,
      "transactionId",
      "TXN",
      6,
      {
        bankAccountId,
        type,
        amount: numericAmount,
        description,
        reference,
        balanceAfter: updated.currentBalance,
        status: "posted",
      }
    );

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error("POST /api/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    );
  }
}
