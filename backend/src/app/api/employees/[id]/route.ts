import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { Customer } from "@/models/Customer";
import { requireAdmin, authErrorResponse, hashPassword } from "@/utils/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { id } = await params;
    const employee = await User.findById(id).select("-password").populate("assignedCustomers");
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json({ employee });
  } catch (error) {
    console.error("GET /api/employees/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const {
      name,
      email,
      phone,
      isActive,
      nic,
      joiningDate,
      whatsapp,
      address,
      basicSalary,
      bankAccount,
      bankName,
      bankBranch,
      commissionRate,
      salaryEffectiveDate,
      password,
    } = body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = String(email).trim().toLowerCase();
    if (phone !== undefined) updates.phone = phone;
    if (isActive !== undefined) updates.isActive = isActive;
    if (nic !== undefined) updates.nic = nic;
    if (joiningDate !== undefined) updates.joiningDate = joiningDate;
    if (whatsapp !== undefined) updates.whatsapp = whatsapp;
    if (address !== undefined) updates.address = address;
    if (basicSalary !== undefined) updates.basicSalary = Number(basicSalary) || 0;
    if (bankAccount !== undefined) updates.bankAccount = bankAccount;
    if (bankName !== undefined) updates.bankName = bankName;
    if (bankBranch !== undefined) updates.bankBranch = bankBranch;
    if (commissionRate !== undefined) updates.commissionRate = Number(commissionRate) || 0;
    if (salaryEffectiveDate !== undefined) updates.salaryEffectiveDate = salaryEffectiveDate;
    if (password && String(password).trim().length >= 6) {
      updates.password = await hashPassword(String(password).trim());
    }

    const employee = await User.findByIdAndUpdate(id, updates, {
      new: true,
      strict: false,
    }).select("-password");

    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("PATCH /api/employees/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update employee" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const { id } = await params;
    const employee = await User.findByIdAndDelete(id);
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/employees/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete employee" },
      { status: 500 }
    );
  }
}
