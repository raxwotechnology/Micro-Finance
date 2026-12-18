import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { Customer } from "@/models/Customer";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const { assignedCustomers } = body;

    // Update employee's assigned customers
    const employee = await User.findByIdAndUpdate(
      id,
      { assignedCustomers },
      { new: true }
    ).populate("assignedCustomers");

    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    // Update customers to set assignedEmployeeId
    await Customer.updateMany(
      { _id: { $in: assignedCustomers } },
      { assignedEmployeeId: id }
    );

    // Clear assignedEmployeeId from customers not in the list
    await Customer.updateMany(
      { _id: { $nin: assignedCustomers }, assignedEmployeeId: id },
      { assignedEmployeeId: null }
    );

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("PATCH /api/employees/[id]/assign-customers error:", error);
    return NextResponse.json(
      { error: "Failed to assign customers" },
      { status: 500 }
    );
  }
}
