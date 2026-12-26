"use client";

import React from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const settingsBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Settings Hub", href: "/admin/modules/loan-settings", icon: "📋" },
  { label: "Products", href: "/admin/loan-products", icon: "📦" },
  { label: "Interest", href: "/admin/interest-settings", icon: "📈" },
  { label: "Rules", href: "/admin/loan-settings/calculation-rules", icon: "⚙️" },
];

export default function LoanCalculationRulesPage() {
  return (
    <DashboardShell
      title="Loan Calculation Rules"
      subtitle="Installment calculation, rounding & payment allocation order"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={settingsBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Settings", href: "/admin/modules/loan-settings" },
        { label: "Loan Calculation Rules" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl space-y-4 text-xs">
        <h2 className="text-base font-bold text-deep-green">Calculation & Allocation Rules</h2>
        <div className="space-y-3">
          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-600">Payment Allocation Order</span>
            <span className="font-bold text-deep-green">Late Interest (oldest first) → Installments (oldest first)</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-600">Installment Rounding</span>
            <span className="font-semibold">Nearest cent (Final installment adjusted)</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-600">First Installment Handling</span>
            <span className="font-semibold">Document Charge added on top of the first payment</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-slate-600">Early Settlement Calculation</span>
            <span className="font-semibold">Remaining Balance − Approved Discount</span>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
