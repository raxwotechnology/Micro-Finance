"use client";

import React, { useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";
import { toSLMonth } from "@/lib/dates";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

interface FinanceStats {
  totalBankBalance: number;
  totalIncome: number;
  interestIncome: number;
  lateInterestIncome: number;
  documentChargeIncome: number;
  capitalRecovered: number;
  totalExpenses: number;
  operatingSurplus: number;
}

export default function ProfitLossPage() {
  const [stats, setStats] = useState<FinanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState("");

  useEffect(() => {
    setSelectedMonth(toSLMonth());
  }, []);

  useEffect(() => {
    if (!selectedMonth) return;
    fetchStats();
  }, [selectedMonth]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await api.get<{ stats: FinanceStats }>(
        `/finance/stats?month=${selectedMonth}`
      );
      if (response.data) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.error("Failed to fetch finance stats:", error);
    }
    setLoading(false);
  };

  return (
    <DashboardShell
      title="Profit & Loss"
      subtitle="Income, expenses and operating surplus analysis"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Profit & Loss" },
      ]}
    >
      <div className="space-y-6">
        {/* Month Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <label className="block text-xs font-semibold text-slate-600 mb-2">
            Select Month
          </label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        {loading ? (
          <div className="text-center py-8 text-slate-500">Loading...</div>
        ) : stats ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Total Income */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Total Income
              </h3>
              <p className="text-2xl font-extrabold text-emerald-700">
                Rs. {stats.totalIncome.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Interest Rs. {stats.interestIncome.toLocaleString()} · Late interest Rs.{" "}
                {stats.lateInterestIncome.toLocaleString()} · Document charges Rs.{" "}
                {stats.documentChargeIncome.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Loan capital collected back (Rs. {stats.capitalRecovered.toLocaleString()}) is not
                income.
              </p>
            </div>

            {/* Total Expenses */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Total Expenses
              </h3>
              <p className="text-2xl font-extrabold text-rose-600">
                Rs. {stats.totalExpenses.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Approved business expenses (loan payouts not included)
              </p>
            </div>

            {/* Operating Surplus */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Operating Surplus
              </h3>
              <p
                className={`text-2xl font-extrabold ${
                  stats.operatingSurplus >= 0
                    ? "text-emerald-700"
                    : "text-rose-600"
                }`}
              >
                Rs. {stats.operatingSurplus.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {stats.operatingSurplus >= 0 ? "Profit" : "Loss"}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            No data available for selected month.
          </div>
        )}

        {/* Bank Balance Summary */}
        {stats && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-sm font-bold text-deep-green mb-4">
              Total Bank Balance
            </h3>
            <p className="text-3xl font-extrabold text-slate-900">
              Rs. {stats.totalBankBalance.toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Across all active bank accounts
            </p>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
