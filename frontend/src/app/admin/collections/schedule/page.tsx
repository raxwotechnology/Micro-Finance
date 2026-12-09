"use client";

import React, { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const collectionBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Collections Hub", href: "/admin/modules/daily-collections", icon: "💵" },
  { label: "Today", href: "/admin/collections", icon: "📋" },
  { label: "Schedule", href: "/admin/collections/schedule", icon: "📅" },
  { label: "Handovers", href: "/admin/cash", icon: "🤝" },
];

type ScheduleTab = "Today's Due Payments" | "Overdue Payments" | "Employee-wise Schedule";

interface PaymentRow {
  id: string;
  customer: string;
  loanId: string;
  amount: number;
  dueDate: string;
  employee: string;
  status: "Paid" | "Partial" | "Pending" | "Overdue";
}

export default function CollectionSchedulePage() {
  const [tab, setTab] = useState<ScheduleTab>("Today's Due Payments");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [employeeFilter, setEmployeeFilter] = useState("All");

  const rows: PaymentRow[] = [
    { id: "1", customer: "Nimal Perera", loanId: "LN1001", amount: 1000, dueDate: new Date().toISOString().split('T')[0], employee: "Employee A", status: "Paid" },
    { id: "2", customer: "Kamala Jayawardena", loanId: "LN1002", amount: 1500, dueDate: new Date().toISOString().split('T')[0], employee: "Employee B", status: "Partial" },
    { id: "3", customer: "Sunil Bandara", loanId: "LN1003", amount: 1200, dueDate: new Date().toISOString().split('T')[0], employee: "Employee C", status: "Pending" },
    { id: "4", customer: "Ruwan Jayasinghe", loanId: "LN1004", amount: 2000, dueDate: new Date().toISOString().split('T')[0], employee: "Employee A", status: "Pending" },
    { id: "5", customer: "Priya Kumari", loanId: "LN1005", amount: 1800, dueDate: new Date().toISOString().split('T')[0], employee: "Employee B", status: "Pending" },
    { id: "6", customer: "Kasun Perera", loanId: "LN1006", amount: 2500, dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0], employee: "Employee C", status: "Overdue" },
    { id: "7", customer: "Tharaka Fernando", loanId: "LN1007", amount: 3000, dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0], employee: "Employee A", status: "Overdue" },
  ];

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesCustomer = row.customer.toLowerCase().includes(query);
        const matchesLoanId = row.loanId.toLowerCase().includes(query);
        if (!matchesCustomer && !matchesLoanId) return false;
      }

      // Status filter
      if (statusFilter !== "All" && row.status !== statusFilter) return false;

      // Employee filter
      if (employeeFilter !== "All" && row.employee !== employeeFilter) return false;

      // Tab filter
      const today = new Date().toISOString().split('T')[0];
      if (tab === "Today's Due Payments") {
        return row.dueDate === today;
      } else if (tab === "Overdue Payments") {
        return row.dueDate < today || row.status === "Overdue";
      }

      return true;
    });
  }, [rows, searchQuery, statusFilter, employeeFilter, tab]);

  const formatDueDate = (date: string) => {
    const today = new Date().toISOString().split('T')[0];
    if (date === today) return "Today";
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (date === yesterday) return "Yesterday";
    return date;
  };

  return (
    <DashboardShell
      title="Collection Schedule"
      subtitle="Upcoming due payments, overdue & employee schedules"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={collectionBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Daily Collections", href: "/admin/modules/daily-collections" },
        { label: "Collection Schedule" },
      ]}
    >
      <div className="flex flex-wrap gap-2 mb-5">
        {(["Today's Due Payments", "Overdue Payments", "Employee-wise Schedule"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              tab === t
                ? "bg-deep-green text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-slate-900">
          {tab} <span className="text-sm font-semibold text-slate-400">({filteredRows.length})</span>
        </h2>
      </div>

      {/* Search and Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer or loan ID..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        >
          <option value="All">Status: All</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
          <option value="Overdue">Overdue</option>
        </select>
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        >
          <option value="All">Employee: All</option>
          <option value="Employee A">Employee A</option>
          <option value="Employee B">Employee B</option>
          <option value="Employee C">Employee C</option>
        </select>
        <div className="flex items-center justify-end text-xs text-slate-500">
          Showing {filteredRows.length} of {rows.length} payments
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Loan ID</th>
                <th className="py-3 px-4">Installment Amount</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Assigned Employee</th>
                <th className="py-3 px-4">Collection Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">{r.customer}</td>
                  <td className="py-3 px-4">{r.loanId}</td>
                  <td className="py-3 px-4 font-bold">Rs. {r.amount.toLocaleString()}</td>
                  <td className="py-3 px-4">{formatDueDate(r.dueDate)}</td>
                  <td className="py-3 px-4">{r.employee}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      r.status === "Paid" ? "bg-emerald-100 text-emerald-700" :
                      r.status === "Partial" ? "bg-amber-100 text-amber-700" :
                      r.status === "Overdue" ? "bg-rose-100 text-rose-700" :
                      "bg-slate-100 text-slate-700"
                    }`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-sm text-slate-500">
                    No payments found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
