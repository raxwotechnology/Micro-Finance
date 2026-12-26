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

export default function ArrearsPenaltiesPage() {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "/api"}/interest-settings`)
      .then((r) => r.json())
      .then((d) => setSettings(d.settings || null))
      .catch(() => {});
  }, []);

  const rows: Array<[string, string]> = settings
    ? [
        ["Late Interest", settings.lateInterestEnabled ? "Enabled" : "Disabled"],
        ["Grace Period", `${settings.gracePeriodDays} day(s)`],
        [
          "Late Interest Rate",
          `${settings.lateInterestRate}% (${String(settings.lateInterestCalculationType).replace(/_/g, " ")})`,
        ],
        [
          "Calculated On",
          String(settings.lateInterestCalculationBase).replace(/_/g, " "),
        ],
        ["Waiver Permission", "Admin only"],
      ]
    : [["Settings", "Loading..."]];

  return (
    <DashboardShell
      title="Arrears & Penalties"
      subtitle="Grace period, late interest & waiver rules in use"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={settingsBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Settings", href: "/admin/modules/loan-settings" },
        { label: "Arrears & Penalties" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl space-y-4 text-xs">
        <h2 className="text-base font-bold text-deep-green">Overdue & Penalty Configuration</h2>
        <dl className="divide-y divide-slate-100">
          {rows.map(([label, value]) => (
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
          Change These Settings
        </Link>
        <p className="text-[11px] text-slate-500">
          Note: Normal loan interest and arrears interest are calculated separately with date-based idempotency to prevent duplicate charges.
        </p>
      </div>
    </DashboardShell>
  );
}
