"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";
import { toSLMonth } from "@/lib/dates";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

const navButtons = [
  { title: "Income Management", description: "Interest, document charges & penalty income", href: "/admin/finance/income", icon: "📈", accent: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { title: "Expense Management", description: "Business expenses & approval workflow", href: "/admin/finance/expenses", icon: "🧾", accent: "bg-rose-50 text-rose-700 border-rose-200" },
  { title: "Bank Accounts", description: "Bank balances, deposits & transfers", href: "/admin/finance/bank-accounts", icon: "🏛️", accent: "bg-sky-50 text-sky-700 border-sky-200" },
  { title: "Cashbook", description: "Daily cashbook & reconciliation", href: "/admin/finance/cashbook", icon: "📒", accent: "bg-amber-50 text-amber-700 border-amber-200" },
  { title: "Loan Financials", description: "Principal recovery & interest breakdown", href: "/admin/finance/loan-financials", icon: "💳", accent: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { title: "Transactions", description: "Central financial ledger", href: "/admin/finance/transactions", icon: "🔁", accent: "bg-slate-50 text-slate-700 border-slate-200" },
  { title: "Profit and Loss", description: "Monthly P&L summary", href: "/admin/finance/profit-loss", icon: "📊", accent: "bg-teal-50 text-teal-700 border-teal-200" },
];

export default function FinanceManagementHubPage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    async function fetchFinanceStats() {
      try {
        const month = toSLMonth();
        const response = await api.get<{ stats: any }>(`/finance/stats?month=${month}`);
        if (response.data) {
          setStats(response.data.stats);
        }
      } catch (err) {
        console.error("Failed to fetch finance stats:", err);
      }
    }
    fetchFinanceStats();
  }, []);

  const summaryCards = stats
    ? [
        { label: "Total Bank Balance", value: `Rs. ${(stats.totalBankBalance ?? 0).toLocaleString()}`, icon: "🏛️", accent: "bg-sky-50 text-sky-700" },
        { label: "Monthly Income", value: `Rs. ${(stats.totalIncome ?? 0).toLocaleString()}`, icon: "📈", accent: "bg-emerald-50 text-emerald-700" },
        { label: "Monthly Expenses", value: `Rs. ${(stats.totalExpenses ?? 0).toLocaleString()}`, icon: "📉", accent: "bg-rose-50 text-rose-700" },
        { label: "Operating Surplus", value: `Rs. ${(stats.operatingSurplus ?? 0).toLocaleString()}`, icon: "💰", accent: "bg-violet-50 text-violet-700" },
      ]
    : [];

  return (
    <DashboardShell
      title="Finance Management"
      subtitle="Cash, bank accounts, income, expenses, ledger & P&L"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management" },
      ]}
    >
      {summaryCards.length > 0 && (
        <section className="mb-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {summaryCards.map((card) => (
              <div key={card.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${card.accent}`}>
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">{card.label}</p>
                  <p className="text-lg font-extrabold text-slate-900 leading-tight">{card.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 mb-8 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-deep-green">Monthly Financial Summary</h2>
            <p className="text-xs text-slate-500">Operating Surplus (Income − Expenses)</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div><span className="text-slate-500">Income:</span> <strong className="text-emerald-700">Rs. {(stats.totalIncome ?? 0).toLocaleString()}</strong></div>
            <div><span className="text-slate-500">Expenses:</span> <strong className="text-rose-600">Rs. {(stats.totalExpenses ?? 0).toLocaleString()}</strong></div>
            <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-slate-600">Operating Surplus:</span> <strong className="text-deep-green">Rs. {(stats.operatingSurplus ?? 0).toLocaleString()}</strong>
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Finance Operations (4 Modules)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {navButtons.map((btn) => (
            <Link
              key={btn.title}
              href={btn.href}
              className="group bg-white border border-slate-200 hover:border-primary-green rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
            >
              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${btn.accent}`}>
                {btn.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-deep-green truncate">{btn.title}</h3>
                  <span className="text-slate-400 group-hover:text-primary-green text-sm">→</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{btn.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
