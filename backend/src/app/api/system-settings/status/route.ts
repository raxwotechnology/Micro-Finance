import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Customer } from "@/models/Customer";
import { Loan } from "@/models/Loan";
import { Collection } from "@/models/Collection";
import { User } from "@/models/User";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    await connectDB();
    const dbConnected = mongoose.connection.readyState === 1;

    const [usersCount, customersCount, loansCount, collectionsCount] =
      await Promise.all([
        User.countDocuments(),
        Customer.countDocuments(),
        Loan.countDocuments(),
        Collection.countDocuments(),
      ]);

    return NextResponse.json({
      databaseStatus: dbConnected ? "Online" : "Offline",
      apiStatus: "Online",
      timestamp: new Date().toISOString(),
      counts: {
        users: usersCount,
        customers: customersCount,
        loans: loansCount,
        collections: collectionsCount,
      },
    });
  } catch (error) {
    console.error("GET /api/system-settings/status error:", error);
    return NextResponse.json(
      {
        databaseStatus: "Offline",
        apiStatus: "Degraded",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
