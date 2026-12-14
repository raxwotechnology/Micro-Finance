"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Settings", href: "/admin/modules/system-management", icon: "⚙️" },
];

export default function InterestSettingsPage() {
  const [form, setForm] = useState({
    interestType: "flat",
    normalInterestRate: "0.5",
    calculationBasis: "daily",
    latePaymentInterestRate: "2",
    arrearsInterestRate: "2",
    penaltyMethod: "percentage",
    penaltyValue: "2",
    gracePeriodDays: "0",
    arrearsStartAfterDays: "1",
    lateInterestFrequency: "daily",
    compoundingMethod: "simple",
    maxPenaltyAmount: "5000",
    dailyCollectionEnabled: true,
    partialPaymentsEnabled: true,
    advancePaymentsEnabled: true,
    allowMultipleActiveLoans: true,
    guarantorRequired: true,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    fetch(`${apiUrl}/interest-settings`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setForm((prev) => ({
            ...prev,
            interestType: d.settings.interestType || "flat",
            normalInterestRate: String(d.settings.normalInterestRate ?? 0.5),
            calculationBasis: d.settings.calculationBasis || "daily",
            latePaymentInterestRate: String(d.settings.latePaymentInterestRate ?? 2),
            arrearsInterestRate: String(d.settings.arrearsInterestRate ?? 2),
            penaltyMethod: d.settings.penaltyMethod || "percentage",
            penaltyValue: String(d.settings.penaltyValue ?? 2),
            gracePeriodDays: String(d.settings.gracePeriodDays ?? 0),
            arrearsStartAfterDays: String(d.settings.arrearsStartAfterDays ?? 1),
            lateInterestFrequency: d.settings.lateInterestFrequency || "daily",
            compoundingMethod: d.settings.compoundingMethod || "simple",
            maxPenaltyAmount: String(d.settings.maxPenaltyAmount ?? 5000),
          }));
        }
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`${apiUrl}/interest-settings`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          normalInterestRate: Number(form.normalInterestRate),
          latePaymentInterestRate: Number(form.latePaymentInterestRate),
          arrearsInterestRate: Number(form.arrearsInterestRate),
          penaltyValue: Number(form.penaltyValue),
          gracePeriodDays: Number(form.gracePeriodDays),
          arrearsStartAfterDays: Number(form.arrearsStartAfterDays),
          maxPenaltyAmount: Number(form.maxPenaltyAmount),
        }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      title="Interest Settings"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <p className="text-xs text-slate-500 mb-3">
        <Link href="/admin" className="hover:text-primary-green">
          Dashboard
        </Link>{" "}
        / <span className="text-slate-800 font-medium">Interest Settings</span>
      </p>

      {saved && (
        <div className="mb-4 p-3 rounded-xl bg-light-green border border-emerald-300 text-deep-green text-xs font-semibold">
          ✓ Interest &amp; Arrears settings saved successfully!
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 max-w-4xl"
      >
        <h2 className="text-base font-bold text-slate-900">
          Admin Configurable Interest &amp; Arrears Rules
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Interest Type
            </label>
            <select
              value={form.interestType}
              onChange={(e) => setForm({ ...form, interestType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="flat">Flat Interest</option>
              <option value="reducing">Reducing Balance</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Normal Interest Rate (%)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.normalInterestRate}
              onChange={(e) =>
                setForm({ ...form, normalInterestRate: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Calculation Basis
            </label>
            <select
              value={form.calculationBasis}
              onChange={(e) =>
                setForm({ ...form, calculationBasis: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="daily">Daily</option>
              <option value="monthly">Monthly</option>
              <option value="loan_period">Loan Period</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Arrears Interest Rate (%)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.arrearsInterestRate}
              onChange={(e) =>
                setForm({ ...form, arrearsInterestRate: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Penalty Method
            </label>
            <select
              value={form.penaltyMethod}
              onChange={(e) =>
                setForm({ ...form, penaltyMethod: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (Rs.)</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Penalty Value
            </label>
            <input
              type="number"
              step="0.01"
              value={form.penaltyValue}
              onChange={(e) => setForm({ ...form, penaltyValue: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Grace Period (Days)
            </label>
            <input
              type="number"
              value={form.gracePeriodDays}
              onChange={(e) =>
                setForm({ ...form, gracePeriodDays: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Late Interest Frequency
            </label>
            <select
              value={form.lateInterestFrequency}
              onChange={(e) =>
                setForm({ ...form, lateInterestFrequency: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="daily">Once Per Day</option>
              <option value="per_missed_installment">
                Once Per Missed Installment
              </option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Max Penalty Limit (Rs.)
            </label>
            <input
              type="number"
              value={form.maxPenaltyAmount}
              onChange={(e) =>
                setForm({ ...form, maxPenaltyAmount: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium text-slate-700">
          {[
            { key: "dailyCollectionEnabled" as const, label: "Daily Collection Enabled" },
            { key: "partialPaymentsEnabled" as const, label: "Partial Payments Allowed" },
            { key: "advancePaymentsEnabled" as const, label: "Advance Payments Allowed" },
            { key: "allowMultipleActiveLoans" as const, label: "Allow Multiple Active Loans" },
            { key: "guarantorRequired" as const, label: "Guarantor Required" },
          ].map((toggle) => (
            <label key={toggle.key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form[toggle.key])}
                onChange={(e) =>
                  setForm({ ...form, [toggle.key]: e.target.checked })
                }
                className="rounded text-primary-green"
              />
              {toggle.label}
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-sm font-semibold disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Interest Settings"}
        </button>
      </form>
    </DashboardShell>
  );
}
