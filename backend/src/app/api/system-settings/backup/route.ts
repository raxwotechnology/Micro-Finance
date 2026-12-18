import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/config/db";
import { SystemSettings } from "@/models/SystemSettings";
import { Holiday } from "@/models/Holiday";
import { HolidayConfig } from "@/models/HolidayConfig";
import { Customer } from "@/models/Customer";
import { LoanProduct } from "@/models/LoanProduct";
import { Loan } from "@/models/Loan";
import { RepaymentSchedule } from "@/models/RepaymentSchedule";
import { Collection } from "@/models/Collection";
import { Expense } from "@/models/Expense";
import { BankAccount } from "@/models/BankAccount";
import { Transaction } from "@/models/Transaction";
import { AuditLog } from "@/models/AuditLog";
import { User } from "@/models/User";
import { requireAdmin, authErrorResponse } from "@/utils/auth";

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    await connectDB();

    const [
      systemSettings,
      holidays,
      holidayConfigs,
      users,
      customers,
      loanProducts,
      loans,
      repaymentSchedules,
      collections,
      expenses,
      bankAccounts,
      transactions,
      auditLogs,
    ] = await Promise.all([
      SystemSettings.find().lean(),
      Holiday.find().lean(),
      HolidayConfig.find().lean(),
      User.find().select("-password").lean(),
      Customer.find().lean(),
      LoanProduct.find().lean(),
      Loan.find().lean(),
      RepaymentSchedule.find().lean(),
      Collection.find().lean(),
      Expense.find().lean(),
      BankAccount.find().lean(),
      Transaction.find().lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(500).lean(),
    ]);

    const now = new Date();
    await SystemSettings.findOneAndUpdate(
      {},
      { lastBackupAt: now },
      { upsert: true }
    );

    await AuditLog.create({
      action: "CREATE_DATABASE_BACKUP",
      entityType: "System",
      entityId: "backup",
      performedBy: admin.name || "Admin",
      remarks: `Exported backup (${customers.length} customers, ${loans.length} loans, ${collections.length} collections)`,
    });

    const backupPayload = {
      exportedAt: now.toISOString(),
      exportedBy: admin.name || "Admin",
      version: 1,
      counts: {
        users: users.length,
        customers: customers.length,
        loanProducts: loanProducts.length,
        loans: loans.length,
        repaymentSchedules: repaymentSchedules.length,
        collections: collections.length,
        expenses: expenses.length,
        bankAccounts: bankAccounts.length,
        transactions: transactions.length,
        holidays: holidays.length,
      },
      data: {
        systemSettings,
        holidays,
        holidayConfigs,
        users,
        customers,
        loanProducts,
        loans,
        repaymentSchedules,
        collections,
        expenses,
        bankAccounts,
        transactions,
        auditLogs,
      },
    };

    return NextResponse.json({ backup: backupPayload });
  } catch (error) {
    console.error("GET /api/system-settings/backup error:", error);
    return NextResponse.json(
      { error: "Failed to generate backup" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) return authErrorResponse("Unauthorized. Admin access required.", 401);

  try {
    const body = await req.json();
    const backup = body?.backup;

    if (!backup || !backup.data || !backup.exportedAt) {
      return NextResponse.json(
        { error: "Invalid backup JSON format" },
        { status: 400 }
      );
    }

    await connectDB();

    // Safely restore SystemSettings & Holidays if present
    if (Array.isArray(backup.data.systemSettings) && backup.data.systemSettings[0]) {
      const incoming = { ...backup.data.systemSettings[0] };
      delete incoming._id;
      delete incoming.__v;
      await SystemSettings.findOneAndUpdate({}, incoming, { upsert: true });
    }

    if (Array.isArray(backup.data.holidays)) {
      for (const h of backup.data.holidays) {
        if (h.date && h.title) {
          await Holiday.findOneAndUpdate(
            { date: h.date },
            {
              date: h.date,
              title: h.title,
              type: h.type || "company",
              notes: h.notes,
            },
            { upsert: true }
          );
        }
      }
    }

    await AuditLog.create({
      action: "RESTORE_BACKUP_SETTINGS",
      entityType: "System",
      entityId: "restore",
      performedBy: admin.name || "Admin",
      remarks: `Restored settings & holidays from backup dated ${backup.exportedAt}`,
    });

    return NextResponse.json({
      message: `Backup verified (dated ${new Date(backup.exportedAt).toLocaleString()}). System settings and holidays restored.`,
    });
  } catch (error) {
    console.error("POST /api/system-settings/backup error:", error);
    return NextResponse.json(
      { error: "Failed to restore backup" },
      { status: 500 }
    );
  }
}
