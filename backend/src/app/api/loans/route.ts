import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Loan } from "@/models/Loan";
import { Customer } from "@/models/Customer";
import { LoanProduct } from "@/models/LoanProduct";
import { InterestSettings } from "@/models/InterestSettings";
import { AuditLog } from "@/models/AuditLog";
import mongoose from "mongoose";
import { requireAuth } from "@/utils/auth";
import { createWithCode } from "@/utils/codes";
import {
  getArrearsByLoan,
  getSchedulesByLoan,
  loadAssessedSchedules,
} from "@/utils/loanLedger";
import { slDay } from "@/utils/dates";
import {
  computeLoanTerms,
  round2,
  unpaidInstallment,
  unpaidLateInterest,
} from "@/utils/loanMath";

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
    // One request for everything, instead of one more request per loan
    const includeSchedule = searchParams.get("include") === "schedule";

    const filter: Record<string, unknown> = {};
    // "overdue" also covers active loans with installments past their due date
    const statuses = (status || "").split(",").filter(Boolean);
    if (statuses.length > 0) {
      filter.status = {
        $in: statuses.includes("overdue") ? [...statuses, "active"] : statuses,
      };
    }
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
      .populate("assignedEmployeeId", "name email")
      .sort({ createdAt: -1 })
      .lean();

    const [arrears, schedules] = await Promise.all([
      getArrearsByLoan(loans as any),
      includeSchedule ? getSchedulesByLoan(loans as any) : null,
    ]);
    const withArrears = loans.map((loan) => {
      const row = arrears.get(String(loan._id));
      return {
        ...loan,
        isOverdue: loan.status === "overdue" || (row?.daysOverdue || 0) > 0,
        overdueCount: row?.overdueCount || 0,
        overdueAmount: row?.overdueAmount || 0,
        lateInterestDue: row?.lateInterestDue || 0,
        totalArrears: row?.totalArrears || 0,
        daysOverdue: row?.daysOverdue || 0,
        ...(schedules
          ? { schedule: schedules.get(String(loan._id)) || [] }
          : {}),
      };
    });

    return NextResponse.json({
      loans:
        statuses.includes("overdue") && !statuses.includes("active")
          ? withArrears.filter((l) => l.isOverdue || statuses.includes(l.status))
          : withArrears,
    });
  } catch (error) {
    console.error("GET /api/loans error:", error);
    return NextResponse.json(
      { error: "Failed to fetch loans" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee", "customer"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Login required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    // Customers may only ask for an amount, product, period and guarantor.
    // Rates and approval are never taken from their request.
    const isCustomer = auth.role === "customer";
    const {
      loanProductId,
      principalAmount,
      notes,
      durationDays,
      guarantorName,
      guarantorNic,
      guarantorPhone,
      guarantorAddress,
      guarantorRelationship,
    } = body;
    const {
      assignedEmployeeId,
      autoApprove,
      monthlyInterestRate,
      documentChargePercent,
      lateInterestEnabled,
      gracePeriodDays,
      lateInterestRate,
      lateInterestCalculationType,
      lateInterestCalculationBase,
      compoundingMethod,
    } = isCustomer ? ({} as Record<string, any>) : body;

    await connectDB();
    let customerId = body.customerId;
    if (isCustomer) {
      const own = await Customer.findOne({ userId: auth.userId }).select("_id");
      if (!own) {
        return NextResponse.json(
          {
            error:
              "Your login is not linked to a customer profile yet. Please contact the office.",
          },
          { status: 400 }
        );
      }
      customerId = String(own._id);
    }

    if (!customerId || !principalAmount) {
      return NextResponse.json(
        { error: "customerId and principalAmount are required" },
        { status: 400 }
      );
    }

    // Validate customerId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return NextResponse.json(
        { error: "Invalid customerId format" },
        { status: 400 }
      );
    }

    const customer = await Customer.findById(customerId).select(
      "assignedEmployeeId"
    );
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const globalSettings = await InterestSettings.findOne().lean();
    const defaultDocCharge =
      globalSettings?.documentChargeEnabled === false
        ? 0
        : globalSettings?.documentChargePercent ?? 1;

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
          : round2(product.dailyInterestRate * 30); // products store a daily rate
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
          : defaultDocCharge;
    }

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

    const principal = round2(Number(principalAmount));
    if (!Number.isFinite(principal) || principal <= 0) {
      return NextResponse.json(
        { error: "Loan amount must be greater than 0" },
        { status: 400 }
      );
    }
    if (
      !Number.isInteger(productDuration) ||
      productDuration < 1 ||
      productDuration > 3650
    ) {
      return NextResponse.json(
        { error: "Loan duration must be a whole number of days" },
        { status: 400 }
      );
    }
    if (
      [
        productInterestRate,
        productDocCharge,
        resolvedLateInterestRate,
        resolvedGracePeriodDays,
      ].some((value) => !Number.isFinite(value) || value < 0)
    ) {
      return NextResponse.json(
        { error: "Rates, charges and grace period cannot be negative" },
        { status: 400 }
      );
    }

    const { totalInterestAmount, totalPayable, dailyInstallment } =
      computeLoanTerms(principal, productInterestRate, productDuration);
    const approveNow = Boolean(autoApprove) && auth.role === "admin";

    const loanData: Record<string, unknown> = {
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
      // Only disbursement makes a loan active, because it also creates the schedule
      status: approveNow ? "approved" : "pending",
      notes,
      guarantorName,
      guarantorNic,
      guarantorPhone,
      guarantorAddress,
      guarantorRelationship,
    };

    if (assignedEmployeeId && mongoose.Types.ObjectId.isValid(assignedEmployeeId)) {
      loanData.assignedEmployeeId = new mongoose.Types.ObjectId(assignedEmployeeId);
    } else if (customer.assignedEmployeeId) {
      loanData.assignedEmployeeId = customer.assignedEmployeeId;
    }

    // Only include loanProductId if it's provided
    if (loanProductId) {
      loanData.loanProductId = new mongoose.Types.ObjectId(loanProductId);
    }

    if (approveNow) {
      loanData.approvedAmount = principal;
      loanData.approvedBy = auth.name || "Admin";
      loanData.approvedAt = new Date();
    }

    const loan = await createWithCode(Loan, "loanId", "LN", 5, loanData);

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
    const {
      loanId,
      status,
      assignedEmployeeId,
      approvedAmount,
      approvalNotes,
      monthlyInterestRate,
      waiveAmount,
    } = body;

    if (!loanId || (!status && waiveAmount === undefined)) {
      return NextResponse.json(
        { error: "loanId and status are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const existingLoan = mongoose.Types.ObjectId.isValid(loanId)
      ? await Loan.findById(loanId)
      : null;
    if (!existingLoan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    if (waiveAmount !== undefined) {
      return await waiveArrears(
        existingLoan,
        Number(waiveAmount),
        approvalNotes,
        auth.name || "Admin"
      );
    }

    // A loan that was already paid out must not be approved, rejected or reset again
    const allowedFrom: Record<string, string[]> = {
      approved: ["pending"],
      rejected: ["pending", "approved"],
      cancelled: ["pending", "approved"],
    };
    if (!allowedFrom[status]?.includes(existingLoan.status)) {
      return NextResponse.json(
        {
          error: `A loan that is ${existingLoan.status} cannot be changed to ${status}.`,
        },
        { status: 400 }
      );
    }

    const update: Record<string, unknown> = { status };
    if (assignedEmployeeId) update.assignedEmployeeId = assignedEmployeeId;

    if (status === "approved") {
      const finalAmount = round2(
        Number(approvedAmount || existingLoan.principalAmount)
      );
      const interestRate =
        monthlyInterestRate !== undefined && monthlyInterestRate !== ""
          ? Number(monthlyInterestRate)
          : existingLoan.monthlyInterestRate ?? 10;
      if (!(finalAmount > 0) || !(interestRate >= 0)) {
        return NextResponse.json(
          { error: "Approved amount or interest rate is not valid" },
          { status: 400 }
        );
      }
      const terms = computeLoanTerms(
        finalAmount,
        interestRate,
        existingLoan.durationDays
      );
      Object.assign(update, terms, {
        approvedAmount: finalAmount,
        monthlyInterestRate: interestRate,
        dailyInterestRate: interestRate / 30,
        remainingBalance: terms.totalPayable,
        approvedBy: auth.name || "Admin",
        approvedAt: new Date(),
      });
    }
    if (approvalNotes) update.approvalNotes = approvalNotes;

    const loan = await Loan.findByIdAndUpdate(loanId, update, { new: true });

    await AuditLog.create({
      action:
        status === "approved"
          ? "APPROVE_LOAN"
          : status === "rejected"
            ? "REJECT_LOAN"
            : "CANCEL_LOAN",
      performedBy: auth.name || "Admin",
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

/** Writes off arrears: late interest first, then the oldest late installments. */
async function waiveArrears(
  loan: InstanceType<typeof Loan>,
  amount: number,
  reason: string | undefined,
  performedBy: string
) {
  if (!["active", "overdue"].includes(loan.status)) {
    return NextResponse.json(
      { error: "Only active or overdue loans have arrears to waive" },
      { status: 400 }
    );
  }
  const { schedules, today } = await loadAssessedSchedules(loan);
  const late = schedules.filter(
    (s) => slDay(s.dueDate) < today || unpaidLateInterest(s) > 0
  );
  const maxWaive = round2(
    late.reduce(
      (sum, s) => sum + unpaidLateInterest(s) + unpaidInstallment(s),
      0
    )
  );
  if (!Number.isFinite(amount) || amount <= 0 || amount > maxWaive + 0.005) {
    return NextResponse.json(
      {
        error: `Waive amount must be between Rs. 0.01 and the arrears of Rs. ${maxWaive.toLocaleString()}.`,
      },
      { status: 400 }
    );
  }

  let left = round2(amount);
  let interestWaived = 0;
  let installmentsWaived = 0;
  for (const schedule of late) {
    const part = Math.min(left, unpaidLateInterest(schedule));
    if (part <= 0) continue;
    schedule.lateInterestWaived = round2((schedule.lateInterestWaived || 0) + part);
    interestWaived = round2(interestWaived + part);
    left = round2(left - part);
  }
  for (const schedule of late) {
    const part = Math.min(left, unpaidInstallment(schedule));
    if (part <= 0) continue;
    schedule.amount = round2(schedule.amount - part);
    if (unpaidInstallment(schedule) === 0) schedule.status = "paid";
    installmentsWaived = round2(installmentsWaived + part);
    left = round2(left - part);
  }
  for (const schedule of schedules) {
    schedule.totalOutstanding = round2(
      unpaidInstallment(schedule) + unpaidLateInterest(schedule)
    );
  }

  const previousBalance = loan.remainingBalance;
  loan.remainingBalance = Math.max(0, round2(previousBalance - installmentsWaived));
  loan.totalPayable = round2(loan.totalPayable - installmentsWaived);
  if (loan.remainingBalance === 0) {
    loan.status = "settled";
  } else if (
    !schedules.some((s) => unpaidInstallment(s) > 0 && (s.overdueDays || 0) > 0)
  ) {
    loan.status = "active";
  }
  loan.markModified("remainingBalance");
  await loan.save();
  await Promise.all(schedules.map((s) => s.save()));

  await AuditLog.create({
    action: "WAIVE_ARREARS",
    entityType: "Loan",
    entityId: loan.loanId,
    previousValue: String(previousBalance),
    newValue: String(loan.remainingBalance),
    performedBy,
    remarks: `Waived Rs. ${round2(amount)} (late interest Rs. ${interestWaived}, installments Rs. ${installmentsWaived})${reason ? ` · ${reason}` : ""}`,
  });
  return NextResponse.json({ loan, interestWaived, installmentsWaived });
}
