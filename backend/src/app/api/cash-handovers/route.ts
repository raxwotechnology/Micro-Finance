import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { CashHandover } from "@/models/CashHandover";
import { User } from "@/models/User";
import { requireAdmin } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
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
  const auth = requireAdmin(req);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const { employeeId, totalCollected, totalExpenses, cashHandedOver, remarks, handoverDate } =
      body;

    if (cashHandedOver === undefined) {
      return NextResponse.json(
        { error: "cashHandedOver is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const count = await CashHandover.countDocuments();
    const handoverId = `HND-${String(count + 1).padStart(5, "0")}`;

    const handover = await CashHandover.create({
      handoverId,
      employeeId: employeeId || undefined,
      totalCollected: Number(totalCollected || 0),
      totalExpenses: Number(totalExpenses || 0),
      cashHandedOver: Number(cashHandedOver),
      remarks,
      handoverDate: handoverDate ? new Date(handoverDate) : new Date(),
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

    const received =
      cashActuallyReceived !== undefined
        ? Number(cashActuallyReceived)
        : existing.cashHandedOver;
    const difference = received - existing.cashHandedOver;
    const finalStatus =
      status === "verified" && difference !== 0 ? "difference_found" : status;

    const handover = await CashHandover.findByIdAndUpdate(
      handoverId,
      {
        status: finalStatus,
        cashActuallyReceived: received,
        differenceAmount: difference,
        remarks,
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
