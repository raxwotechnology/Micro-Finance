"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { toast } from "sonner";
import { DataStatus } from "@/components/DataStatus";
import { employeeLoansUrl, useCachedGet } from "@/lib/dataCache";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Loans", href: "/employee/loans", icon: "💵" },
  { label: "Collect", href: "/employee/collections", icon: "💰" },
];

type LoanTab = "All My Loans" | "Active Loans" | "Overdue Loans" | "Repayment Schedule" | "Completed Loans";

interface Loan {
  _id: string;
  loanId: string;
  customerId: {
    _id: string;
    fullName: string;
  };
  principalAmount: number;
  approvedAmount: number;
  durationDays: number;
  dailyInstallment: number;
  remainingBalance: number;
  status: string;
  dailyInterestRate: number;
  isOverdue?: boolean;
  createdAt: string;
}

export default function EmployeeMyLoansPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<LoanTab>("All My Loans");
  const [query, setQuery] = useState("");
  const [loansUrl, setLoansUrl] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user) {
      toast.error("Please log in to view loans");
      router.replace("/login");
      return;
    }
    const employeeId = user.id || user._id || user.userId;
    setLoansUrl(
      user.role === "admin" || !employeeId
        ? "/loans" // every loan with its schedule would be too big an answer
        : employeeLoansUrl(employeeId)
    );
  }, [router]);

  const loansQuery = useCachedGet<{ loans: (Loan & { schedule?: any[] })[] }>(loansUrl);
  const { loading, error } = loansQuery;
  const loans = useMemo(() => loansQuery.data?.loans || [], [loansQuery.data]);

  useEffect(() => {
    if (error) toast.error("Failed to load loans");
  }, [error]);

  const filtered = useMemo(() => {
    return loans.filter((l) => {
      if (activeTab === "Active Loans" && l.status !== "active" && l.status !== "overdue") return false;
      if (activeTab === "Overdue Loans" && !l.isOverdue) return false;
      if (activeTab === "Completed Loans" && l.status !== "completed" && l.status !== "settled") return false;
      if (activeTab === "Repayment Schedule") {
        const hasUpcomingSchedule = l.schedule
          ? l.schedule.some((s: any) => (s.unpaidAmount ?? 0) > 0)
          : ["active", "overdue"].includes(l.status) && l.remainingBalance > 0;
        if (!hasUpcomingSchedule) return false;
      }
      if (
        query &&
        !l.loanId?.toLowerCase().includes(query.toLowerCase()) &&
        !l.customerId?.fullName?.toLowerCase().includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, query, loans]);

  return (
    <DashboardShell
      title="My Loans"
      subtitle="Assigned loans, repayment schedules & overdue tracking"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "My Loans" },
      ]}
    >
      <DataStatus queries={[loansQuery]} />

      {/* 5 Sub-Navigation Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-5">
        {(["All My Loans", "Active Loans", "Overdue Loans", "Repayment Schedule", "Completed Loans"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              activeTab === tab
                ? "bg-deep-green text-white border-deep-green shadow-xs"
                : "bg-white text-slate-800 border-slate-200 hover:border-primary-green"
            }`}
          >
            <p className="text-xs font-bold">{tab}</p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="mb-5">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Loan ID or Customer Name..."
          className="w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
        />
      </div>

      {/* Loans Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-slate-500">Loading loans...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-slate-500">No loans found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Loan Amount</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Installment</th>
                  <th className="py-3 px-4">Outstanding</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => {
                  const rawStatus = l.isOverdue ? "overdue" : l.status || "pending";
                  const status = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
                  return (
                    <tr key={l._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-emerald-700">
                        <Link href={`/employee/loans/${l._id}`} className="hover:underline">
                          {l.loanId || "-"}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{l.customerId?.fullName || "Unknown"}</td>
                      <td className="py-3 px-4 tabular-nums">Rs. {(l.approvedAmount ?? l.principalAmount ?? 0).toLocaleString()}</td>
                      <td className="py-3 px-4">{l.durationDays ?? 0} Days</td>
                      <td className="py-3 px-4 font-semibold tabular-nums">Rs. {(l.dailyInstallment ?? 0).toLocaleString()}</td>
                      <td className="py-3 px-4 font-bold tabular-nums">Rs. {(l.remainingBalance ?? 0).toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            status === "Active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : status === "Overdue"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <Link href={`/employee/loans/${l._id}`} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                          View
                        </Link>
                        {(l.status === "active" || l.status === "overdue") && (
                          <Link href={`/employee/collections?loanId=${l._id}`} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                            Collect
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
