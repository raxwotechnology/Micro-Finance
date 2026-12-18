import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Holiday } from "@/models/Holiday";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { shiftActiveSchedulesForHoliday } from "@/utils/holidays";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const { id } = await context.params;
    await connectDB();

    const holiday = await Holiday.findByIdAndDelete(id);
    if (!holiday) {
      return NextResponse.json({ error: "Holiday not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "DELETE_COMPANY_HOLIDAY",
      entityType: "Holiday",
      entityId: id,
      performedBy: admin.name || "Admin",
      previousValue: `${holiday.title} (${holiday.date})`,
      remarks: `Removed holiday ${holiday.title} (${holiday.date})`,
    });

    return NextResponse.json({ message: "Holiday removed successfully" });
  } catch (error) {
    console.error("DELETE /api/holidays/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete holiday" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const { id } = await context.params;
    await connectDB();

    const holiday = await Holiday.findById(id);
    if (!holiday) {
      return NextResponse.json({ error: "Holiday not found" }, { status: 404 });
    }

    const shiftResult = await shiftActiveSchedulesForHoliday(holiday.date);
    holiday.scheduleShifted = true;
    holiday.shiftedLoansCount =
      (holiday.shiftedLoansCount || 0) + shiftResult.shiftedLoansCount;
    holiday.shiftedInstallmentsCount =
      (holiday.shiftedInstallmentsCount || 0) +
      shiftResult.shiftedInstallmentsCount;
    await holiday.save();

    await AuditLog.create({
      action: "SHIFT_SCHEDULES_FOR_HOLIDAY",
      entityType: "Holiday",
      entityId: holiday._id.toString(),
      performedBy: admin.name || "Admin",
      newValue: holiday.date,
      remarks: `Shifted ${shiftResult.shiftedInstallmentsCount} installment(s) across ${shiftResult.shiftedLoansCount} loan(s) for ${holiday.date}`,
    });

    return NextResponse.json({
      holiday,
      shiftResult,
      message: `Shifted ${shiftResult.shiftedInstallmentsCount} installment(s) across ${shiftResult.shiftedLoansCount} loan(s).`,
    });
  } catch (error) {
    console.error("POST /api/holidays/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to shift schedules for holiday" },
      { status: 500 }
    );
  }
}
