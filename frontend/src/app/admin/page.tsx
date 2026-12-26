"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Download,
  Printer,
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
import { toSLDate } from "@/lib/dates";

const emptySubscribe = () => () => {};

export default function AdminDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");

  useEffect(() => {
    const today = toSLDate();
    setFromDate(today);
    setToDate(today);
  }, []);

  const [reportData, setReportData] = useState<{
    from: string;
    to: string;
    groups: Array<{
      productName: string;
      rows: Array<{
        id: string;
        docNo: string;
        date: string;
        customerName: string;
        customerPhone: string;
        paidCapital: number;
        paidInterest: number;
        totalPaid: number;
      }>;
      subTotal: {
        paidCapital: number;
        paidInterest: number;
        totalPaid: number;
      };
    }>;
    grandTotal: {
      paidCapital: number;
      paidInterest: number;
      totalPaid: number;
    };
    employeeSummary: Array<{
      employeeId: string;
      employeeCode: string;
      name: string;
      receiptsCount: number;
      paidCapital: number;
      paidInterest: number;
      docCharges: number;
      totalCollected: number;
    }>;
    employeeGrandTotal: {
      receiptsCount: number;
      paidCapital: number;
      paidInterest: number;
      docCharges: number;
      totalCollected: number;
    };
    employees: Array<{
      _id: string;
      name: string;
      employeeId: string;
    }>;
  } | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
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
    if (!fromDate || !toDate) return;
    async function fetchPaymentReport() {
      setReportLoading(true);
      try {
        const params = new URLSearchParams({
          from: fromDate,
          to: toDate,
        });
        if (selectedEmployeeId) {
          params.set("employeeId", selectedEmployeeId);
        }
        const res = await api.get<{
          from: string;
          to: string;
          groups: any[];
          grandTotal: any;
          employeeSummary: any[];
          employeeGrandTotal: any;
          employees: any[];
        }>(`/dashboard/payment-collection-report?${params.toString()}`);
        if (res.data) {
          setReportData({
            from: res.data.from,
            to: res.data.to,
            groups: res.data.groups || [],
            grandTotal: res.data.grandTotal || {
              paidCapital: 0,
              paidInterest: 0,
              totalPaid: 0,
            },
            employeeSummary: res.data.employeeSummary || [],
            employeeGrandTotal: res.data.employeeGrandTotal || {
              receiptsCount: 0,
              paidCapital: 0,
              paidInterest: 0,
              docCharges: 0,
              totalCollected: 0,
            },
            employees: res.data.employees || [],
          });
        }
      } catch (err) {
        console.error("Failed to fetch payment collection report:", err);
      } finally {
        setReportLoading(false);
      }
    }
    fetchPaymentReport();
  }, [fromDate, toDate, selectedEmployeeId]);

  const formatReportDate = (dateStr: string) => {
    if (!dateStr) return "";
    return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleDownloadReportExcel = () => {
    if (!reportData) return;
    const lines: string[] = [
      `"Payment Collection Report"`,
      `"The Period Of ${formatReportDate(reportData.from)} To ${formatReportDate(reportData.to)}"`,
      "",
      `"Loan Product","Doc. No","Date","Customer","Paid Capital","Paid Interest","Total Paid"`,
    ];

    for (const group of reportData.groups) {
      for (const row of group.rows) {
        lines.push(
          [
            `"${group.productName}"`,
            `"${row.docNo}"`,
            `"${row.date}"`,
            `"${row.customerName} - ${row.customerPhone}"`,
            row.paidCapital.toFixed(2),
            row.paidInterest.toFixed(2),
            row.totalPaid.toFixed(2),
          ].join(",")
        );
      }
      lines.push(
        [
          `"${group.productName}"`,
          `"Sub Total"`,
          `""`,
          `""`,
          group.subTotal.paidCapital.toFixed(2),
          group.subTotal.paidInterest.toFixed(2),
          group.subTotal.totalPaid.toFixed(2),
        ].join(",")
      );
    }

    lines.push(
      [
        `"TOTAL"`,
        `""`,
        `""`,
        `""`,
        reportData.grandTotal.paidCapital.toFixed(2),
        reportData.grandTotal.paidInterest.toFixed(2),
        reportData.grandTotal.totalPaid.toFixed(2),
      ].join(",")
    );

    if (reportData.employeeSummary?.length > 0) {
      lines.push("", `"Employee-Wise Collection Summary"`, `"Employee","Receipts","Paid Capital","Paid Interest","Doc Charges","Total Collected"`);
      for (const emp of reportData.employeeSummary) {
        lines.push(
          [
            `"${emp.name}"`,
            emp.receiptsCount,
            emp.paidCapital.toFixed(2),
            emp.paidInterest.toFixed(2),
            emp.docCharges.toFixed(2),
            emp.totalCollected.toFixed(2),
          ].join(",")
        );
      }
      lines.push(
        [
          `"Grand Total"`,
          reportData.employeeGrandTotal?.receiptsCount ?? 0,
          (reportData.employeeGrandTotal?.paidCapital ?? 0).toFixed(2),
          (reportData.employeeGrandTotal?.paidInterest ?? 0).toFixed(2),
          (reportData.employeeGrandTotal?.docCharges ?? 0).toFixed(2),
          (reportData.employeeGrandTotal?.totalCollected ?? 0).toFixed(2),
        ].join(",")
      );
    }

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Payment_Collection_Report_${reportData.from}_to_${reportData.to}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    if (!reportData) return;
    const win = window.open("", "_blank", "width=900,height=900");
    if (!win) return;

    const groupsHtml = reportData.groups
      .map(
        (g) => `
      <tr class="group-row"><td colspan="6">${g.productName}</td></tr>
      ${g.rows
        .map(
          (r) => `
        <tr>
          <td>${r.docNo}</td>
          <td>${r.date}</td>
          <td>${r.customerName} - ${r.customerPhone}</td>
          <td class="num">${r.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${r.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${r.totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      `
        )
        .join("")}
      <tr class="subtotal-row">
        <td colspan="3"><strong>Sub Total</strong></td>
        <td class="num">${g.subTotal.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num">${g.subTotal.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num"><strong>${g.subTotal.totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
      </tr>
    `
      )
      .join("");

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Payment Collection Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #0f172a; font-size: 12px; }
    h2 { text-align: center; margin: 0 0 4px; font-size: 18px; }
    p.sub { text-align: center; margin: 0 0 16px; color: #475569; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #a7f3d0; color: #064e3b; padding: 8px; text-align: left; border-bottom: 1px solid #cbd5e1; }
    th.num, td.num { text-align: right; }
    td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; }
    tr.group-row td { background: #0ea5e9; color: #ffffff; font-weight: 700; }
    tr.subtotal-row td { background: #f8fafc; border-bottom: 2px solid #cbd5e1; }
    tr.total-row td { background: #ecfdf5; font-weight: 800; font-size: 13px; border-top: 2px solid #059669; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h2>Payment Collection Report</h2>
  <p class="sub">The Period Of ${formatReportDate(reportData.from)} To ${formatReportDate(reportData.to)}</p>
  <table>
    <thead>
      <tr>
        <th>Doc. No</th>
        <th>Date</th>
        <th>Customer</th>
        <th class="num">Paid Capital</th>
        <th class="num">Paid Interest</th>
        <th class="num">Total Paid</th>
      </tr>
    </thead>
    <tbody>
      ${groupsHtml}
      <tr class="total-row">
        <td colspan="3">Total</td>
        <td class="num">${reportData.grandTotal.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num">${reportData.grandTotal.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num">${reportData.grandTotal.totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      </tr>
    </tbody>
  </table>
  ${
    (reportData.employeeSummary?.length ?? 0) > 0
      ? `<h3 style="margin:24px 0 8px;font-size:15px;">Employee-Wise Collection Summary</h3>
         <table>
           <thead>
             <tr>
               <th>Employee</th>
               <th class="num">Receipts</th>
               <th class="num">Paid Capital</th>
               <th class="num">Paid Interest</th>
               <th class="num">Doc Charges</th>
               <th class="num">Total Collected</th>
             </tr>
           </thead>
           <tbody>
             ${(reportData.employeeSummary || [])
               .map(
                 (emp) => `
               <tr>
                 <td><strong>${emp.name}</strong></td>
                 <td class="num">${emp.receiptsCount}</td>
                 <td class="num">${emp.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                 <td class="num">${emp.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                 <td class="num">${emp.docCharges.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                 <td class="num"><strong>${emp.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
               </tr>`
               )
               .join("")}
             <tr class="total-row">
               <td>Grand Total</td>
               <td class="num">${reportData.employeeGrandTotal?.receiptsCount ?? 0}</td>
               <td class="num">${(reportData.employeeGrandTotal?.paidCapital ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
               <td class="num">${(reportData.employeeGrandTotal?.paidInterest ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
               <td class="num">${(reportData.employeeGrandTotal?.docCharges ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
               <td class="num">${(reportData.employeeGrandTotal?.totalCollected ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
             </tr>
           </tbody>
         </table>`
      : ""
  }
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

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
      id: tx.id,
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

      {/* Payment Collection Report (Grouped by Loan Product) */}
      <section className="mb-8">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
          {/* Top Action & Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Payment Collection Report
              </h3>
              <p className="text-xs text-slate-500">
                The Period Of {formatReportDate(fromDate)} To {formatReportDate(toDate)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium">From</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium">To</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              >
                <option value="">All Employees</option>
                {reportData?.employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handlePrintReport}
                disabled={!reportData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5 text-amber-600" />
                Print
              </button>
              <button
                type="button"
                onClick={handleDownloadReportExcel}
                disabled={!reportData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-300 bg-white hover:bg-sky-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-sky-600" />
                Download Excel
              </button>
            </div>
          </div>

          {reportLoading ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Loading payment collection report...
            </div>
          ) : !reportData || reportData.groups.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No collections recorded for {fromDate} to {toDate}.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-emerald-200/80 text-emerald-950 font-bold border-b border-emerald-300">
                    <th className="py-2.5 px-3">Doc. No</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3 text-right">Paid Capital</th>
                    <th className="py-2.5 px-3 text-right">Paid Interest</th>
                    <th className="py-2.5 px-3 text-right">Total Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.groups.map((group) => (
                    <React.Fragment key={group.productName}>
                      <tr className="bg-sky-500 text-white font-bold">
                        <td colSpan={6} className="py-2 px-3">
                          {group.productName}
                        </td>
                      </tr>
                      {group.rows.map((row) => (
                        <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">
                            {row.docNo}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                            {row.date}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800">
                            {row.customerName} - {row.customerPhone}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-800 tabular-nums">
                            {row.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-800 tabular-nums">
                            {row.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums">
                            {row.totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-900">
                        <td colSpan={3} className="py-2.5 px-3">
                          Sub Total
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {group.subTotal.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {group.subTotal.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {group.subTotal.totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-emerald-50 border-t-2 border-emerald-300 font-extrabold text-slate-900">
                    <td colSpan={3} className="py-3 px-3">
                      Total
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {reportData.grandTotal.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {reportData.grandTotal.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right text-sm text-emerald-700 tabular-nums">
                      {reportData.grandTotal.totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Employee-Wise Collection Summary (Synced with From/To Dates) */}
          {!reportLoading && reportData && (reportData.employeeSummary?.length ?? 0) > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">
                    Employee-Wise Collection Summary
                  </h4>
                  <p className="text-xs text-slate-500">
                    Click an employee row to filter the report above ({formatReportDate(fromDate)} – {formatReportDate(toDate)})
                  </p>
                </div>
                {selectedEmployeeId && (
                  <button
                    type="button"
                    onClick={() => setSelectedEmployeeId("")}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Show All Employees
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                      <th className="py-2.5 px-3">Employee</th>
                      <th className="py-2.5 px-3 text-center">Receipts</th>
                      <th className="py-2.5 px-3 text-right">Paid Capital</th>
                      <th className="py-2.5 px-3 text-right">Paid Interest</th>
                      <th className="py-2.5 px-3 text-right">Doc Charges</th>
                      <th className="py-2.5 px-3 text-right">Total Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportData.employeeSummary.map((emp) => {
                      const isSelected = selectedEmployeeId === emp.employeeId;
                      return (
                        <tr
                          key={emp.employeeId}
                          onClick={() =>
                            emp.employeeId !== "unassigned" &&
                            setSelectedEmployeeId(isSelected ? "" : emp.employeeId)
                          }
                          className={`transition-colors ${
                            emp.employeeId !== "unassigned" ? "cursor-pointer" : ""
                          } ${
                            isSelected ? "bg-emerald-50/70" : "hover:bg-slate-50/70"
                          }`}
                        >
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
                            Rs. {emp.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums">
                            Rs. {emp.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right text-amber-700 tabular-nums">
                            Rs. {emp.docCharges.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700 tabular-nums">
                            Rs. {emp.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50 border-t-2 border-emerald-300 font-extrabold text-emerald-950">
                      <td className="py-3 px-3">Grand Total</td>
                      <td className="py-3 px-3 text-center tabular-nums">
                        {reportData.employeeGrandTotal.receiptsCount}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        Rs. {reportData.employeeGrandTotal.paidCapital.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        Rs. {reportData.employeeGrandTotal.paidInterest.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        Rs. {reportData.employeeGrandTotal.docCharges.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right text-sm text-emerald-700 tabular-nums">
                        Rs. {reportData.employeeGrandTotal.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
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
              {recentTransactions.map((tx: any, idx: number) => (
                <div
                  key={tx.id || `${tx.ref}-${idx}`}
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
