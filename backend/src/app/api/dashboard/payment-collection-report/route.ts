import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/db";
import { Collection } from "@/models/Collection";
import { LoanProduct } from "@/models/LoanProduct";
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
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const employeeIdParam = searchParams.get("employeeId");

    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Colombo",
    }).format(new Date());

    const fromDateStr =
      fromParam && /^\d{4}-\d{2}-\d{2}$/.test(fromParam) ? fromParam : todayStr;
    const toDateStr =
      toParam && /^\d{4}-\d{2}-\d{2}$/.test(toParam) ? toParam : fromDateStr;

    const startOfRange = new Date(`${fromDateStr}T00:00:00+05:30`);
    const endOfRange = new Date(
      new Date(`${toDateStr}T00:00:00+05:30`).getTime() + 24 * 60 * 60 * 1000
    );

    const filter: Record<string, unknown> = {
      collectedAt: { $gte: startOfRange, $lt: endOfRange },
      status: { $in: ["paid", "partial"] },
    };

    if (employeeIdParam && mongoose.Types.ObjectId.isValid(employeeIdParam)) {
      filter.employeeId = new mongoose.Types.ObjectId(employeeIdParam);
    }

    const [collections, products, employees] = await Promise.all([
      Collection.find(filter)
        .populate("customerId", "customerId fullName phone")
        .populate("employeeId", "name employeeId")
        .populate({
          path: "loanId",
          select:
            "loanId principalAmount approvedAmount dailyInterestRate dailyInstallment loanProductId",
          populate: {
            path: "loanProductId",
            model: LoanProduct,
            select: "name",
          },
        })
        .sort({ collectedAt: 1 })
        .lean(),
      LoanProduct.find().select("_id name").sort({ name: 1 }).lean(),
      User.find({ role: "employee", isActive: true })
        .select("_id name employeeId")
        .sort({ name: 1 })
        .lean(),
    ]);

    type ReportRow = {
      id: string;
      docNo: string;
      date: string;
      customerName: string;
      customerPhone: string;
      paidCapital: number;
      paidInterest: number;
      totalPaid: number;
    };

    const groupMap = new Map<
      string,
      {
        productName: string;
        rows: ReportRow[];
        subTotal: {
          paidCapital: number;
          paidInterest: number;
          totalPaid: number;
        };
      }
    >();

    for (const prod of products) {
      groupMap.set(prod.name, {
        productName: prod.name,
        rows: [],
        subTotal: { paidCapital: 0, paidInterest: 0, totalPaid: 0 },
      });
    }

    const empSummaryMap = new Map<
      string,
      {
        employeeId: string;
        employeeCode: string;
        name: string;
        receiptsCount: number;
        paidCapital: number;
        paidInterest: number;
        docCharges: number;
        totalCollected: number;
      }
    >();

    for (const emp of employees) {
      const id = String(emp._id);
      empSummaryMap.set(id, {
        employeeId: id,
        employeeCode: (emp as any).employeeId || "-",
        name: emp.name || "Employee",
        receiptsCount: 0,
        paidCapital: 0,
        paidInterest: 0,
        docCharges: 0,
        totalCollected: 0,
      });
    }

    for (const coll of collections) {
      const loan = coll.loanId as any;
      const customer = coll.customerId as any;
      const emp = coll.employeeId as any;
      const productName = loan?.loanProductId?.name || "General Loan";

      if (!groupMap.has(productName)) {
        groupMap.set(productName, {
          productName,
          rows: [],
          subTotal: { paidCapital: 0, paidInterest: 0, totalPaid: 0 },
        });
      }

      const amountPaid = Number(coll.amountPaid || 0);
      const totalPaid = Number(coll.totalReceived ?? amountPaid);

      // Split amountPaid into Capital & Interest using the loan's daily rate ratio
      const principal = Number(loan?.principalAmount || loan?.approvedAmount || 0);
      const dailyRate = Number(loan?.dailyInterestRate || 0);
      const dailyInstallment = Number(loan?.dailyInstallment || 0);
      const interestPerDay = Math.round(principal * (dailyRate / 100) * 100) / 100;
      const capitalPerDay = Math.max(
        0,
        Math.round((dailyInstallment - interestPerDay) * 100) / 100
      );

      let paidCapital = amountPaid;
      let paidInterest = 0;

      if (dailyInstallment > 0 && interestPerDay > 0) {
        const capitalRatio = capitalPerDay / dailyInstallment;
        paidCapital = Math.round(amountPaid * capitalRatio * 100) / 100;
        paidInterest = Math.max(
          0,
          Math.round((amountPaid - paidCapital) * 100) / 100
        );
      }

      const dateStr = coll.collectedAt
        ? new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Colombo",
          }).format(new Date(coll.collectedAt))
        : fromDateStr;

      const docNo = loan?.loanId
        ? String(loan.loanId).replace("LN-", "")
        : coll.receiptNumber;

      const group = groupMap.get(productName)!;
      group.rows.push({
        id: String(coll._id),
        docNo,
        date: dateStr,
        customerName: customer?.fullName || "Unknown",
        customerPhone: customer?.phone || "-",
        paidCapital,
        paidInterest,
        totalPaid,
      });

      group.subTotal.paidCapital =
        Math.round((group.subTotal.paidCapital + paidCapital) * 100) / 100;
      group.subTotal.paidInterest =
        Math.round((group.subTotal.paidInterest + paidInterest) * 100) / 100;
      group.subTotal.totalPaid =
        Math.round((group.subTotal.totalPaid + totalPaid) * 100) / 100;

      // Update employee-wise summary
      const empKey = emp?._id ? String(emp._id) : "unassigned";
      if (!empSummaryMap.has(empKey)) {
        empSummaryMap.set(empKey, {
          employeeId: empKey,
          employeeCode: emp?.employeeId || "-",
          name: emp?.name || "Admin / Unassigned",
          receiptsCount: 0,
          paidCapital: 0,
          paidInterest: 0,
          docCharges: 0,
          totalCollected: 0,
        });
      }
      const empEntry = empSummaryMap.get(empKey)!;
      const docCharge = Number(coll.documentChargeAmount || 0);
      empEntry.receiptsCount += 1;
      empEntry.paidCapital =
        Math.round((empEntry.paidCapital + paidCapital) * 100) / 100;
      empEntry.paidInterest =
        Math.round((empEntry.paidInterest + paidInterest) * 100) / 100;
      empEntry.docCharges =
        Math.round((empEntry.docCharges + docCharge) * 100) / 100;
      empEntry.totalCollected =
        Math.round((empEntry.totalCollected + totalPaid) * 100) / 100;
    }

    const employeeSummary = Array.from(empSummaryMap.values()).sort(
      (a, b) => b.totalCollected - a.totalCollected || a.name.localeCompare(b.name)
    );

    const employeeGrandTotal = employeeSummary.reduce(
      (acc, e) => ({
        receiptsCount: acc.receiptsCount + e.receiptsCount,
        paidCapital: Math.round((acc.paidCapital + e.paidCapital) * 100) / 100,
        paidInterest: Math.round((acc.paidInterest + e.paidInterest) * 100) / 100,
        docCharges: Math.round((acc.docCharges + e.docCharges) * 100) / 100,
        totalCollected:
          Math.round((acc.totalCollected + e.totalCollected) * 100) / 100,
      }),
      {
        receiptsCount: 0,
        paidCapital: 0,
        paidInterest: 0,
        docCharges: 0,
        totalCollected: 0,
      }
    );

    // Keep groups that have rows, plus all defined products (matching the screenshot's product sections)
    const groups = Array.from(groupMap.values()).filter(
      (g) => g.rows.length > 0 || products.some((p) => p.name === g.productName)
    );

    const grandTotal = groups.reduce(
      (acc, g) => ({
        paidCapital:
          Math.round((acc.paidCapital + g.subTotal.paidCapital) * 100) / 100,
        paidInterest:
          Math.round((acc.paidInterest + g.subTotal.paidInterest) * 100) / 100,
        totalPaid:
          Math.round((acc.totalPaid + g.subTotal.totalPaid) * 100) / 100,
      }),
      { paidCapital: 0, paidInterest: 0, totalPaid: 0 }
    );

    return NextResponse.json({
      from: fromDateStr,
      to: toDateStr,
      groups,
      grandTotal,
      employeeSummary,
      employeeGrandTotal,
      employees: employees.map((e) => ({
        _id: String(e._id),
        name: e.name,
        employeeId: (e as any).employeeId || "",
      })),
    });
  } catch (error) {
    console.error("GET /api/dashboard/payment-collection-report error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payment collection report" },
      { status: 500 }
    );
  }
}
