"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { round2 } from "@/lib/loanMath";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/finance", icon: "📊" },
  { label: "Settings", href: "/admin/settings", icon: "⚙️" },
];

export default function DocumentChargesPage() {
  const [enabled, setEnabled] = useState(true);
  const [percentage, setPercentage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    fetch(`${apiUrl}/interest-settings`)
      .then((r) => r.json())
      .then((d) => {
        setEnabled(d.settings?.documentChargeEnabled !== false);
        setPercentage(String(d.settings?.documentChargePercent ?? 1));
      })
      .catch(() => setError("Failed to load the current settings."));
    fetch(`${apiUrl}/collections`)
      .then((r) => r.json())
      .then((d) => {
        const list = (d.collections || []).filter(
          (c: any) => c.documentChargeAmount > 0
        );
        setHistory(list);
      })
      .catch(() => {});
  }, []);

  const totalDocIncome = round2(
    history.reduce((sum, c) => sum + (c.documentChargeAmount || 0), 0)
  );

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setError("");
    const percent = Number(percentage);
    if (percentage.trim() === "" || !(percent >= 0 && percent <= 100)) {
      setError("Enter a percentage between 0 and 100.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/interest-settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentChargeEnabled: enabled,
          documentChargePercent: percent,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to save settings.");
        return;
      }
      setSaved(true);
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      title="Document Charges"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <p className="text-xs text-slate-500 mb-3">
        <Link href="/admin" className="hover:text-primary-green">
          Dashboard
        </Link>{" "}
        / <span className="text-slate-800 font-medium">Document Charges</span>
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Settings Card */}
        <form
          onSubmit={saveSettings}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">
            Document Charge Settings
          </h2>

          {saved && (
            <div className="p-2.5 rounded-xl bg-light-green text-deep-green text-xs font-semibold">
              ✓ Settings saved. New loans will use them.
            </div>
          )}
          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded text-primary-green"
            />
            Enable Document Charges
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Charge Percentage (%)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={percentage}
              onChange={(e) => setPercentage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deduction Timing
            </label>
            <p className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm">
              On First Payment
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>

        {/* History Card */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Document Charge Income History
            </h2>
            <span className="px-3 py-1 rounded-full bg-light-green text-deep-green text-xs font-bold">
              Total: Rs. {totalDocIncome.toLocaleString()}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[500px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-3">Receipt #</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Installment Paid</th>
                  <th className="p-3">Doc Charge</th>
                  <th className="p-3">Total Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((c) => (
                  <tr key={c._id}>
                    <td className="p-3 font-mono font-semibold text-deep-green">
                      {c.receiptNumber}
                    </td>
                    <td className="p-3">{c.customerId?.fullName || "-"}</td>
                    <td className="p-3">Rs. {c.amountPaid}</td>
                    <td className="p-3 font-semibold text-primary-green">
                      Rs. {c.documentChargeAmount}
                    </td>
                    <td className="p-3 font-bold">Rs. {c.totalReceived}</td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      No document charges collected yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
