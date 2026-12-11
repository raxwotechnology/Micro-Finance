import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { SystemSettings } from "@/models/SystemSettings";

export async function GET() {
  try {
    await connectDB();
    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = await SystemSettings.create({});
    }
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/system-settings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch system settings" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    await connectDB();

    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = await SystemSettings.create(body);
    } else {
      Object.assign(settings, body);
      await settings.save();
    }

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("POST /api/system-settings error:", error);
    return NextResponse.json(
      { error: "Failed to save system settings" },
      { status: 500 }
    );
  }
}
