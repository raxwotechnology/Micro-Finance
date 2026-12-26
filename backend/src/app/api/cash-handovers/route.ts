import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { CashHandover } from "@/models/CashHandover";
import { Collection } from "@/models/Collection";
import { Expense } from "@/models/Expense";
import "@/models/User";
import { requireAdmin, requireAuth, authErrorResponse } from "@/utils/auth";
import { createWithCode } from "@/utils/codes";
import { slDayRange } from "@/utils/dates";
import { round2 } from "@/utils/loanMath";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) return authErrorResponse();

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    // Employees only ever see their own handovers
    const employeeId =
      auth.role === "employee" ? auth.userId : searchParams.get("employeeId");
    const filter = employeeId ? { employeeId } : {};

    const handovers = await CashHandover.find(filter)
      .populate("employeeId", "name email phone")
      .sort({
        handoverDate: -1,
      });
    return NextResponse.json({ handovers });
  } catch (error) {
    console.error("GET /api/cash-handovers error:", error);
    return NextResponse.json(
      { error: "Failed to fetch cash handovers" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) return authErrorResponse();

  try {
    const body = await req.json();
    const { cashHandedOver, remarks, handoverDate } = body;
    const employeeId = auth.role === "employee" ? auth.userId : body.employeeId;

    const handedOver = Number(cashHandedOver);
    if (
      cashHandedOver === undefined ||
      cashHandedOver === "" ||
      !Number.isFinite(handedOver) ||
      handedOver < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid cash amount to hand over" },
        { status: 400 }
      );
    }

    await connectDB();
    const date = handoverDate ? new Date(handoverDate) : new Date();
    let totalCollected = Number(body.totalCollected || 0);
    let totalExpenses = Number(body.totalExpenses || 0);
    if (employeeId) {
      // Take the day's figures from the records, not from what was typed in
      const { start, end } = slDayRange(date);
      const [cashCollections, cashExpenses] = await Promise.all([
        Collection.find({
          employeeId,
          paymentMethod: "cash",
          collectedAt: { $gte: start, $lt: end },
          status: { $in: ["paid", "partial"] },
        }).lean(),
        Expense.find({
          employeeId,
          paymentMethod: { $ne: "bank" },
          category: { $nin: ["salary", "commission", "loan_disbursement"] },
          date: { $gte: start, $lt: end },
          status: "approved",
        }).lean(),
      ]);
      totalCollected = round2(
        cashCollections.reduce((sum, c) => sum + (c.totalReceived || 0), 0)
      );
      totalExpenses = round2(
        cashExpenses.reduce((sum, e) => sum + e.amount, 0)
      );
    }

    const handover = await createWithCode(CashHandover, "handoverId", "HND", 5, {
      employeeId: employeeId || undefined,
      totalCollected,
      totalExpenses,
      cashHandedOver: round2(handedOver),
      remarks,
      handoverDate: date,
    });

    return NextResponse.json({ handover }, { status: 201 });
  } catch (error) {
    console.error("POST /api/cash-handovers error:", error);
    return NextResponse.json(
      { error: "Failed to submit cash handover" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const { handoverId, status, cashActuallyReceived, remarks } = await req.json();
    if (!handoverId || !status) {
      return NextResponse.json(
        { error: "handoverId and status are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await CashHandover.findById(handoverId);
    if (!existing) {
      return NextResponse.json({ error: "Handover not found" }, { status: 404 });
    }

    if (!["pending", "verified", "difference_found", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const received =
      cashActuallyReceived !== undefined
        ? Number(cashActuallyReceived)
        : existing.cashHandedOver;
    if (!Number.isFinite(received) || received < 0) {
      return NextResponse.json(
        { error: "Enter a valid received amount" },
        { status: 400 }
      );
    }
    const difference = round2(received - existing.cashHandedOver);
    const finalStatus =
      status === "verified" && difference !== 0 ? "difference_found" : status;

    const handover = await CashHandover.findByIdAndUpdate(
      handoverId,
      {
        status: finalStatus,
        cashActuallyReceived: received,
        differenceAmount: difference,
        ...(remarks !== undefined ? { remarks } : {}),
      },
      { new: true }
    );
    return NextResponse.json({ handover });
  } catch (error) {
    console.error("PATCH /api/cash-handovers error:", error);
    return NextResponse.json(
      { error: "Failed to update cash handover" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdmin(req)) {
    return authErrorResponse("Unauthorized. Admin access required.");
  }
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const clearAll = searchParams.get("clearAll");

    if (clearAll === "true") {
      await CashHandover.deleteMany({});
      return NextResponse.json({ message: "All cash handovers cleared" });
    }

    return NextResponse.json(
      { error: "Use ?clearAll=true to clear all handovers" },
      { status: 400 }
    );
  } catch (error) {
    console.error("DELETE /api/cash-handovers error:", error);
    return NextResponse.json(
      { error: "Failed to clear cash handovers" },
      { status: 500 }
    );
  }
}
