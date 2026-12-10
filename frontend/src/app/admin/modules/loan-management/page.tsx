"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";

const loanBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Loan Hub", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Applications", href: "/admin/loans/applications", icon: "📝" },
];

export default function LoanManagementHubPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showMonitoring, setShowMonitoring] = useState(false);
  const [monitoringData, setMonitoringData] = useState<any>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    async function fetchLoanStats() {
      setLoading(true);
      const response = await api.get<{ stats: any }>("/loans/stats");
      if (response.data) {
        setStats(response.data.stats);
      }
      setLoading(false);
    }
    fetchLoanStats();
  }, []);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await fetch(`${apiUrl}/interest-settings`);
        const data = await response.json();
        if (data.settings) {
          setSettings(data.settings);
        }
      } catch (err) {
        console.error("Failed to fetch settings:", err);
      }
    }
    fetchSettings();
  }, []);

  useEffect(() => {
    async function fetchMonitoringData() {
      try {
        const response = await fetch(`${apiUrl}/loans/late-payment-monitoring`);
        const data = await response.json();
        setMonitoringData(data);
      } catch (err) {
        console.error("Failed to fetch monitoring data:", err);
      }
    }
    if (showMonitoring) {
      fetchMonitoringData();
    }
  }, [showMonitoring, apiUrl]);

  const loanStats = stats ? [
    { label: "Total Applications", value: stats.totalApplications.toLocaleString(), icon: "📝", accent: "bg-sky-50 text-sky-700" },
    { label: "Active Loans", value: stats.activeLoans.toLocaleString(), icon: "💳", accent: "bg-emerald-50 text-primary-green" },
    { label: "Completed Loans", value: stats.completedLoans.toLocaleString(), icon: "✅", accent: "bg-light-green text-deep-green" },
    { label: "Total Disbursed", value: `Rs. ${(stats.totalDisbursed / 1000000).toFixed(1)}M`, icon: "💰", accent: "bg-violet-50 text-violet-700" },
    { label: "Outstanding Arrears", value: `Rs. ${(stats.totalOutstanding / 1000).toFixed(0)}K`, icon: "⚠️", accent: "bg-rose-50 text-rose-700" },
  ] : [];

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const response = await fetch(`${apiUrl}/interest-settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (response.ok) {
        const data = await response.json();
        setSettings(data.settings);
        alert("Settings saved successfully!");
      } else {
        alert("Failed to save settings. Please try again.");
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("Failed to save settings. Please try again.");
    } finally {
      setSavingSettings(false);
    }
  };

const loanModules = [
  {
    title: "Loan Applications",
    description: "New applications and application processing",
    href: "/admin/loans/applications",
    icon: "📝",
    accent: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    title: "Active Loans",
    description: "Manage currently running loans",
    href: "/admin/loans",
    icon: "💳",
    accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    title: "Loan Disbursement",
    description: "Manage approved loan releases",
    href: "/admin/loans/disbursement",
    icon: "💸",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

  return (
    <DashboardShell
      title="Loan Management"
      subtitle="Applications, active loans & disbursement"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={loanBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management" },
      ]}
    >
      {/* Loan Statistics Cards */}
      {loanStats.length > 0 && (
        <section className="mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {loanStats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col gap-2"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${stat.accent}`}
                >
                  {stat.icon}
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 truncate">{stat.label}</p>
                  <p className="text-lg font-extrabold text-slate-900 leading-tight">
                    {stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Late Payment Monitoring Section */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Late Payment Monitoring
            </h2>
            <p className="text-xs text-slate-500">
              Track overdue loans, missed installments & grace period status
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMonitoring(!showMonitoring)}
            className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
          >
            {showMonitoring ? "Hide" : "Show"} Monitoring
          </button>
        </div>

        {showMonitoring && monitoringData && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                <p className="text-[11px] text-rose-600">Overdue Loans</p>
                <p className="text-lg font-extrabold text-rose-700">{monitoringData.summary?.totalOverdueLoans || 0}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-[11px] text-amber-600">Missed Installments</p>
                <p className="text-lg font-extrabold text-amber-700">{monitoringData.summary?.totalMissedInstallments || 0}</p>
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
                <p className="text-[11px] text-sky-600">Within Grace Period</p>
                <p className="text-lg font-extrabold text-sky-700">{monitoringData.summary?.customersWithinGracePeriod || 0}</p>
              </div>
              <div className="bg-violet-50 border border-violet-200 rounded-xl p-3">
                <p className="text-[11px] text-violet-600">Exceeding Grace Period</p>
                <p className="text-lg font-extrabold text-violet-700">{monitoringData.summary?.customersExceedingGracePeriod || 0}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-[11px] text-slate-600">Total Late Interest</p>
                <p className="text-lg font-extrabold text-slate-700">Rs. {(monitoringData.summary?.totalLateInterestAmount || 0).toLocaleString()}</p>
              </div>
            </div>

            {/* Overdue Loans Table */}
            {monitoringData.loanDetails && monitoringData.loanDetails.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">Overdue Loans Summary</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="p-3">Loan ID</th>
                        <th className="p-3">Customer</th>
                        <th className="p-3">Overdue Amount</th>
                        <th className="p-3">Late Interest</th>
                        <th className="p-3">Total Outstanding</th>
                        <th className="p-3">Missed</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {monitoringData.loanDetails.slice(0, 5).map((loan: any) => (
                        <tr key={loan.loanId_db} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-semibold text-deep-green">{loan.loanId}</td>
                          <td className="p-3">
                            <p className="font-semibold text-slate-900">{loan.customerName}</p>
                            <p className="text-[11px] font-mono text-slate-500">{loan.customerId}</p>
                          </td>
                          <td className="p-3 font-semibold text-rose-600">Rs. {loan.overdueAmount.toLocaleString()}</td>
                          <td className="p-3 font-semibold text-amber-600">Rs. {loan.lateInterestAmount.toLocaleString()}</td>
                          <td className="p-3 font-bold text-slate-900">Rs. {loan.totalOutstanding.toLocaleString()}</td>
                          <td className="p-3">{loan.missedInstallments}</td>
                          <td className="p-3">
                            {loan.withinGracePeriod && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-xs font-semibold">Grace Period</span>
                            )}
                            {loan.pastGracePeriod && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">Past Grace</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Loan Management Settings Section */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Loan Management Settings
            </h2>
            <p className="text-xs text-slate-500">
              Configure late interest rates, grace periods & calculation rules
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className="px-3 py-1.5 rounded-xl bg-primary-green text-white text-xs font-semibold hover:bg-deep-green"
          >
            {showSettings ? "Hide" : "Show"} Settings
          </button>
        </div>

        {showSettings && settings && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-6">
            {/* Late Interest Toggle */}
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Enable Late Interest</h3>
                <p className="text-xs text-slate-500 mt-1">Automatically calculate late interest on missed payments</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.lateInterestEnabled || false}
                  onChange={(e) => setSettings({ ...settings, lateInterestEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-green/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-green"></div>
              </label>
            </div>

            {/* Grace Period Settings */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">⏰</span>
                Grace Period Settings
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Grace Period (Days)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={settings.gracePeriodDays || 0}
                    onChange={(e) => setSettings({ ...settings, gracePeriodDays: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Late interest starts after this period expires</p>
                </div>
              </div>
            </div>

            {/* Late Interest Settings */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">📈</span>
                Late Payment Interest Settings
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Late Interest Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={settings.lateInterestRate || 2}
                    onChange={(e) => setSettings({ ...settings, lateInterestRate: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Calculation Period</label>
                  <select
                    value={settings.lateInterestCalculationType || "monthly"}
                    onChange={(e) => setSettings({ ...settings, lateInterestCalculationType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20 bg-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Calculation Basis</label>
                  <select
                    value={settings.lateInterestCalculationBase || "overdue_installment"}
                    onChange={(e) => setSettings({ ...settings, lateInterestCalculationBase: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20 bg-white"
                  >
                    <option value="overdue_installment">Overdue Installment Amount</option>
                    <option value="outstanding_balance">Outstanding Loan Balance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Compounding Method</label>
                  <select
                    value={settings.compoundingMethod || "simple"}
                    onChange={(e) => setSettings({ ...settings, compoundingMethod: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20 bg-white"
                  >
                    <option value="simple">Simple Interest</option>
                    <option value="compound">Compound Interest</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingSettings ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Loan Management Modules (3 Modules) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Loan Management Modules
            </h2>
            <p className="text-xs text-slate-500">
              Select a module to manage loan operations
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-deep-green border border-emerald-200 text-xs font-semibold">
            3 Modules
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loanModules.map((mod) => (
            <Link
              key={mod.title}
              href={mod.href}
              className="group bg-white border border-slate-200 hover:border-primary-green rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
            >
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${mod.accent}`}
              >
                {mod.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-deep-green truncate">
                    {mod.title}
                  </h3>
                  <span className="text-slate-400 group-hover:text-primary-green text-sm">
                    →
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{mod.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
