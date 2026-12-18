import { NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { hashPassword } from "@/utils/auth";

export async function GET() {
  try {
    await connectDB();

    if (process.env.NODE_ENV === "production") {
      const userCount = await User.countDocuments();
      if (userCount > 0) {
        return NextResponse.json(
          { error: "Seed endpoint is disabled once users exist in production" },
          { status: 403 }
        );
      }
    }

    const adminEmail = "admin@microfinance.lk";
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedAdminPassword = await hashPassword("admin123");
      await User.create({
        name: "System Admin",
        email: adminEmail,
        phone: "0770000000",
        password: hashedAdminPassword,
        role: "admin",
        isActive: true,
      });
    }

    const employeeEmail = "employee@microfinance.lk";
    const existingEmployee = await User.findOne({ email: employeeEmail });
    if (!existingEmployee) {
      const hashedEmployeePassword = await hashPassword("employee123");
      await User.create({
        name: "Field Officer (Employee A)",
        email: employeeEmail,
        phone: "0771112233",
        password: hashedEmployeePassword,
        role: "employee",
        isActive: true,
      });
    }

    const customerEmail = "customer@microfinance.lk";
    const existingCustomer = await User.findOne({ email: customerEmail });
    if (!existingCustomer) {
      const hashedCustomerPassword = await hashPassword("customer123");
      await User.create({
        name: "Kamal Perera (Customer)",
        email: customerEmail,
        phone: "0771234567",
        password: hashedCustomerPassword,
        role: "customer",
        isActive: true,
      });
    }

    return NextResponse.json(
      {
        message: "Seed completed",
        admin: {
          email: adminEmail,
          status: existingAdmin ? "already exists" : "created",
        },
        employee: {
          email: employeeEmail,
          status: existingEmployee ? "already exists" : "created",
        },
        customer: {
          email: customerEmail,
          status: existingCustomer ? "already exists" : "created",
        },
      },
      { status: existingAdmin && existingEmployee && existingCustomer ? 200 : 201 }
    );
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "Seed failed", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
