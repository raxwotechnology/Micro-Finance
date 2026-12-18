import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { LoanProduct } from "@/models/LoanProduct";
import { requireAuth, requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee", "customer"])) return authErrorResponse();
  try {
    await connectDB();
    const products = await LoanProduct.find({ isActive: true }).sort({
      durationDays: 1,
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/loan-products error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loan products" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const {
      name,
      durationDays,
      dailyInterestRate,
      arrearsInterestRate,
      documentChargePercent,
      minDocumentCharge,
      maxDocumentCharge,
      gracePeriodDays,
      penaltyAmount,
    } = body;

    if (!name || !durationDays || dailyInterestRate === undefined) {
      return NextResponse.json(
        { error: "Name, durationDays, and dailyInterestRate are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const product = await LoanProduct.create({
      name,
      durationDays: Number(durationDays),
      interestMethod: "flat",
      repaymentMethod: "daily",
      dailyInterestRate: Number(dailyInterestRate),
      arrearsInterestRate: Number(arrearsInterestRate ?? 2),
      documentChargePercent: Number(documentChargePercent ?? 10),
      minDocumentCharge: Number(minDocumentCharge ?? 0),
      maxDocumentCharge: Number(maxDocumentCharge ?? 0),
      gracePeriodDays: Number(gracePeriodDays ?? 0),
      penaltyAmount: Number(penaltyAmount ?? 0),
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("POST /api/loan-products error:", error);
    return NextResponse.json(
      { error: "Failed to create loan product" },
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
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    await connectDB();
    const product = await LoanProduct.findByIdAndUpdate(id, updates, {
      new: true,
    });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("PATCH /api/loan-products error:", error);
    return NextResponse.json(
      { error: "Failed to update loan product" },
      { status: 500 }
    );
  }
}
