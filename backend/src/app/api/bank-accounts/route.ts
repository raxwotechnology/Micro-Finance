import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { BankAccount } from "@/models/BankAccount";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    const bankAccounts = await BankAccount.find(filter)
      .lean()
      .sort({ createdAt: -1 });

    return NextResponse.json({ bankAccounts });
  } catch (error) {
    console.error("GET /api/bank-accounts error:", error);
    return NextResponse.json(
      { error: "Failed to fetch bank accounts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const { accountName, accountNumber, bankName, branch, openingBalance } = body;

    if (!accountName || !accountNumber || openingBalance === undefined) {
      return NextResponse.json(
        { error: "Account name, account number, and opening balance are required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check for duplicate account number
    const existingAccount = await BankAccount.findOne({
      accountNumber: accountNumber.trim(),
    });
    if (existingAccount) {
      return NextResponse.json(
        { error: "Bank account with this account number already exists" },
        { status: 409 }
      );
    }

    const bankAccount = await BankAccount.create({
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      bankName: bankName?.trim(),
      branch: branch?.trim(),
      openingBalance: Number(openingBalance),
      currentBalance: Number(openingBalance),
      status: "active",
    });

    return NextResponse.json({ bankAccount }, { status: 201 });
  } catch (error) {
    console.error("POST /api/bank-accounts error:", error);
    return NextResponse.json(
      { error: "Failed to create bank account" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Bank account id is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const bankAccount = await BankAccount.findByIdAndUpdate(id, updates, {
      new: true,
    });

    if (!bankAccount) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ bankAccount });
  } catch (error) {
    console.error("PATCH /api/bank-accounts error:", error);
    return NextResponse.json(
      { error: "Failed to update bank account" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Bank account id is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const bankAccount = await BankAccount.findByIdAndDelete(id);

    if (!bankAccount) {
      return NextResponse.json(
        { error: "Bank account not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Bank account deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/bank-accounts error:", error);
    return NextResponse.json(
      { error: "Failed to delete bank account" },
      { status: 500 }
    );
  }
}
