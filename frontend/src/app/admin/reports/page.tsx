"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { loanPrincipal } from "@/lib/loanMath";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/finance", icon: "📊" },
  { label: "Settings", href: "/admin/settings", icon: "⚙️" },
];

const REPORT_TYPES = [
  "Total Loan Report",
  "Active Loan Report",
  "Pending Application Report",
  "Approved Loan Report",
  "Rejected Loan Report",
  "Loan Disbursement Report",
  "Loan Collection Report",
  "Outstanding Loan Report",
  "Overdue Loan Report",
  "Daily Interest Report",
  "Arrears Interest Report",
  "Document Charges Report",
  "Loan Settlement Report",
  "Employee-wise Loan Report",
  "Customer-wise Loan Report",
  "Loan Product Performance Report",
  "Loan Maturity Report",
  "Early Settlement Report",
  "Daily Collection Report",
  "Employee-wise Collection Report",
  "Customer-wise Collection Report",
  "Loan-wise Collection Report",
  "Missed Payment Report",
  "Partial Payment Report",
  "Arrears Report",
  "Late Interest Report",
  "Cash Handover Report",
  "Cash Difference Report",
  "Bank Deposit Report",
  "Cash-in-Hand Report",
  "Collection Performance Report",
  "Monthly Collection Report",
];

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState(REPORT_TYPES[0]);
  const [statusFilter, setStatusFilter] = useState("");
  const [datePreset, setDatePreset] = useState("all");
  const [loans, setLoans] = useState<any[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    fetch(`${apiUrl}/loans`)
      .then((r) => r.json())
      .then((d) => setLoans(d.loans || []))
      .catch(() => {});
  }, []);

  const filtered = statusFilter
    ? loans.filter((l) =>
        statusFilter === "overdue" ? l.isOverdue : l.status === statusFilter
      )
    : loans;

  function exportCSV() {
    const headers = [
      "Loan ID",
      "Customer",
      "Principal",
      "Duration",
      "Daily Installment",
      "Remaining",
      "Status",
    ];
    const rows = filtered.map((l) => [
      l.loanId,
      `"${l.customerId?.fullName || "-"}"`,
      loanPrincipal(l),
      l.durationDays,
      l.dailyInstallment,
      l.remainingBalance,
      l.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
  }

  return (
    <DashboardShell
      title="Reports & Analytics"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <p className="text-xs text-slate-500 mb-3">
        <Link href="/admin" className="hover:text-primary-green">
          Dashboard
        </Link>{" "}
        / <span className="text-slate-800 font-medium">Reports &amp; Analytics</span>
      </p>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
          >
            {REPORT_TYPES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="active">Active</option>
            <option value="overdue">Overdue</option>
            <option value="settled">Settled</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
          >
            ⬇ Export Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-light-green text-deep-green text-xs font-semibold"
          >
            🖨️ Print / PDF
          </button>
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">{reportType}</h2>
          <span className="text-xs text-slate-500">
            {filtered.length} record(s)
          </span>
        </div>
        <table className="w-full text-left border-collapse text-xs min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3">Loan ID</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Principal</th>
              <th className="p-3">Duration</th>
              <th className="p-3">Daily</th>
              <th className="p-3">Remaining</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((l) => (
              <tr key={l._id}>
                <td className="p-3 font-mono font-semibold text-deep-green">
                  {l.loanId}
                </td>
                <td className="p-3 font-semibold">
                  {l.customerId?.fullName || "-"}
                </td>
                <td className="p-3">Rs. {loanPrincipal(l).toLocaleString()}</td>
                <td className="p-3">{l.durationDays} Days</td>
                <td className="p-3">Rs. {l.dailyInstallment}</td>
                <td className="p-3">Rs. {l.remainingBalance.toLocaleString()}</td>
                <td className="p-3 capitalize">{l.status}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  No records match this report filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
