import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Holiday } from "@/models/Holiday";
import { HolidayConfig } from "@/models/HolidayConfig";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, requireAuth, authErrorResponse } from "@/utils/auth";
import { shiftActiveSchedulesForHoliday } from "@/utils/holidays";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee", "customer"])) {
    return authErrorResponse();
  }
  try {
    await connectDB();
    const [holidays, existingConfig] = await Promise.all([
      Holiday.find().sort({ date: 1 }),
      HolidayConfig.findOne(),
    ]);

    const config = existingConfig || (await HolidayConfig.create({}));

    return NextResponse.json({ holidays, config });
  } catch (error) {
    console.error("GET /api/holidays error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company holidays" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const body = await req.json();
    const {
      date,
      title,
      type = "company",
      notes,
      autoShift = true,
    } = body;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Valid date (YYYY-MM-DD) is required" },
        { status: 400 }
      );
    }

    if (!title || !String(title).trim()) {
      return NextResponse.json(
        { error: "Holiday title is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await Holiday.findOne({ date });
    if (existing) {
      return NextResponse.json(
        { error: `A holiday already exists on ${date}` },
        { status: 409 }
      );
    }

    let shiftResult = { shiftedLoansCount: 0, shiftedInstallmentsCount: 0 };
    if (autoShift) {
      shiftResult = await shiftActiveSchedulesForHoliday(date);
    }

    const holiday = await Holiday.create({
      date,
      title: String(title).trim(),
      type: type === "public" ? "public" : "company",
      notes: notes ? String(notes).trim() : undefined,
      scheduleShifted: Boolean(autoShift),
      shiftedLoansCount: shiftResult.shiftedLoansCount,
      shiftedInstallmentsCount: shiftResult.shiftedInstallmentsCount,
      createdBy: admin.name || "Admin",
    });

    await AuditLog.create({
      action: "CREATE_COMPANY_HOLIDAY",
      entityType: "Holiday",
      entityId: holiday._id.toString(),
      performedBy: admin.name || "Admin",
      newValue: `${holiday.title} (${date})`,
      remarks: `Shifted ${shiftResult.shiftedInstallmentsCount} installment(s) across ${shiftResult.shiftedLoansCount} loan(s)`,
    });

    return NextResponse.json(
      {
        holiday,
        shiftResult,
        message: autoShift
          ? `Holiday added and ${shiftResult.shiftedInstallmentsCount} installment(s) shifted forward across ${shiftResult.shiftedLoansCount} loan(s).`
          : "Holiday added without shifting existing schedules.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/holidays error:", error);
    return NextResponse.json(
      { error: "Failed to create company holiday" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const body = await req.json();
    const {
      weeklyOffDays,
      autoShiftSchedulesOnDisburse,
      excludeHolidaysFromArrears,
    } = body;

    await connectDB();
    let config = await HolidayConfig.findOne();
    if (!config) {
      config = new HolidayConfig();
    }

    if (Array.isArray(weeklyOffDays)) {
      config.weeklyOffDays = weeklyOffDays
        .map(Number)
        .filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6);
    }

    if (typeof autoShiftSchedulesOnDisburse === "boolean") {
      config.autoShiftSchedulesOnDisburse = autoShiftSchedulesOnDisburse;
    }

    if (typeof excludeHolidaysFromArrears === "boolean") {
      config.excludeHolidaysFromArrears = excludeHolidaysFromArrears;
    }

    await config.save();

    return NextResponse.json({
      config,
      message: "Holiday rules updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/holidays error:", error);
    return NextResponse.json(
      { error: "Failed to update holiday rules" },
      { status: 500 }
    );
  }
}
