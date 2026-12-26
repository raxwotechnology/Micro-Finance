import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { requireAuth, authErrorResponse } from "@/utils/auth";
import { slDateKey, slMonthRange } from "@/utils/dates";

export async function GET(req: NextRequest) {
  if (!requireAuth(req, ["admin", "employee"])) return authErrorResponse();
  try {
    await connectDB();

    const totalCustomers = await Customer.countDocuments({ isActive: true });
    const activeCustomers = await Customer.countDocuments({ isActive: true, accountStatus: "active" });
    
    const { start: thisMonth } = slMonthRange(slDateKey().slice(0, 7))!;
    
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
