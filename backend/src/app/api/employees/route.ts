import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import bcrypt from "bcryptjs";
import { requireAuth } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin", "employee"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Login required." },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const employees = await User.find({ role: "employee" })
      .select(
        "_id name email phone isActive basicSalary bankAccount bankName bankBranch commissionRate salaryEffectiveDate"
      )
      .sort({ name: 1 });
    return NextResponse.json({ employees });
  } catch (error) {
    console.error("GET /api/employees error:", error);
    return NextResponse.json(
      { error: "Failed to fetch employees" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const body = await req.json();
    const {
      name,
      email,
      phone,
      password,
      nic,
      joiningDate,
      whatsapp,
      address,
      basicSalary,
      bankName,
      bankBranch,
      bankAccount,
      isActive,
    } = body;

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { error: "Name, email, phone, and password are required" },
        { status: 400 }
      );
    }

    // Check if employee with email already exists
    const existingEmployee = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });
    if (existingEmployee) {
      return NextResponse.json(
        { error: "Employee with this email already exists" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new employee
    const employee = await User.create({
      name,
      email: String(email).trim().toLowerCase(),
      phone,
      password: hashedPassword,
      role: "employee",
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      nic: nic || "",
      joiningDate: joiningDate || "",
      whatsapp: whatsapp || "",
      address: address || "",
      basicSalary: basicSalary !== undefined ? Number(basicSalary) || 0 : 0,
      bankName: bankName || "",
      bankBranch: bankBranch || "",
      bankAccount: bankAccount || "",
    });

    // Never send the password hash to the browser
    const created: Record<string, unknown> = { ...employee.toObject() };
    delete created.password;

    return NextResponse.json(
      { employee: created },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/employees error:", error);
    return NextResponse.json(
      { error: "Failed to create employee" },
      { status: 500 }
    );
  }
}
