"use client";

import React, { useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";
import { toSLDate } from "@/lib/dates";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Cashbook", href: "/admin/finance/cashbook", icon: "💵" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

interface CashbookEntry {
  description: string;
  cashIn: number;
  cashOut: number;
  isTotal?: boolean;
}

interface CashbookData {
  openingBalance: number;
  totalCashIn: number;
  totalCashOut: number;
  closingBalance: number;
  entries: CashbookEntry[];
}

export default function CashbookPage() {
  const [cashbookData, setCashbookData] = useState<CashbookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState("");
  const [actualCount, setActualCount] = useState(0);

  useEffect(() => {
    setSelectedDate(toSLDate());
  }, []);

  useEffect(() => {
    if (!selectedDate) return;
    fetchCashbookData();
  }, [selectedDate]);

  useEffect(() => {
    if (cashbookData) {
      setActualCount(cashbookData.closingBalance);
    }
  }, [cashbookData]);

  const fetchCashbookData = async () => {
    setLoading(true);
    try {
      const response = await api.get<CashbookData>(`/cashbook?date=${selectedDate}`);
      if (response.data) {
        setCashbookData(response.data);
      }
    } catch (error) {
      console.error("Failed to fetch cashbook data:", error);
    }
    setLoading(false);
  };

  const difference = cashbookData ? actualCount - cashbookData.closingBalance : 0;

  return (
    <DashboardShell
      title="Cashbook"
      subtitle="Physical cash in, cash out & daily closing reconciliation"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Cashbook" },
      ]}
    >
      <div className="space-y-4 mb-6">
        <label className="block text-xs font-semibold text-slate-600">
          Select Date
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-500">Loading cashbook...</div>
      ) : cashbookData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Cash In</th>
                  <th className="py-3 px-4 text-right">Cash Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cashbookData.entries.map((entry, idx) => (
                  <tr
                    key={idx}
                    className={entry.isTotal ? "bg-emerald-50/70 font-extrabold text-deep-green" : ""}
                  >
                    <td className="py-3 px-4">{entry.description}</td>
                    <td className="py-3 px-4 text-right">
                      {entry.cashIn > 0 ? (
                        <span className={entry.isTotal ? "" : "font-bold text-emerald-700"}>
                          Rs. {entry.cashIn.toLocaleString()}
                        </span>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {entry.cashOut > 0 ? (
                        <span className="font-bold text-rose-600">
                          Rs. {entry.cashOut.toLocaleString()}
                        </span>
                      ) : (
                        "–"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs space-y-3">
            <h3 className="text-base font-bold text-deep-green">Daily Cash Closing</h3>
            <div className="flex justify-between">
              <span className="text-slate-500">System Closing Balance</span>
              <span className="font-bold">Rs. {cashbookData.closingBalance.toLocaleString()}</span>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Actual Cash Count (Rs.)
              </label>
              <input
                type="number"
                value={actualCount}
                onChange={(e) => setActualCount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100">
              <span className="text-slate-500">Difference</span>
              <span
                className={`font-bold ${
                  difference === 0 ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                Rs. {difference.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
          No cashbook data available for selected date.
        </div>
      )}
    </DashboardShell>
  );
}
