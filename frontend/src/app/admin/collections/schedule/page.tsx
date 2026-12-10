"use client";

import React, { useState, useMemo, useEffect } from "react";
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
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    fetchSchedule();
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${apiUrl}/employees`);
      const data = await response.json();
      if (data.employees) {
        setEmployees(data.employees);
      }
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  };

  const fetchSchedule = async () => {
    setLoading(true);
    try {
      // Load today + overdue + open window from repayment schedules
      const [todayRes, overdueRes, openRes] = await Promise.all([
        fetch(`${apiUrl}/repayment-schedule/due?scope=today`),
        fetch(`${apiUrl}/repayment-schedule/due?scope=overdue`),
        fetch(`${apiUrl}/repayment-schedule/due?scope=all_open`),
      ]);

      const [todayData, overdueData, openData] = await Promise.all([
        todayRes.json(),
        overdueRes.json(),
        openRes.json(),
      ]);

      const merged = new Map<string, PaymentRow>();
      const pushRows = (list: any[]) => {
        (list || []).forEach((p: any) => {
          const id = p.id || `${p.loanId}-${p.dueDate}-${p.installmentNumber}`;
          merged.set(id, {
            id,
            customer: p.customer || "Unknown",
            loanId: p.loanId || "-",
            amount: Number(p.amount) || 0,
            dueDate: p.dueDate || "-",
            employee: p.employee || "Unassigned",
            status: p.status || "Pending",
          });
        });
      };

      pushRows(todayData.payments);
      pushRows(overdueData.payments);
      pushRows(openData.payments);
      // Also merge legacy overdue endpoint if due route empty for older data
      if ((!overdueData.payments || overdueData.payments.length === 0)) {
        try {
          const legacy = await fetch(`${apiUrl}/repayment-schedule/overdue`);
          const legacyData = await legacy.json();
          (legacyData.overduePayments || []).forEach((p: any) => {
            const id = p._id || p.scheduleId || `${p.loanId}-${p.dueDate}`;
            merged.set(id, {
              id,
              customer: p.customerName || "Unknown",
              loanId: p.loanId || "-",
              amount: Number(p.remainingAmount ?? p.totalOutstanding ?? 0),
              dueDate: p.dueDate
                ? new Date(p.dueDate).toISOString().split("T")[0]
                : "-",
              employee: "Unassigned",
              status: "Overdue",
            });
          });
        } catch {
          // ignore legacy fallback errors
        }
      }

      setRows(Array.from(merged.values()));
    } catch (error) {
      console.error("Failed to fetch schedule:", error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesCustomer = row.customer.toLowerCase().includes(query);
        const matchesLoanId = row.loanId.toLowerCase().includes(query);
        if (!matchesCustomer && !matchesLoanId) return false;
      }

      if (statusFilter !== "All" && row.status !== statusFilter) return false;
      if (employeeFilter !== "All" && row.employee !== employeeFilter) return false;

      const today = new Date().toISOString().split("T")[0];
      if (tab === "Today's Due Payments") {
        return row.dueDate === today;
      }
      if (tab === "Overdue Payments") {
        return row.dueDate < today || row.status === "Overdue";
      }
      return true;
    });
  }, [rows, searchQuery, statusFilter, employeeFilter, tab]);

  const formatDueDate = (date: string) => {
    const today = new Date().toISOString().split("T")[0];
    if (date === today) return "Today";
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    if (date === yesterday) return "Yesterday";
    return date;
  };

  const employeeOptions = useMemo(() => {
    const names = new Set<string>();
    employees.forEach((e) => e.name && names.add(e.name));
    rows.forEach((r) => r.employee && names.add(r.employee));
    return Array.from(names).sort();
  }, [employees, rows]);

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
      <div className="flex flex-wrap gap-2 mb-4">
        {(["Today's Due Payments", "Overdue Payments", "Employee-wise Schedule"] as const).map(
          (t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                tab === t
                  ? "bg-deep-green text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:border-primary-green"
              }`}
            >
              {t}
            </button>
          )
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search customer or loan ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Partial">Partial</option>
          <option value="Overdue">Overdue</option>
          <option value="Paid">Paid</option>
        </select>
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Employees</option>
          {employeeOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Loan ID</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading schedule...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No scheduled payments found for this view.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.customer}</td>
                    <td className="py-3 px-4 font-bold text-deep-green">{row.loanId}</td>
                    <td className="py-3 px-4 font-semibold">
                      Rs. {row.amount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">{formatDueDate(row.dueDate)}</td>
                    <td className="py-3 px-4">{row.employee}</td>
                    <td className="py-3 px-4 font-semibold">{row.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
