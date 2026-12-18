import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { CommissionSettings } from "@/models/CommissionSettings";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

async function getOrCreateSettings() {
  let settings = await CommissionSettings.findOne();
  if (!settings) {
    settings = await CommissionSettings.create({});
  }
  return settings;
}

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const settings = await getOrCreateSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/salary/commission-settings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch commission settings" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return authErrorResponse("Unauthorized. Admin access required.", 401);
  try {
    await connectDB();
    const body = await req.json();
    const settings = await getOrCreateSettings();

    if (body.method !== undefined) settings.method = body.method;
    if (body.percentageRate !== undefined) {
      settings.percentageRate = Number(body.percentageRate) || 0;
    }
    if (body.fixedPerCollection !== undefined) {
      settings.fixedPerCollection = Number(body.fixedPerCollection) || 0;
    }
    if (body.monthlyTargetBonus !== undefined) {
      settings.monthlyTargetBonus = Number(body.monthlyTargetBonus) || 0;
    }

    await settings.save();
    return NextResponse.json({ settings, message: "Commission settings saved" });
  } catch (error) {
    console.error("POST /api/salary/commission-settings error:", error);
    return NextResponse.json(
      { error: "Failed to save commission settings" },
      { status: 500 }
    );
  }
}
