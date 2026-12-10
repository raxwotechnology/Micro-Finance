"use client";

import React, { useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

const CATEGORIES = [
  "Office Rent",
  "Electricity & Water",
  "Internet & Telephone",
  "Employee Salaries",
  "Employee Allowances",
  "Fuel & Transport",
  "Marketing",
  "Office Supplies",
  "Software & Technology",
  "Maintenance",
  "Bank Charges",
  "Other Expenses",
];

const BANKS = [
  { id: "bank-1", name: "Commercial Bank", account: "10023456" },
  { id: "bank-2", name: "Sampath Bank", account: "20098765" },
  { id: "bank-3", name: "BOC", account: "30045678" },
  { id: "bank-4", name: "Nations Trust Bank", account: "40011223" },
];

export default function ExpenseManagementPage() {
  const [saved, setSaved] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);

  return (
    <DashboardShell
      title="Expense Management"
      subtitle="Record business expenses & update Cashbook / Bankbook"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Expense Management" },
      ]}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-3xl space-y-4 text-xs"
      >
        <h2 className="text-base font-bold text-deep-green">Add New Expense</h2>
        {saved && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-deep-green font-semibold">
            ✅ Expense EXP-2026-0412 recorded and posted to Cashbook & Expense Ledger.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Expense ID</label>
            <input type="text" value="EXP-2026-0412" readOnly className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-bold" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Expense Date *</label>
            <input type="date" required className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Expense Category</label>
            <select className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Amount (Rs.) *</label>
            <input type="number" required placeholder="5000" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option>Cash</option>
              <option>Bank Account</option>
            </select>
          </div>
          {paymentMethod === "Bank Account" && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Select Bank</label>
              <select
                value={selectedBank.id}
                onChange={(e) => {
                  const bank = BANKS.find((b) => b.id === e.target.value);
                  if (bank) setSelectedBank(bank);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {BANKS.map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.name} · {bank.account}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Paid To</label>
            <input type="text" placeholder="CEB / Landlord / Vendor" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-semibold text-slate-600 mb-1">Description</label>
            <input type="text" placeholder="Monthly office electricity bill" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold">
            Approve & Post Expense
          </button>
        </div>
      </form>
    </DashboardShell>
  );
}
