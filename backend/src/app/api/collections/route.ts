import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { Loan } from "@/models/Loan";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { createWithCode } from "@/utils/codes";
import { slDay, slDayRange } from "@/utils/dates";
import { loadAssessedSchedules } from "@/utils/loanLedger";
import { round2, unpaidInstallment, unpaidLateInterest } from "@/utils/loanMath";

function getSriLankaHour(): number {
  const now = new Date();
  const slTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    hour: "numeric",
    hourCycle: "h23",
  }).format(now);
  return Number(slTime);
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return authErrorResponse();
  }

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

    // from=YYYY-MM-DD (Sri Lanka date) and limit keep the list short for screens
    // that only need today's or the latest payments
    const from = searchParams.get("from");
    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from) && !isNaN(Date.parse(from))) {
      filter.collectedAt = { $gte: slDayRange(from).start };
    }
    const limit = Math.max(0, Math.floor(Number(searchParams.get("limit")) || 0));

    const collections = await Collection.find(filter)
      .populate("customerId", "customerId fullName phone nic")
      .populate("loanId", "loanId dailyInstallment remainingBalance principalAmount approvedAmount dailyInterestRate totalInterestAmount totalPayable")
      .populate("employeeId", "name")
      .sort({ collectedAt: -1 })
      .limit(limit);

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
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return authErrorResponse();
  }

  try {
    const body = await req.json();
    const { loanId, employeeId, amountPaid, paymentMethod, adminOverride, installmentDates, notes } = body;

    // Server-side 7:00 AM - 8:00 PM Sri Lanka Time restriction
    const currentHour = getSriLankaHour();
    if (!(adminOverride && auth.role === "admin") && (currentHour < 7 || currentHour >= 20)) {
      return NextResponse.json(
        {
          error:
            "Daily collections are only allowed between 7:00 AM and 8:00 PM (Asia/Colombo).",
        },
        { status: 403 }
      );
    }

    const paid = round2(Number(amountPaid));
    if (!loanId || amountPaid === undefined) {
      return NextResponse.json(
        { error: "loanId and amountPaid are required" },
        { status: 400 }
      );
    }
    if (!Number.isFinite(paid) || paid < 0) {
      return NextResponse.json(
        { error: "amountPaid must be 0 or more" },
        { status: 400 }
      );
    }

    await connectDB();
    const loan = mongoose.Types.ObjectId.isValid(loanId)
      ? await Loan.findById(loanId)
      : null;
    if (!loan || !["active", "overdue"].includes(loan.status)) {
      return NextResponse.json(
        { error: "Active loan not found" },
        { status: 404 }
      );
    }

    // Bring late interest up to date before the payment is allocated
    const { schedules } = await loadAssessedSchedules(loan);
    const lateInterestDue = round2(
      schedules.reduce((sum, s) => sum + unpaidLateInterest(s), 0)
    );
    const maxPayable = round2(loan.remainingBalance + lateInterestDue);
    if (paid > maxPayable + 0.005) {
      return NextResponse.json(
        {
          error: `Payment is more than the balance. The most that can be paid is Rs. ${maxPayable.toLocaleString()}.`,
        },
        { status: 400 }
      );
    }

    // The document charge is taken once, together with the first real payment
    let documentChargeAmount = 0;
    if (paid > 0 && !loan.documentChargePaid && loan.documentChargePercent > 0) {
      const docBaseAmount = loan.approvedAmount || loan.principalAmount || 0;
      documentChargeAmount = round2(
        (docBaseAmount * loan.documentChargePercent) / 100
      );
      loan.documentChargePaid = true;
    }

    const paymentAllocation: Array<{
      installmentNumber: number;
      type: "principal" | "late_interest";
      amount: number;
    }> = [];
    let remainingPayment = paid;
    let totalLateInterestPaid = 0;

    // Late interest first, oldest installment first
    for (const schedule of schedules) {
      const amount = Math.min(remainingPayment, unpaidLateInterest(schedule));
      if (amount <= 0) continue;
      schedule.lateInterestPaid = round2((schedule.lateInterestPaid || 0) + amount);
      remainingPayment = round2(remainingPayment - amount);
      totalLateInterestPaid = round2(totalLateInterestPaid + amount);
      paymentAllocation.push({
        installmentNumber: schedule.installmentNumber,
        type: "late_interest",
        amount,
      });
    }

    // Whatever is left pays installments, oldest first
    const totalPrincipalPaid = Math.min(remainingPayment, loan.remainingBalance);
    for (const schedule of schedules) {
      const amount = Math.min(remainingPayment, unpaidInstallment(schedule));
      if (amount <= 0) continue;
      schedule.paidAmount = round2(schedule.paidAmount + amount);
      schedule.status = unpaidInstallment(schedule) === 0 ? "paid" : "partial";
      remainingPayment = round2(remainingPayment - amount);
      paymentAllocation.push({
        installmentNumber: schedule.installmentNumber,
        type: "principal",
        amount,
      });
    }

    loan.remainingBalance = Math.max(
      0,
      round2(loan.remainingBalance - totalPrincipalPaid)
    );
    // Older schedules can differ from the balance by a few cents of rounding
    if (
      schedules.length > 0 &&
      loan.remainingBalance < 1 &&
      schedules.every((s) => unpaidInstallment(s) === 0)
    ) {
      loan.remainingBalance = 0;
    }
    if (loan.remainingBalance === 0) {
      for (const schedule of schedules) {
        schedule.amount = Math.min(schedule.amount, schedule.paidAmount);
        schedule.status = "paid";
      }
      loan.status = "completed";
    } else {
      const today = slDay();
      const stillLate = schedules.some(
        (s) =>
          unpaidInstallment(s) > 0 &&
          slDay(s.dueDate) < today &&
          (s.overdueDays || 0) > 0
      );
      if (loan.status === "overdue" && !stillLate) loan.status = "active";
    }

    for (const schedule of schedules) {
      schedule.totalOutstanding = round2(
        unpaidInstallment(schedule) + unpaidLateInterest(schedule)
      );
    }

    const totalReceived = round2(paid + documentChargeAmount);
    const status =
      paid === 0
        ? "missed"
        : loan.remainingBalance > 0 && paid < loan.dailyInstallment
          ? "partial"
          : "paid";

    // An employee always records under their own name
    const collectorId =
      auth.role === "employee"
        ? auth.userId
        : mongoose.Types.ObjectId.isValid(employeeId)
          ? employeeId
          : loan.assignedEmployeeId;

    // Saved first: it fails if another payment changed this loan in the meantime,
    // so nothing else is written for a payment that did not go through.
    loan.markModified("remainingBalance");
    await loan.save();
    await Promise.all(schedules.map((s) => s.save()));

    const collection = await createWithCode(
      Collection,
      "receiptNumber",
      "RCP",
      6,
      {
        loanId: loan._id,
        customerId: loan.customerId,
        employeeId: collectorId,
        amountPaid: paid,
        expectedPayment: loan.dailyInstallment,
        principalPaid: totalPrincipalPaid,
        lateInterestPaid: totalLateInterestPaid,
        documentChargeAmount,
        totalReceived,
        balanceAfter: loan.remainingBalance,
        paymentMethod: paymentMethod || "cash",
        status,
        paymentAllocation,
        installmentDates,
        notes,
      }
    );

    return NextResponse.json({ collection, loan, paymentAllocation }, { status: 201 });
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError) {
      return NextResponse.json(
        {
          error:
            "Another payment was saved for this loan at the same time. Please refresh and try again.",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/collections error:", error);
    return NextResponse.json(
      { error: "Failed to record collection" },
      { status: 500 }
    );
  }
}
