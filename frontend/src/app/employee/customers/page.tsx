"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { toast } from "sonner";
import { DataStatus } from "@/components/DataStatus";
import {
  employeeCustomersUrl,
  employeeLoansUrl,
  useCachedGet,
  useCurrentUserId,
} from "@/lib/dataCache";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Collect", href: "/employee/collections", icon: "💰" },
  { label: "Cash", href: "/employee/cash", icon: "🏦" },
];

type TabFilter = "All My Customers" | "Active Customers" | "Overdue Customers" | "Inactive Customers";

interface Customer {
  _id: string;
  customerId: string;
  fullName: string;
  nic: string;
  phone: string;
  address: string;
  accountStatus: string;
  verificationStatus: string;
  createdAt: string;
}

export default function EmployeeMyCustomersPage() {
  const [activeTab, setActiveTab] = useState<TabFilter>("All My Customers");
  const [query, setQuery] = useState("");
  const employeeId = useCurrentUserId();
  const customersQuery = useCachedGet<{ customers: Customer[] }>(
    employeeId ? employeeCustomersUrl(employeeId) : null
  );
  const loansQuery = useCachedGet<{ loans: any[] }>(
    employeeId ? employeeLoansUrl(employeeId) : null
  );
  const loading = customersQuery.loading || loansQuery.loading;
  const customers = useMemo(
    () => customersQuery.data?.customers || [],
    [customersQuery.data]
  );
  const loadError = customersQuery.error;

  useEffect(() => {
    if (loadError) toast.error("Failed to load customers");
  }, [loadError]);

  const customerLoanStatus = useMemo(() => {
    const statusMap: Record<string, "Active" | "Overdue" | "Inactive"> = {};
    // Without the loans the list falls back to the account status
    if (!loansQuery.data) return statusMap;
    for (const c of customers) statusMap[c._id] = "Inactive";
    for (const loan of loansQuery.data.loans || []) {
      const id = loan.customerId?._id;
      if (!id || !statusMap[id]) continue;
      if (loan.isOverdue) statusMap[id] = "Overdue";
      else if (loan.status === "active" && statusMap[id] !== "Overdue") {
        statusMap[id] = "Active";
      }
    }
    return statusMap;
  }, [customers, loansQuery.data]);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const status = customerLoanStatus[c._id] || (c.accountStatus === "active" ? "Active" : "Inactive");
      if (activeTab === "Active Customers" && status !== "Active") return false;
      if (activeTab === "Overdue Customers" && status !== "Overdue") return false;
      if (activeTab === "Inactive Customers" && status !== "Inactive") return false;
      if (
        query &&
        !c.fullName?.toLowerCase().includes(query.toLowerCase()) &&
        !c.customerId?.toLowerCase().includes(query.toLowerCase()) &&
        !c.nic?.includes(query) &&
        !c.phone?.includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, query, customers, customerLoanStatus]);

  return (
    <DashboardShell
      title="My Customers"
      subtitle="Customers assigned to you by Admin"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "My Customers" },
      ]}
    >
      <DataStatus queries={[customersQuery, loansQuery]} />

      {/* 4 Sub-Navigation Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {(["All My Customers", "Active Customers", "Overdue Customers", "Inactive Customers"] as const).map((tab) => (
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
          placeholder="Search by Name, Customer ID, NIC, or Phone..."
          className="w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-slate-500">Loading customers...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-slate-500">No customers found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Customer ID</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">NIC</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  const status = customerLoanStatus[c._id] || (c.accountStatus === "active" ? "Active" : "Inactive");
                  return (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-emerald-700">
                        <Link href={`/employee/customers/${c.customerId}`} className="hover:underline">
                          {c.customerId}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{c.fullName}</td>
                      <td className="py-3 px-4 text-slate-600">{c.nic}</td>
                      <td className="py-3 px-4 text-slate-600">{c.phone}</td>
                      <td className="py-3 px-4 text-slate-600">{c.address}</td>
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
                        <Link href={`/employee/customers/${c.customerId}`} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                          View
                        </Link>
                        <Link href="/employee/collections" className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                          Collect
                        </Link>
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
