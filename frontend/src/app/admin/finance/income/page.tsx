"use client";

import React from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

const incomeRows = [
  { id: "INC-1001", category: "Normal Interest", ref: "CUS-1001", loanId: "LN1001", amount: "Rs. 2,000", date: "2026-12-03", method: "Cash", account: "Main Cash", recordedBy: "Admin" },
  { id: "INC-1002", category: "Document Charges", ref: "CUS-1002", loanId: "LN1002", amount: "Rs. 1,500", date: "2026-12-03", method: "Bank", account: "Commercial Bank", recordedBy: "Admin" },
  { id: "INC-1003", category: "Penalty Income", ref: "CUS-1003", loanId: "LN1003", amount: "Rs. 500", date: "2026-12-02", method: "Cash", account: "Main Cash", recordedBy: "Employee A" },
];

export default function IncomeManagementPage() {
  return (
    <DashboardShell
      title="Income Management"
      subtitle="Interest income, document charges & penalty income"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Income Management" },
      ]}
    >
      <div className="mb-5 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
        ℹ️ <strong>Accounting Rule:</strong> Loan Principal Recovery reduces <strong>Loan Receivable (Asset)</strong> and is not recorded as Income. Only Normal Interest, Arrears Interest, Document Charges, and Penalties are posted as Income.
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Income ID</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Customer / Ref</th>
                <th className="py-3 px-4">Loan ID</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Method / Account</th>
                <th className="py-3 px-4">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {incomeRows.map((row) => (
                <tr key={row.id}>
                  <td className="py-3 px-4 font-bold text-deep-green">{row.id}</td>
                  <td className="py-3 px-4 font-semibold">{row.category}</td>
                  <td className="py-3 px-4">{row.ref}</td>
                  <td className="py-3 px-4">{row.loanId}</td>
                  <td className="py-3 px-4 font-bold text-emerald-700">{row.amount}</td>
                  <td className="py-3 px-4">{row.date}</td>
                  <td className="py-3 px-4">{row.method} · {row.account}</td>
                  <td className="py-3 px-4">{row.recordedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
