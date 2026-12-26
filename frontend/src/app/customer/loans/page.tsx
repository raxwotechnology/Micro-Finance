"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { loanService, Loan } from "@/lib/services/loanService";
import { loanPrincipal, round2 } from "@/lib/loanMath";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/customer", icon: "🏠" },
  { label: "My Loans", href: "/customer/loans", icon: "💳" },
  { label: "Payments", href: "/customer/payments", icon: "📄" },
];

type LoanTab = "All My Loans" | "Active Loans" | "Pending Loans" | "Overdue Loans" | "Completed Loans";

export default function CustomerMyLoansPage() {
  const [activeTab, setActiveTab] = useState<LoanTab>("All My Loans");
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    async function fetchLoans() {
      try {
        const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
        if (!userStr) {
          setError("User not authenticated");
          setLoading(false);
          return;
        }

        const user = JSON.parse(userStr);
        const customerId = user.customerId || user.customerIdMongo;

        if (!customerId) {
          setError("Customer ID not found");
          setLoading(false);
          return;
        }

        const response = await loanService.getAll({ customerId });
        if (response.error) {
          setError(response.error);
        } else if (response.data) {
          setLoans((response.data as any).loans || []);
        }
      } catch (err) {
        setError("Failed to fetch loans");
      } finally {
        setLoading(false);
      }
    }

    fetchLoans();
  }, []);

  const displayLoans = loans;

  const filtered = useMemo(() => {
    let result = displayLoans;

    // Apply tab filter
    if (activeTab === "Active Loans") result = result.filter((l) => l.status === "active" || l.status === "overdue");
    if (activeTab === "Completed Loans") result = result.filter((l) => l.status === "completed" || l.status === "settled");
    if (activeTab === "Pending Loans") result = result.filter((l) => l.status === "pending" || l.status === "approved");
    if (activeTab === "Overdue Loans") result = result.filter((l) => l.isOverdue);

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((l) =>
        (l.loanId || "").toLowerCase().includes(query) ||
        (l.loanProductId?.name || "").toLowerCase().includes(query) ||
        (l.principalAmount ?? 0).toString().includes(query)
      );
    }

    return result;
  }, [activeTab, displayLoans, searchQuery]);

  const summary = useMemo(() => {
    // Applications that were not paid out are not money borrowed or owed
    const paidOut = displayLoans.filter((l) =>
      ["active", "overdue", "completed", "settled"].includes(l.status)
    );
    return {
      total: displayLoans.length,
      active: displayLoans.filter((l) => l.status === "active" || l.status === "overdue").length,
      totalBorrowed: round2(paidOut.reduce((sum, l) => sum + loanPrincipal(l), 0)),
      outstanding: round2(paidOut.reduce((sum, l) => sum + l.remainingBalance, 0)),
    };
  }, [displayLoans]);

  return (
    <DashboardShell
      title="My Loans"
      subtitle="View and manage your loan information"
      roleLabel="Customer"
      homeHref="/customer"
      bottomNavItems={customerBottomNav}
      showBack
      breadcrumbs={[
        { label: "Customer Portal", href: "/customer" },
        { label: "My Loans" },
      ]}
    >
      {/* 4 Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total Loans", value: summary.total, accent: "bg-sky-50 text-sky-700" },
          { label: "Active Loans", value: summary.active, accent: "bg-emerald-50 text-primary-green" },
          { label: "Total Borrowed", value: `Rs. ${summary.totalBorrowed.toLocaleString()}`, accent: "bg-indigo-50 text-indigo-700" },
          { label: "Outstanding", value: `Rs. ${summary.outstanding.toLocaleString()}`, accent: "bg-rose-50 text-rose-700" },
        ].map((c) => (
          <div key={c.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className={`text-lg font-extrabold mt-1 inline-block px-2 py-0.5 rounded-lg ${c.accent}`}>{loading ? "-" : c.value}</p>
          </div>
        ))}
      </section>

      {/* Sub-Navigation Buttons */}
      <div className="flex flex-wrap gap-2 mb-4">
        {(["All My Loans", "Active Loans", "Pending Loans", "Overdue Loans", "Completed Loans"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              activeTab === tab
                ? "bg-deep-green text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:border-primary-green"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search/Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Loan ID or Amount..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="text-xs text-slate-500">
            Showing {filtered.length} of {displayLoans.length} loans
          </div>
        </div>
      </div>

      {/* Loans Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-8 text-center text-slate-500">Loading loans...</div>
        ) : error ? (
          <div className="py-8 text-center text-rose-600">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Loan Amount</th>
                  <th className="py-3 px-4">Outstanding</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No loans found in {activeTab}.
                    </td>
                  </tr>
                ) : (
                  filtered.map((l) => (
                    <tr key={l._id}>
                      <td className="py-3 px-4 font-bold text-deep-green">
                        <Link href={`/customer/loans/${l._id}`} className="hover:underline">
                          {l.loanId}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-semibold">Rs. {loanPrincipal(l).toLocaleString()}</td>
                      <td className="py-3 px-4 font-bold">Rs. {(l.remainingBalance ?? 0).toLocaleString()}</td>
                      <td className="py-3 px-4 font-semibold capitalize">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          l.status === "active" ? "bg-emerald-100 text-emerald-700" :
                          l.status === "completed" || l.status === "settled" ? "bg-sky-100 text-sky-700" :
                          l.status === "pending" || l.status === "approved" ? "bg-amber-100 text-amber-700" :
                          l.status === "overdue" ? "bg-rose-100 text-rose-700" :
                          "bg-slate-100 text-slate-700"
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link href={`/customer/loans/${l._id}`} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-deep-green font-semibold hover:bg-emerald-100 transition-colors">
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
