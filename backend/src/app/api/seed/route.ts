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

    return NextResponse.json(
      {
        message: "Seed completed",
        admin: {
          email: adminEmail,
          status: existingAdmin ? "already exists" : "created",
        },
      },
      { status: existingAdmin ? 200 : 201 }
    );
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "Seed failed", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
