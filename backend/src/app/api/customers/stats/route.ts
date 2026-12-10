import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const totalCustomers = await Customer.countDocuments({ isActive: true });
    const activeCustomers = await Customer.countDocuments({ isActive: true, accountStatus: "active" });
    
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    
    const newThisMonth = await Customer.countDocuments({
      isActive: true,
      createdAt: { $gte: thisMonth },
    });

    const inactiveCustomers = await Customer.countDocuments({ isActive: true, accountStatus: "inactive" });

    const stats = {
      totalCustomers,
      activeCustomers,
      newThisMonth,
      inactiveCustomers,
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/customers/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer stats" },
      { status: 500 }
    );
  }
}
