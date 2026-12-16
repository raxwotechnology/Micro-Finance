"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_MODULES } from "@/lib/adminModules";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { AdminAnalyticsCharts } from "@/components/charts/AdminAnalyticsCharts";
import api from "@/lib/api";

const emptySubscribe = () => () => {};

export default function AdminDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [collectionDate, setCollectionDate] = useState("");

  useEffect(() => {
    setCollectionDate(new Date().toISOString().split("T")[0]);
  }, []);
  const [empSummary, setEmpSummary] = useState<{
    employees: Array<{
      employeeId: string;
      employeeCode: string;
      name: string;
      receiptsCount: number;
      installmentAndDiAmount: number;
      documentChargeAmount: number;
      totalCollected: number;
    }>;
    grandTotal: {
      receiptsCount: number;
      installmentAndDiAmount: number;
      documentChargeAmount: number;
      totalCollected: number;
    };
  } | null>(null);
  const [empSummaryLoading, setEmpSummaryLoading] = useState(false);
  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () =>
      new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "short",
      }),
    () => ""
  );

  useEffect(() => {
    async function fetchDashboardStats() {
      setLoading(true);
      try {
        const response = await api.get<{ stats: any }>("/dashboard/stats");
        if (response.data) {
          setStats(response.data.stats);
        }
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
        setStats(null);
      }
      setLoading(false);
    }
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    if (!collectionDate) return;
    async function fetchEmployeeSummary() {
      setEmpSummaryLoading(true);
      try {
        const res = await api.get<{
          employees: any[];
          grandTotal: any;
        }>(`/dashboard/employee-collections?date=${collectionDate}`);
        if (res.data) {
          setEmpSummary({
            employees: res.data.employees || [],
            grandTotal: res.data.grandTotal || {
              receiptsCount: 0,
              installmentAndDiAmount: 0,
              documentChargeAmount: 0,
              totalCollected: 0,
            },
          });
        }
      } catch (err) {
        console.error("Failed to fetch employee collection summary:", err);
      } finally {
        setEmpSummaryLoading(false);
      }
    }
    fetchEmployeeSummary();
  }, [collectionDate]);

  const financialOverviewCards = stats ? [
    {
      label: "Total Customers",
      value: (stats.totalCustomers ?? 0).toLocaleString(),
      icon: "users",
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    },
    {
      label: "Active Loans",
      value: (stats.activeLoans ?? 0).toLocaleString(),
      icon: "loans",
      accent: "bg-sky-50 text-sky-700 border-sky-200/70",
    },
    {
      label: "Outstanding Balance",
      value: `Rs. ${((stats.outstandingBalance ?? 0) / 1000000).toFixed(1)}M`,
      icon: "wallet",
      accent: "bg-violet-50 text-violet-700 border-violet-200/70",
    },
    {
      label: "Today's Collection",
      value: `Rs. ${((stats.todayCollectionAmount ?? 0) / 1000).toFixed(0)}K`,
      icon: "collections",
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    },
  ] : [];

  const recentTransactions = stats?.recentTransactions?.map((tx: any) => {
    const rawStatus = tx.status || "pending";
    return {
      title: "Collection",
      ref: tx.ref || "-",
      amount: tx.amount ?? 0,
      status: rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1),
      tone: (rawStatus === "paid" || rawStatus === "completed" ? "emerald" : rawStatus === "partial" ? "amber" : "slate") as BadgeTone,
      amountClass: "text-emerald-700",
    };
  }) || [];

  const notifications: any[] = [];

  const filteredModules = ADMIN_MODULES.filter((mod) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      mod.title.toLowerCase().includes(q) ||
      mod.description.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardShell
      title="LAEL Investment Admin"
      subtitle="Manage your finance operations"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={[]}
      isAdmin
    >
      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search modules, customers, or operations..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 shadow-2xs transition-all"
          />
        </div>
      </div>

      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-white p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-emerald-950/10">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Welcome back, Admin
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
            Manage your finance operations from one central command center.
          </p>
          {todayStr && (
            <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white text-xs font-medium">
              <Calendar className="w-3.5 h-3.5 text-emerald-300" />
              {todayStr}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink
            href="/admin/customers/new"
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="plus" className="w-3.5 h-3.5" />}
          >
            New Customer
          </ButtonLink>
          <ButtonLink
            href="/admin/loans"
            variant="primary"
            size="sm"
            rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
            className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold"
          >
            Review Loans
          </ButtonLink>
        </div>
      </section>

      {/* Financial Summary Cards */}
      <section className="mb-8">
        {financialOverviewCards.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center text-sm text-slate-500">
            No financial data available
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {financialOverviewCards.map((card) => (
              <div
                key={card.label}
                className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-sm transition-shadow flex items-center gap-3.5"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.accent}`}
                >
                  <AppIcon name={card.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500 truncate">
                    {card.label}
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight tabular-nums mt-0.5">
                    {card.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Employee Daily Collection Summary */}
      <section className="mb-8">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Employee Daily Collection Summary
              </h3>
              <p className="text-xs text-slate-500">
                Daily collection breakdown and total per field officer
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <Link
                href="/admin/collections"
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                All Collections →
              </Link>
            </div>
          </div>

          {empSummaryLoading ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Loading employee collection summary...
            </div>
          ) : !empSummary || empSummary.employees.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No employee collections recorded for {collectionDate}.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200/70 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">Employee</th>
                    <th className="py-2.5 px-3 text-center">Receipts</th>
                    <th className="py-2.5 px-3 text-right">Installments + DI</th>
                    <th className="py-2.5 px-3 text-right">Doc Charges</th>
                    <th className="py-2.5 px-3 text-right">Total Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {empSummary.employees.map((emp) => (
                    <tr key={emp.employeeId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-slate-900">{emp.name}</p>
                        {emp.employeeCode !== "-" && (
                          <p className="text-[11px] font-mono text-slate-500">
                            {emp.employeeCode}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-700 tabular-nums">
                        {emp.receiptsCount}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums">
                        Rs. {emp.installmentAndDiAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right text-amber-700 tabular-nums">
                        Rs. {emp.documentChargeAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700 tabular-nums">
                        Rs. {emp.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-emerald-50/80 border-t border-emerald-200 font-extrabold text-emerald-950">
                    <td className="py-3 px-3">Grand Total</td>
                    <td className="py-3 px-3 text-center tabular-nums">
                      {empSummary.grandTotal.receiptsCount}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      Rs. {empSummary.grandTotal.installmentAndDiAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      Rs. {empSummary.grandTotal.documentChargeAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right text-sm text-emerald-700 tabular-nums">
                      Rs. {empSummary.grandTotal.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Management Modules */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Management Modules
            </h3>
            <p className="text-xs text-slate-500">
              Select a module to open its sub-navigation and operations
            </p>
          </div>
          <Badge tone="emerald" dot={false}>
            {filteredModules.length} Modules
          </Badge>
        </div>

        {filteredModules.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center text-sm text-slate-500">
            No modules match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map((mod) => (
              <Link
                key={mod.slug}
                href={`/admin/modules/${mod.slug}`}
                className="group bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-150 flex items-start gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${mod.accent}`}
                >
                  <AppIcon name={mod.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-emerald-800 truncate transition-colors">
                      {mod.title}
                    </h4>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {mod.description}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-2.5">
                    {mod.subModules.length} Sub-module
                    {mod.subModules.length > 1 ? "s" : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Charts & Analytics */}
      <AdminAnalyticsCharts />

      {/* Recent Transactions & Notifications */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Recent Transactions
            </h3>
            <ButtonLink
              href="/admin/collections"
              variant="ghost"
              size="xs"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              All Activity
            </ButtonLink>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">
              No recent transactions
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.map((tx: any) => (
                <div
                  key={tx.ref}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500">{tx.ref}</p>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <span
                      className={`text-sm font-bold tabular-nums ${tx.amountClass}`}
                    >
                      {tx.amount}
                    </span>
                    <Badge tone={tx.tone}>{tx.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Notifications
          </h3>
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">
              No notifications
            </div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((note) => (
                <Link
                  key={note.title}
                  href={note.href}
                  className="block p-3 rounded-xl bg-slate-50/80 hover:bg-emerald-50/70 border border-slate-200/60 hover:border-emerald-200 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    {note.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">{note.time}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </DashboardShell>
  );
}
