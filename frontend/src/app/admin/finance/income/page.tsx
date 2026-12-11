"use client";

import React, { useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

interface Collection {
  _id: string;
  receiptNumber: string;
  customerId: {
    customerId: string;
    fullName: string;
    phone: string;
    nic: string;
  };
  loanId: {
    loanId: string;
    dailyInstallment: number;
    remainingBalance: number;
  };
  employeeId?: {
    name: string;
  };
  documentChargeAmount: number;
  lateInterestPaid: number;
  totalReceived: number;
  paymentMethod: string;
  status: string;
  collectedAt: string;
}

export default function IncomeManagementPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCollections();
  }, []);

  const fetchCollections = async () => {
    setLoading(true);
    try {
      const response = await api.get<{ collections: Collection[] }>("/collections");
      if (response.data) {
        setCollections(response.data.collections.filter((c) => c.status === "paid" || c.status === "partial"));
      }
    } catch (error) {
      console.error("Failed to fetch collections:", error);
    }
    setLoading(false);
  };

  const formatDate = (date: string) => {
    return new Date(date).toISOString().split("T")[0];
  };

  const getIncomeBreakdown = (collection: Collection) => {
    const incomeItems = [];
    if (collection.documentChargeAmount > 0) {
      incomeItems.push({ category: "Document Charges", amount: collection.documentChargeAmount });
    }
    if (collection.lateInterestPaid > 0) {
      incomeItems.push({ category: "Arrears Interest", amount: collection.lateInterestPaid });
    }
    if (incomeItems.length === 0) {
      incomeItems.push({ category: "Principal Recovery", amount: collection.totalReceived });
    }
    return incomeItems;
  };

  return (
    <DashboardShell
      title="Income Management"
      subtitle="Interest income, document charges & penalty income"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Income Management" },
      ]}
    >
      <div className="mb-5 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
        ℹ️ <strong>Accounting Rule:</strong> Loan Principal Recovery reduces <strong>Loan Receivable (Asset)</strong> and is not recorded as Income. Only Normal Interest, Arrears Interest, Document Charges, and Penalties are posted as Income.
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-500">Loading income records...</div>
      ) : collections.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
          No income records found.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Receipt No</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collections.flatMap((collection) =>
                  getIncomeBreakdown(collection).map((item, idx) => (
                    <tr key={`${collection._id}-${idx}`}>
                      <td className="py-3 px-4 font-bold text-deep-green">{collection.receiptNumber}</td>
                      <td className="py-3 px-4 font-semibold">{item.category}</td>
                      <td className="py-3 px-4">{collection.customerId.fullName}</td>
                      <td className="py-3 px-4">{collection.loanId.loanId}</td>
                      <td className="py-3 px-4 font-bold text-emerald-700">Rs. {item.amount.toLocaleString()}</td>
                      <td className="py-3 px-4">{formatDate(collection.collectedAt)}</td>
                      <td className="py-3 px-4 capitalize">{collection.paymentMethod.replace(/_/g, " ")}</td>
                      <td className="py-3 px-4">{collection.employeeId?.name || "System"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
