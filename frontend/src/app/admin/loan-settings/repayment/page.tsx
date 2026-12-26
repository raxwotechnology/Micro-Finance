"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const settingsBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Settings Hub", href: "/admin/modules/loan-settings", icon: "📋" },
  { label: "Products", href: "/admin/loan-products", icon: "📦" },
  { label: "Interest", href: "/admin/interest-settings", icon: "📈" },
  { label: "Rules", href: "/admin/loan-settings/calculation-rules", icon: "⚙️" },
];

export default function RepaymentSettingsPage() {
  const [graceDays, setGraceDays] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "/api"}/interest-settings`)
      .then((r) => r.json())
      .then((d) => setGraceDays(d.settings?.gracePeriodDays ?? 0))
      .catch(() => {});
  }, []);

  return (
    <DashboardShell
      title="Repayment Settings"
      subtitle="Repayment frequency, first payment date & grace period"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={settingsBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Settings", href: "/admin/modules/loan-settings" },
        { label: "Repayment Settings" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl space-y-4 text-xs">
        <h2 className="text-base font-bold text-deep-green">Repayment Schedule Rules</h2>
        <p className="text-slate-600">
          These rules are fixed in the system. The grace period can be changed.
        </p>
        <dl className="divide-y divide-slate-100">
          {[
            ["Repayment Frequency", "Daily"],
            ["First Payment Date", "Next day after disbursement (holidays are skipped)"],
            ["Final Installment", "Absorbs the rounding difference"],
            ["Default Grace Period", graceDays === null ? "..." : `${graceDays} day(s)`],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2">
              <dt className="text-slate-600">{label}</dt>
              <dd className="font-semibold text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <Link
          href="/admin/interest-settings"
          className="inline-block px-4 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold"
        >
          Change Grace Period
        </Link>
      </div>
    </DashboardShell>
  );
}
