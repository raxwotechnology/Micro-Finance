"use client";

import React from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const loanBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Loan Hub", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Applications", href: "/admin/loans/applications", icon: "📝" },
  { label: "Approvals", href: "/admin/loans/approvals", icon: "✅" },
  { label: "Active Loans", href: "/admin/loans", icon: "📊" },
];

export default function LoanSettlementPage() {
  return (
    <DashboardShell
      title="Loan Settlement & Early Settlement"
      subtitle="Calculate final payoff, apply waivers & close loans"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={loanBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/modules/loan-management" },
        { label: "Loan Settlement" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs max-w-xl space-y-3 text-xs">
        <h2 className="text-base font-bold text-deep-green">No Pending Early Settlement Requests</h2>
        <p className="text-slate-500">
          Select an active loan from All Loans &amp; Applications to settle and close it.
        </p>
        <div className="pt-2">
          <Link
            href="/admin/loans"
            className="inline-block px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold"
          >
            Go to All Loans
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
