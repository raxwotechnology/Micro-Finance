import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { User } from "@/models/User";
import { hashPassword, requireAuth, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const assignedEmployeeId = searchParams.get("assignedEmployeeId");
    const accountStatus = searchParams.get("accountStatus");
    const verificationStatus = searchParams.get("verificationStatus");
    const q = searchParams.get("q");

    const filter: Record<string, unknown> = { isActive: true };
    if (assignedEmployeeId) filter.assignedEmployeeId = assignedEmployeeId;
    if (accountStatus) filter.accountStatus = accountStatus;
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (q) {
      const regex = new RegExp(q, "i");
      filter.$or = [
        { customerId: regex },
        { fullName: regex },
        { nic: regex },
        { phone: regex },
      ];
    }

    const customers = await Customer.find(filter)
      .populate("assignedEmployeeId", "name email")
      .lean()
      .sort({ createdAt: -1 });

    // Ensure assignedEmployeeId is always present in response
    const customersWithEmployee = customers.map(c => ({
      ...c,
      assignedEmployeeId: c.assignedEmployeeId || null
    }));

    return NextResponse.json({ customers: customersWithEmployee });
  } catch (error) {
    console.error("GET /api/customers error:", error);
    return NextResponse.json(
      { error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const body = await req.json();
    const { fullName, nic, phone, address, email, password } = body;

    if (!fullName || !nic || !phone || !address) {
      return NextResponse.json(
        { error: "Full name, NIC, phone, and address are required" },
        { status: 400 }
      );
    }

    await connectDB();
    
    // Check for duplicate NIC or phone
    const existingDuplicate = await Customer.findOne({
      $or: [{ nic: nic.trim() }, { phone: phone.trim() }],
    });
    if (existingDuplicate) {
      return NextResponse.json(
        {
          error: `Duplicate detected: A customer with this NIC or Mobile already exists (${existingDuplicate.customerId}).`,
        },
        { status: 409 }
      );
    }

    // If email and password provided, create User account
    let userId;
    if (email && password) {
      // Check if email already exists in User collection
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return NextResponse.json(
          { error: "Email already registered" },
          { status: 409 }
        );
      }

      const hashedPassword = await hashPassword(password);
      const user = await User.create({
        name: fullName,
        email: email.toLowerCase(),
        phone,
        password: hashedPassword,
        role: "customer",
        isActive: true,
      });
      userId = user._id;
    }

    const count = await Customer.countDocuments();
    const customerId = `CUST-${String(count + 1).padStart(4, "0")}`;

    const customer = await Customer.create({
      ...body,
      customerId,
      userId,
      monthlyIncome: Number(body.monthlyIncome) || 0,
      otherIncome: Number(body.otherIncome) || 0,
      monthlyExpenses: Number(body.monthlyExpenses) || 0,
      dailyIncome: Number(body.dailyIncome) || 0,
      assignedEmployeeId: body.assignedEmployeeId || undefined,
      accountStatus: "active",
      verificationStatus: "pending",
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error("POST /api/customers error:", error);
    return NextResponse.json(
      { error: "Failed to create customer" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    const body = await req.json();
    const { id, newPassword, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Customer id is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const customer = await Customer.findByIdAndUpdate(id, updates, {
      new: true,
    }).populate("assignedEmployeeId", "name email");

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    if (newPassword && typeof newPassword === "string" && newPassword.trim().length > 0) {
      const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);
      await User.findOneAndUpdate(
        { $or: [{ customerId: customer._id }, ...(customer.email ? [{ email: customer.email }] : [])] },
        { password: hashedPassword }
      );
    }

    return NextResponse.json({ customer });
  } catch (error) {
    console.error("PATCH /api/customers error:", error);
    return NextResponse.json(
      { error: "Failed to update customer" },
      { status: 500 }
    );
  }
}
