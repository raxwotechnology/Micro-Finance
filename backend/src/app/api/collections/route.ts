import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";

function getSriLankaHour(): number {
  const now = new Date();
  const slTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    hour: "numeric",
    hour12: false,
  }).format(now);
  return Number(slTime);
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const loanId = searchParams.get("loanId");

    const filter: Record<string, unknown> = {};
    if (loanId) filter.loanId = loanId;

    // Only apply employeeId filter if it's a valid ObjectId
    // Skip if it's a string like "EMP-001" for now
    if (employeeId && mongoose.Types.ObjectId.isValid(employeeId)) {
      filter.employeeId = employeeId;
    }

    const collections = await Collection.find(filter)
      .populate("customerId", "customerId fullName phone")
      .populate("loanId", "loanId dailyInstallment remainingBalance")
      .sort({ collectedAt: -1 });

    return NextResponse.json({ collections });
  } catch (error) {
    console.error("GET /api/collections error:", error);
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { loanId, employeeId, amountPaid, paymentMethod, adminOverride } = body;

    // Server-side 7:00 AM - 7:00 PM Sri Lanka Time restriction
    const currentHour = getSriLankaHour();
    if (!adminOverride && (currentHour < 7 || currentHour >= 19)) {
      return NextResponse.json(
        {
          error:
            "Daily collections are only allowed between 7:00 AM and 7:00 PM (Asia/Colombo).",
        },
        { status: 403 }
      );
    }

    if (!loanId || amountPaid === undefined) {
      return NextResponse.json(
        { error: "loanId and amountPaid are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const loan = await Loan.findById(loanId);
    if (!loan || loan.status !== "active") {
      return NextResponse.json(
        { error: "Active loan not found" },
        { status: 404 }
      );
    }

    const paid = Number(amountPaid);
    let documentChargeAmount = 0;

    // Apply document charge on first payment only
    if (!loan.documentChargePaid && loan.documentChargePercent > 0) {
      documentChargeAmount =
        Math.round(((paid * loan.documentChargePercent) / 100) * 100) / 100;
      loan.documentChargePaid = true;
    }

    const totalReceived = Math.round((paid + documentChargeAmount) * 100) / 100;
    const status =
      paid === 0
        ? "missed"
        : paid < loan.dailyInstallment
        ? "partial"
        : "paid";

    loan.remainingBalance = Math.max(
      0,
      Math.round((loan.remainingBalance - paid) * 100) / 100
    );
    if (loan.remainingBalance === 0) {
      loan.status = "completed";
    }
    await loan.save();

    const count = await Collection.countDocuments();
    const receiptNumber = `RCP-${String(count + 1).padStart(6, "0")}`;

    const collection = await Collection.create({
      receiptNumber,
      loanId: loan._id,
      customerId: loan.customerId,
      employeeId: employeeId || loan.assignedEmployeeId,
      amountPaid: paid,
      documentChargeAmount,
      totalReceived,
      paymentMethod: paymentMethod || "cash",
      status,
    });

    return NextResponse.json({ collection, loan }, { status: 201 });
  } catch (error) {
    console.error("POST /api/collections error:", error);
    return NextResponse.json(
      { error: "Failed to record collection" },
      { status: 500 }
    );
  }
}
