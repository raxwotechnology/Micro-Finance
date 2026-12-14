"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const salaryBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Salary Hub", href: "/admin/modules/salary-commission", icon: "🏅" },
  { label: "Salaries", href: "/admin/salary", icon: "💰" },
  { label: "Payroll", href: "/admin/salary/payroll", icon: "🧮" },
  { label: "Payslips", href: "/admin/salary/payslips", icon: "📄" },
];

export default function CommissionSettingsPage() {
  const [eligibleAmount, setEligibleAmount] = useState(100000);
  const [rate, setRate] = useState(2);
  const [method, setMethod] = useState<
    "percentage" | "fixed_per_collection" | "target" | "performance"
  >("percentage");
  const [fixedPerCollection, setFixedPerCollection] = useState(50);
  const [monthlyTargetBonus, setMonthlyTargetBonus] = useState(5000);
  const [saving, setSaving] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  const calculatedCommission =
    method === "fixed_per_collection"
      ? fixedPerCollection
      : method === "target" || method === "performance"
      ? monthlyTargetBonus
      : Math.round((eligibleAmount * rate) / 100);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${apiUrl}/salary/commission-settings`);
        if (!response.ok) return;
        const data = await response.json();
        if (data.settings) {
          setMethod(data.settings.method || "percentage");
          setRate(data.settings.percentageRate !== undefined ? Number(data.settings.percentageRate) : 2);
          setFixedPerCollection(data.settings.fixedPerCollection !== undefined ? Number(data.settings.fixedPerCollection) : 50);
          setMonthlyTargetBonus(data.settings.monthlyTargetBonus !== undefined ? Number(data.settings.monthlyTargetBonus) : 5000);
        }
      } catch (error) {
        console.error(error);
      }
    }
    load();
  }, [apiUrl]);

  const saveSettings = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${apiUrl}/salary/commission-settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          percentageRate: rate,
          fixedPerCollection,
          monthlyTargetBonus,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Failed to save settings");
        return;
      }
      toast.success("Commission settings saved");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Commission Settings & Calculator"
      subtitle="Configure commission methods & preview calculations"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={salaryBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Salary & Commission", href: "/admin/modules/salary-commission" },
        { label: "Commission Settings" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              id: "percentage" as const,
              title: "Method 1 – Percentage Based",
              value: `${rate}%`,
              desc: `Percentage of eligible collected amount (e.g. Rs. 100,000 × ${rate}% = Rs. ${Math.round(
                (100000 * rate) / 100
              ).toLocaleString()})`,
            },
            {
              id: "fixed_per_collection" as const,
              title: "Method 2 – Fixed Per Collection",
              value: `Rs. ${fixedPerCollection}`,
              desc: "Fixed commission per eligible collection receipt",
            },
            {
              id: "target" as const,
              title: "Method 3 – Target Based",
              value: `Rs. ${monthlyTargetBonus.toLocaleString()}`,
              desc: "Bonus upon achieving monthly collection target",
            },
            {
              id: "performance" as const,
              title: "Method 4 – Performance Based",
              value: "Tiered",
              desc: "Based on collection efficiency & verified handovers",
            },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`text-left bg-white border rounded-2xl p-5 shadow-xs ${
                method === m.id
                  ? "border-emerald-400 ring-2 ring-emerald-100"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-deep-green">{m.title}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  {m.value}
                </span>
              </div>
              <p className="text-xs text-slate-500">{m.desc}</p>
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs space-y-4">
          <h3 className="text-base font-bold text-deep-green">Commission Calculator</h3>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Eligible Collection Amount (Rs.)
            </label>
            <input
              type="number"
              value={eligibleAmount}
              onChange={(e) => setEligibleAmount(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
            />
          </div>
          <div>
            <div className="flex justify-between font-semibold text-slate-600 mb-1">
              <span>Commission Rate</span>
              <span className="text-deep-green font-bold">{rate}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-primary-green"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Fixed Per Collection (Rs.)
            </label>
            <input
              type="number"
              value={fixedPerCollection}
              onChange={(e) => setFixedPerCollection(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Monthly Target Bonus (Rs.)
            </label>
            <input
              type="number"
              value={monthlyTargetBonus}
              onChange={(e) => setMonthlyTargetBonus(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <span className="font-semibold text-deep-green">Calculated Commission</span>
            <span className="text-lg font-extrabold text-deep-green">
              Rs. {calculatedCommission.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={saveSettings}
            disabled={saving}
            className="w-full px-4 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Commission Settings"}
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}
