import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { User } from "@/models/User";
import { requireAdmin } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");

    const targetDateStr =
      dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
        ? dateParam
        : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(
            new Date()
          );

    // Build Sri Lanka (+05:30) day range
    const startOfDay = new Date(`${targetDateStr}T00:00:00+05:30`);
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const collections = await Collection.find({
      collectedAt: { $gte: startOfDay, $lt: endOfDay },
      status: { $in: ["paid", "partial"] },
    })
      .populate("employeeId", "name employeeId email")
      .lean();

    // Also load active employees so employees with 0 collections can be seen if needed,
    // or group all collections by employeeId
    const allEmployees = await User.find({ role: "employee", isActive: true })
      .select("_id name employeeId")
      .lean();

    const summaryMap = new Map<
      string,
      {
        employeeId: string;
        employeeCode: string;
        name: string;
        receiptsCount: number;
        installmentAndDiAmount: number;
        documentChargeAmount: number;
        totalCollected: number;
      }
    >();

    for (const emp of allEmployees) {
      const id = String(emp._id);
      summaryMap.set(id, {
        employeeId: id,
        employeeCode: (emp as any).employeeId || "-",
        name: emp.name || "Employee",
        receiptsCount: 0,
        installmentAndDiAmount: 0,
        documentChargeAmount: 0,
        totalCollected: 0,
      });
    }

    for (const coll of collections) {
      const emp = coll.employeeId as any;
      const key = emp?._id ? String(emp._id) : "unassigned";
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          employeeId: key,
          employeeCode: emp?.employeeId || "-",
          name: emp?.name || "Admin / Unassigned",
          receiptsCount: 0,
          installmentAndDiAmount: 0,
          documentChargeAmount: 0,
          totalCollected: 0,
        });
      }

      const entry = summaryMap.get(key)!;
      entry.receiptsCount += 1;
      entry.installmentAndDiAmount =
        Math.round((entry.installmentAndDiAmount + (coll.amountPaid || 0)) * 100) / 100;
      entry.documentChargeAmount =
        Math.round((entry.documentChargeAmount + (coll.documentChargeAmount || 0)) * 100) / 100;
      entry.totalCollected =
        Math.round((entry.totalCollected + (coll.totalReceived || 0)) * 100) / 100;
    }

    const employees = Array.from(summaryMap.values()).sort(
      (a, b) => b.totalCollected - a.totalCollected || a.name.localeCompare(b.name)
    );

    const grandTotal = employees.reduce(
      (acc, emp) => ({
        receiptsCount: acc.receiptsCount + emp.receiptsCount,
        installmentAndDiAmount:
          Math.round((acc.installmentAndDiAmount + emp.installmentAndDiAmount) * 100) / 100,
        documentChargeAmount:
          Math.round((acc.documentChargeAmount + emp.documentChargeAmount) * 100) / 100,
        totalCollected:
          Math.round((acc.totalCollected + emp.totalCollected) * 100) / 100,
      }),
      {
        receiptsCount: 0,
        installmentAndDiAmount: 0,
        documentChargeAmount: 0,
        totalCollected: 0,
      }
    );

    return NextResponse.json({
      date: targetDateStr,
      employees,
      grandTotal,
    });
  } catch (error) {
    console.error("GET /api/dashboard/employee-collections error:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee daily collections" },
      { status: 500 }
    );
  }
}
