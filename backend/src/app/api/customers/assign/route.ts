import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { AuditLog } from "@/models/AuditLog";
import mongoose from "mongoose";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    const body = await req.json();
    const { customerIds, employeeId, remarks } = body;

    if (!Array.isArray(customerIds) || customerIds.length === 0) {
      return NextResponse.json(
        { error: "customerIds array is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const assignedDate = new Date().toISOString().split("T")[0];

    for (const cid of customerIds) {
      // Check if cid is a valid MongoDB ObjectId
      let existing;
      if (mongoose.Types.ObjectId.isValid(cid)) {
        existing = await Customer.findById(cid);
      }
      // If not found or not a valid ObjectId, try by customerId
      if (!existing) {
        existing = await Customer.findOne({ customerId: cid });
      }
      if (!existing) continue;

      const prevEmp = existing.assignedEmployeeId
        ? existing.assignedEmployeeId.toString()
        : "Unassigned";

      // Convert employeeId to ObjectId if provided (null/empty clears assignment)
      const hasEmployee =
        !!employeeId && mongoose.Types.ObjectId.isValid(String(employeeId));
      const employeeObjectId = hasEmployee
        ? new mongoose.Types.ObjectId(String(employeeId))
        : undefined;

      existing.assignedEmployeeId = employeeObjectId;
      existing.assignedDate = hasEmployee ? assignedDate : undefined;
      await existing.save();

      try {
        await AuditLog.create({
          action: employeeId ? "ASSIGN_EMPLOYEE" : "REMOVE_ASSIGNMENT",
          entityType: "Customer",
          entityId: existing.customerId,
          previousValue: prevEmp,
          newValue: employeeId || "Unassigned",
          remarks: remarks || "Customer assignment updated",
        });
      } catch (auditError) {
        console.error("Failed to create audit log:", auditError);
        // Continue even if audit log fails
      }
    }

    return NextResponse.json({
      message: `Updated assignment for ${customerIds.length} customer(s)`,
    });
  } catch (error) {
    console.error("POST /api/customers/assign error:", error);
    return NextResponse.json(
      { error: "Failed to assign customers" },
      { status: 500 }
    );
  }
}
