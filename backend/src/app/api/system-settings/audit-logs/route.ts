import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { AuditLog } from "@/models/AuditLog";
import { requireAdmin, authErrorResponse } from "@/utils/auth";
import { escapeRegex } from "@/utils/codes";

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    await connectDB();
    const search = req.nextUrl.searchParams.get("search")?.trim() || "";
    const limit = Math.min(200, Math.max(10, Number(req.nextUrl.searchParams.get("limit") || 50)));

    const query: Record<string, unknown> = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { action: regex },
        { entityType: regex },
        { entityId: regex },
        { performedBy: regex },
        { remarks: regex },
      ];
    }

    const logs = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("GET /api/system-settings/audit-logs error:", error);
    return NextResponse.json(
      { error: "Failed to fetch audit logs" },
      { status: 500 }
    );
  }
}
