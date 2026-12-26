import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { User } from "@/models/User";
import { hashPassword, requireAuth, authErrorResponse } from "@/utils/auth";
import { createWithCode, escapeRegex } from "@/utils/codes";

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
      const regex = new RegExp(escapeRegex(q), "i");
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

    const customer = await createWithCode(Customer, "customerId", "CUST", 4, {
      ...body,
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
    // The code and the linked login must not change through this form
    const { id, newPassword, _id, customerId, userId, password, ...updates } =
      body;
    void _id;
    void customerId;
    void userId;
    void password;

    if (!id) {
      return NextResponse.json(
        { error: "Customer id is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await Customer.findById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const wantedPassword =
      typeof newPassword === "string" ? newPassword.trim() : "";
    const email = String(updates.email ?? existing.email ?? "")
      .trim()
      .toLowerCase();
    if (updates.assignedEmployeeId === "") updates.assignedEmployeeId = null;

    // Only this customer's own login may be changed, never another account
    // that happens to use the same email
    let login = existing.userId
      ? await User.findOne({ _id: existing.userId, role: "customer" })
      : null;
    if (!login && email) {
      login = await User.findOne({ email, role: "customer" });
      const otherCustomer =
        login &&
        (await Customer.exists({ userId: login._id, _id: { $ne: existing._id } }));
      if (otherCustomer) login = null;
    }
    if (email && (wantedPassword || (login && login.email !== email))) {
      const emailOwner = await User.findOne({ email });
      if (emailOwner && String(emailOwner._id) !== String(login?._id)) {
        return NextResponse.json(
          { error: "This email is already used by another account" },
          { status: 409 }
        );
      }
    }
    if (wantedPassword && !login && !email) {
      return NextResponse.json(
        { error: "Add an email for this customer before setting a password" },
        { status: 400 }
      );
    }

    const loginUserId = login?._id;
    const customer = await Customer.findByIdAndUpdate(
      id,
      { ...updates, ...(loginUserId ? { userId: loginUserId } : {}) },
      { new: true }
    ).populate("assignedEmployeeId", "name email");

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    if (login) {
      if (email) login.email = email;
      if (wantedPassword) login.password = await hashPassword(wantedPassword);
      await login.save();
    } else if (wantedPassword) {
      const user = await User.create({
        name: customer.fullName,
        email,
        phone: customer.phone,
        password: await hashPassword(wantedPassword),
        role: "customer",
        isActive: true,
      });
      await Customer.updateOne({ _id: customer._id }, { userId: user._id });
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
