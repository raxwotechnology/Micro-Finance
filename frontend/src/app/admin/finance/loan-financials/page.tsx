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

interface LoanFinancialsData {
  summary: {
    totalDisbursed: number;
    totalPrincipalRecovered: number;
    totalPrincipalPaid: number;
    totalInterestPaid: number;
    totalLateInterestPaid: number;
    totalDocumentCharges: number;
    totalCollected: number;
  };
}

export default function LoanFinancialsPage() {
  const [data, setData] = useState<LoanFinancialsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState("");

  useEffect(() => {
    setSelectedMonth(toSLMonth());
  }, []);

  useEffect(() => {
    if (!selectedMonth) return;
    fetchLoanFinancials();
  }, [selectedMonth]);

  const fetchLoanFinancials = async () => {
    setLoading(true);
    try {
      const response = await api.get<LoanFinancialsData>(`/loan-financials?month=${selectedMonth}`);
      if (response.data) {
        setData(response.data);
      }
    } catch (error) {
      console.error("Failed to fetch loan financials:", error);
    }
    setLoading(false);
  };

  return (
    <DashboardShell
      title="Loan Financials"
      subtitle="Disbursements, principal recoveries & interest breakdown"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Loan Financials" },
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
        ) : data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Summary Cards */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-deep-green mb-4">Disbursements & Recovery</h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Disbursed (all time)</span>
                  <span className="font-bold text-slate-900">Rs. {data.summary.totalDisbursed.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Principal Recovered (all time)</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalPrincipalRecovered.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Principal Recovered (this month)</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalPrincipalPaid.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-deep-green mb-4">Income Breakdown</h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Normal Interest</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalInterestPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Late Interest Paid</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalLateInterestPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Document Charges</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalDocumentCharges.toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100">
                  <span className="font-semibold text-slate-900">Total Collected</span>
                  <span className="font-extrabold text-deep-green">Rs. {data.summary.totalCollected.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Payment Breakdown Example */}
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-xl text-xs space-y-3">
              <h2 className="text-base font-bold text-deep-green">
                Payment Breakdown
              </h2>
              <div className="divide-y divide-slate-100">
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Principal Repayment (Reduces Loan Receivable Asset)</span>
                  <span className="font-bold text-slate-900">Rs. {data.summary.totalPrincipalPaid.toLocaleString()}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Normal Interest (Income)</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalInterestPaid.toLocaleString()}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Late Interest (Arrears Interest Income)</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalLateInterestPaid.toLocaleString()}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Document Charges (Income)</span>
                  <span className="font-bold text-emerald-700">Rs. {data.summary.totalDocumentCharges.toLocaleString()}</span>
                </div>
                <div className="py-3 flex justify-between text-sm font-extrabold text-deep-green">
                  <span>Total Collection</span>
                  <span>Rs. {data.summary.totalCollected.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            No data available for selected month.
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
