import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Customer } from "@/models/Customer";
import { LoanProduct } from "@/models/LoanProduct";
import { InterestSettings } from "@/models/InterestSettings";
import { AuditLog } from "@/models/AuditLog";
import mongoose from "mongoose";
import { requireAuth } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Login required." },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const assignedEmployeeId = searchParams.get("assignedEmployeeId");
    const customerId = searchParams.get("customerId");

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (auth.role === "customer") {
      const ownCustomer = await Customer.findOne({ userId: auth.userId }).select("_id").lean();
      if (!ownCustomer) {
        return NextResponse.json({ loans: [] });
      }
      filter.customerId = ownCustomer._id;
    } else if (customerId) {
      if (mongoose.Types.ObjectId.isValid(customerId)) {
        filter.customerId = new mongoose.Types.ObjectId(customerId);
      } else {
        const matchedCustomer = await Customer.findOne({ customerId }).select("_id").lean();
        if (!matchedCustomer) {
          return NextResponse.json({ loans: [] });
        }
        filter.customerId = matchedCustomer._id;
      }
    }
    if (assignedEmployeeId) {
      const assignedCustomers = await Customer.find({ assignedEmployeeId }).select("_id").lean();
      const assignedCustomerIds = assignedCustomers.map((c) => c._id);
      filter.$or = [
        { assignedEmployeeId },
        ...(assignedCustomerIds.length > 0 ? [{ customerId: { $in: assignedCustomerIds } }] : []),
      ];
    }

    const loans = await Loan.find(filter)
      .populate("customerId", "customerId fullName phone")
      .populate("loanProductId", "name durationDays")
      .sort({ createdAt: -1 });

    return NextResponse.json({ loans });
  } catch (error) {
    console.error("GET /api/loans error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loans" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Login required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const {
      customerId,
      loanProductId,
      assignedEmployeeId,
      principalAmount,
      notes,
      autoApprove,
      durationDays,
      monthlyInterestRate,
      documentChargePercent,
      lateInterestEnabled,
      gracePeriodDays,
      lateInterestRate,
      lateInterestCalculationType,
      lateInterestCalculationBase,
      compoundingMethod,
    } = body;

    if (!customerId || !principalAmount) {
      return NextResponse.json(
        { error: "customerId and principalAmount are required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Validate customerId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return NextResponse.json(
        { error: "Invalid customerId format" },
        { status: 400 }
      );
    }

    let productDuration: number;
    let productInterestRate: number;
    let productArrearsRate: number;
    let productDocCharge: number;

    if (loanProductId) {
      const product = await LoanProduct.findById(loanProductId);
      if (!product) {
        return NextResponse.json(
          { error: "Loan product not found" },
          { status: 404 }
        );
      }
      productDuration = Number(durationDays) || product.durationDays;
      productInterestRate =
        monthlyInterestRate !== undefined && monthlyInterestRate !== ""
          ? Number(monthlyInterestRate)
          : product.dailyInterestRate;
      productArrearsRate =
        lateInterestRate !== undefined && lateInterestRate !== ""
          ? Number(lateInterestRate)
          : product.arrearsInterestRate;
      productDocCharge =
        documentChargePercent !== undefined && documentChargePercent !== ""
          ? Number(documentChargePercent)
          : product.documentChargePercent;
    } else {
      // Use provided loan details when no product is selected (for admin auto-approval)
      productDuration = Number(durationDays) || 60;
      productInterestRate =
        monthlyInterestRate !== undefined && monthlyInterestRate !== ""
          ? Number(monthlyInterestRate)
          : 10;
      productArrearsRate =
        lateInterestRate !== undefined && lateInterestRate !== ""
          ? Number(lateInterestRate)
          : 2;
      productDocCharge =
        documentChargePercent !== undefined && documentChargePercent !== ""
          ? Number(documentChargePercent)
          : 1;
    }

    // Load global interest settings as fallback for per-loan grace period & late interest
    const globalSettings = await InterestSettings.findOne().lean();

    const resolvedLateInterestEnabled =
      lateInterestEnabled !== undefined
        ? Boolean(lateInterestEnabled)
        : globalSettings?.lateInterestEnabled ?? true;
    const resolvedGracePeriodDays =
      gracePeriodDays !== undefined && gracePeriodDays !== ""
        ? Number(gracePeriodDays)
        : globalSettings?.gracePeriodDays ?? 0;
    const resolvedLateInterestRate =
      lateInterestRate !== undefined && lateInterestRate !== ""
        ? Number(lateInterestRate)
        : globalSettings?.lateInterestRate ?? productArrearsRate ?? 2;
    const resolvedLateInterestCalcType =
      lateInterestCalculationType ||
      globalSettings?.lateInterestCalculationType ||
      "daily";
    const resolvedLateInterestCalcBase =
      lateInterestCalculationBase ||
      globalSettings?.lateInterestCalculationBase ||
      "overdue_installment";
    const resolvedCompoundingMethod =
      compoundingMethod || globalSettings?.compoundingMethod || "simple";

    const principal = Number(principalAmount);
    
    // Calculate interest using flat interest method: Interest = Loan Amount × (Interest Rate / 100) × (Duration / 30)
    const durationInMonths = productDuration / 30;
    const totalInterestAmount = Math.round(
      principal * (productInterestRate / 100) * durationInMonths
    );
    const totalPayable = Math.round((principal + totalInterestAmount) * 100) / 100;
    const dailyInstallment =
      Math.round((totalPayable / productDuration) * 100) / 100;

    const count = await Loan.countDocuments();
    const loanId = `LN-${String(count + 1).padStart(5, "0")}`;

    const loanData: Record<string, unknown> = {
      loanId,
      customerId: new mongoose.Types.ObjectId(customerId),
      principalAmount: principal,
      durationDays: productDuration,
      dailyInterestRate: productInterestRate / 30, // Convert monthly to daily rate for backward compatibility
      monthlyInterestRate: productInterestRate,
      arrearsInterestRate: resolvedLateInterestRate,
      documentChargePercent: productDocCharge,
      totalInterestAmount,
      dailyInstallment,
      totalPayable,
      remainingBalance: totalPayable,
      lateInterestEnabled: resolvedLateInterestEnabled,
      gracePeriodDays: resolvedGracePeriodDays,
      lateInterestRate: resolvedLateInterestRate,
      lateInterestCalculationType: resolvedLateInterestCalcType,
      lateInterestCalculationBase: resolvedLateInterestCalcBase,
      compoundingMethod: resolvedCompoundingMethod,
      status: autoApprove ? "active" : "pending",
      notes,
    };

    if (assignedEmployeeId && mongoose.Types.ObjectId.isValid(assignedEmployeeId)) {
      loanData.assignedEmployeeId = new mongoose.Types.ObjectId(assignedEmployeeId);
    }

    // Only include loanProductId if it's provided
    if (loanProductId) {
      loanData.loanProductId = new mongoose.Types.ObjectId(loanProductId);
    }

    if (autoApprove) {
      loanData.approvedAmount = principal;
      loanData.approvedBy = "Admin";
      loanData.approvedAt = new Date();
    }

    const loan = await Loan.create(loanData);

    return NextResponse.json({ loan }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/loans error:", error);
    console.error("Error details:", error.message);
    console.error("Error stack:", error.stack);
    return NextResponse.json(
      { error: "Failed to apply for loan", details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const { loanId, status, assignedEmployeeId, approvedAmount, approvalNotes, monthlyInterestRate } = body;

    if (!loanId || !status) {
      return NextResponse.json(
        { error: "loanId and status are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const existingLoan = await Loan.findById(loanId);
    if (!existingLoan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    const update: Record<string, unknown> = { status };
    if (assignedEmployeeId) update.assignedEmployeeId = assignedEmployeeId;

    if (status === "active" || status === "approved") {
      const finalAmount = Number(approvedAmount || existingLoan.principalAmount);
      const interestRate = Number(monthlyInterestRate) || existingLoan.monthlyInterestRate || 10;
      
      // Calculate interest using flat interest method: Interest = Loan Amount × (Interest Rate / 100) × (Duration / 30)
      const durationInMonths = existingLoan.durationDays / 30;
      const totalInterestAmount = Math.round(
        finalAmount * (interestRate / 100) * durationInMonths
      );
      const totalPayable = Math.round((finalAmount + totalInterestAmount) * 100) / 100;
      const dailyInstallment =
        Math.round((totalPayable / existingLoan.durationDays) * 100) / 100;

      update.approvedAmount = finalAmount;
      update.monthlyInterestRate = interestRate;
      update.dailyInterestRate = interestRate / 30; // Convert monthly to daily rate
      update.totalInterestAmount = totalInterestAmount;
      update.totalPayable = totalPayable;
      update.dailyInstallment = dailyInstallment;
      update.remainingBalance = totalPayable;
      update.approvedBy = "Admin";
      update.approvedAt = new Date();
      if (approvalNotes) update.approvalNotes = approvalNotes;
    } else if (approvalNotes) {
      update.approvalNotes = approvalNotes;
    }

    const loan = await Loan.findByIdAndUpdate(loanId, update, { new: true });

    await AuditLog.create({
      action: status === "rejected" ? "REJECT_LOAN" : "APPROVE_LOAN",
      entityType: "Loan",
      entityId: existingLoan.loanId,
      previousValue: existingLoan.status,
      newValue: status,
      remarks: approvalNotes || `Loan ${status}`,
    });

    return NextResponse.json({ loan });
  } catch (error) {
    console.error("PATCH /api/loans error:", error);
    return NextResponse.json(
      { error: "Failed to update loan" },
      { status: 500 }
    );
  }
}
