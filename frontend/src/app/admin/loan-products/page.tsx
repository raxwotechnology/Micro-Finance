"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Settings", href: "/admin/modules/system-management", icon: "⚙️" },
];

interface LoanProductItem {
  _id: string;
  name: string;
  durationDays: number;
  dailyInterestRate: number;
  arrearsInterestRate: number;
  documentChargePercent: number;
}

export default function AdminLoanProductsPage() {
  const [products, setProducts] = useState<LoanProductItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [durationDays, setDurationDays] = useState("60");
  const [dailyInterestRate, setDailyInterestRate] = useState("0.5");
  const [arrearsInterestRate, setArrearsInterestRate] = useState("2");
  const [documentChargePercent, setDocumentChargePercent] = useState("10");
  const [saving, setSaving] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  async function loadProducts() {
    try {
      const res = await fetch(`${apiUrl}/loan-products`, { headers: getAuthHeaders() });
      const data = await res.json();
      setProducts(data.products || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/loan-products`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          durationDays: Number(durationDays),
          dailyInterestRate: Number(dailyInterestRate),
          arrearsInterestRate: Number(arrearsInterestRate),
          documentChargePercent: Number(documentChargePercent),
        }),
      });
      if (res.ok) {
        setName("");
        setShowForm(false);
        await loadProducts();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      title="Loan Products"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-slate-800">
          Loan Rules &amp; Rates
        </h2>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white text-sm font-medium"
        >
          {showForm ? "Close" : "+ New Product"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 space-y-3"
        >
          <input
            required
            placeholder="Product Name (e.g. Standard 60 Days)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Duration (Days)
              </label>
              <input
                type="number"
                required
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Daily Interest (%)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={dailyInterestRate}
                onChange={(e) => setDailyInterestRate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Arrears Interest (%)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={arrearsInterestRate}
                onChange={(e) => setArrearsInterestRate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Doc Charge (%)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={documentChargePercent}
                onChange={(e) => setDocumentChargePercent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold text-sm"
          >
            {saving ? "Saving..." : "Save Loan Product"}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {products.map((p: any) => (
          <div
            key={p._id}
            className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-light-green text-deep-green">
                  {p.durationDays} Days · Flat Daily
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Daily Interest: {p.dailyInterestRate}% · Arrears: {p.arrearsInterestRate}% · Doc Charge: {p.documentChargePercent}%
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await fetch(`${apiUrl}/loan-products`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: p._id, isActive: false }),
                });
                await loadProducts();
              }}
              className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold shrink-0"
            >
              Deactivate
            </button>
          </div>
        ))}
        {products.length === 0 && (
          <p className="text-sm text-slate-500 text-center py-8">
            No loan products configured yet.
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
