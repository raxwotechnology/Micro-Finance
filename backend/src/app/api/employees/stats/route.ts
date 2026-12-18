import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { User } from "@/models/User";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();

    const totalEmployees = await User.countDocuments({ role: "employee", isActive: true });
    const activeEmployees = await User.countDocuments({ role: "employee", isActive: true });

    const stats = {
      totalEmployees,
      activeEmployees,
      presentToday: activeEmployees, // Simplified - would need attendance tracking
      onLeave: 0, // Would need leave tracking
    };

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("GET /api/employees/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee stats" },
      { status: 500 }
    );
  }
}
