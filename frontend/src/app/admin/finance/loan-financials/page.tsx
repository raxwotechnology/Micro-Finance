"use client";

import React from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

export default function LoanFinancialsPage() {
  return (
    <DashboardShell
      title="Loan Financials"
      subtitle="Disbursements, principal recoveries & interest breakdown"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Loan Financials" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-xl text-xs space-y-3">
        <h2 className="text-base font-bold text-deep-green">
          Example: Rs. 10,000 Customer Payment Breakdown
        </h2>
        <div className="divide-y divide-slate-100">
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-600">Principal Repayment (Reduces Loan Receivable Asset)</span>
            <span className="font-bold text-slate-900">Rs. 7,000</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-600">Normal Interest (Interest Income)</span>
            <span className="font-bold text-emerald-700">Rs. 2,000</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-600">Arrears Interest (Arrears Interest Income)</span>
            <span className="font-bold text-emerald-700">Rs. 500</span>
          </div>
          <div className="py-2.5 flex justify-between">
            <span className="text-slate-600">Penalty (Penalty Income)</span>
            <span className="font-bold text-emerald-700">Rs. 500</span>
          </div>
          <div className="py-3 flex justify-between text-sm font-extrabold text-deep-green">
            <span>Total Collection</span>
            <span>Rs. 10,000</span>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
