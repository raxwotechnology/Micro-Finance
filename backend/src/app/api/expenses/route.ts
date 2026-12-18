import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Expense } from "@/models/Expense";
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
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const body = await req.json();
    const { employeeId, category, amount, description } = body;

    if (!category || !amount || !description) {
      return NextResponse.json(
        { error: "Category, amount, and description are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const expense = await Expense.create({
      employeeId: employeeId || undefined,
      category,
      amount: Number(amount),
      description,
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
