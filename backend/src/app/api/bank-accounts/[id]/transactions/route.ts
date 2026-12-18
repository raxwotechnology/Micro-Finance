import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Transaction } from "@/models/Transaction";
import { BankAccount } from "@/models/BankAccount";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { id } = await params;
    const bankAccountId = id;

    // Verify bank account exists
    const bankAccount = await BankAccount.findById(bankAccountId);
    if (!bankAccount) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 }
      );
    }

    const transactions = await Transaction.find({ bankAccountId })
      .lean()
      .sort({ createdAt: -1 });

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error("GET /api/bank-accounts/[id]/transactions error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}
