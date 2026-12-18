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
    principalAmount?: number;
    approvedAmount?: number;
    dailyInterestRate?: number;
  };
  employeeId?: {
    name: string;
  };
  amountPaid?: number;
  principalPaid?: number;
  interestAmount?: number;
  documentChargeAmount: number;
  lateInterestPaid: number;
  arrearsInterestAmount?: number;
  penaltyAmount?: number;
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

  const getNormalInterest = (collection: Collection): number => {
    if (collection.interestAmount && collection.interestAmount > 0) {
      return Math.round(collection.interestAmount * 100) / 100;
    }

    const latePaid = Number(collection.lateInterestPaid || 0);
    const amountPaid = Number(collection.amountPaid ?? collection.totalReceived ?? 0);
    const installmentPaid =
      collection.principalPaid !== undefined && collection.principalPaid > 0
        ? Number(collection.principalPaid)
        : Math.max(0, amountPaid - latePaid);

    const loan = collection.loanId;
    const principal = Number(loan?.principalAmount || loan?.approvedAmount || 0);
    const dailyRate = Number(loan?.dailyInterestRate || 0);
    const dailyInstallment = Number(loan?.dailyInstallment || 0);

    if (installmentPaid <= 0 || dailyInstallment <= 0 || dailyRate <= 0 || principal <= 0) {
      return 0;
    }

    const interestPerDay = Math.round(principal * (dailyRate / 100) * 100) / 100;
    if (interestPerDay <= 0) return 0;

    const capitalPerDay = Math.max(
      0,
      Math.round((dailyInstallment - interestPerDay) * 100) / 100
    );
    const capitalRatio = capitalPerDay / dailyInstallment;
    const paidCapital = Math.round(installmentPaid * capitalRatio * 100) / 100;
    return Math.max(0, Math.round((installmentPaid - paidCapital) * 100) / 100);
  };

  const getIncomeBreakdown = (collection: Collection) => {
    const incomeItems: Array<{ category: string; amount: number }> = [];
    const normalInterest = getNormalInterest(collection);
    if (normalInterest > 0) {
      incomeItems.push({ category: "Normal Interest", amount: normalInterest });
    }
    const arrearsInterest = Number(
      collection.lateInterestPaid || collection.arrearsInterestAmount || 0
    );
    if (arrearsInterest > 0) {
      incomeItems.push({ category: "Arrears Interest", amount: arrearsInterest });
    }
    if (collection.documentChargeAmount > 0) {
      incomeItems.push({ category: "Document Charges", amount: collection.documentChargeAmount });
    }
    if (collection.penaltyAmount && collection.penaltyAmount > 0) {
      incomeItems.push({ category: "Penalties", amount: collection.penaltyAmount });
    }
    return incomeItems;
  };

  const incomeRows = collections.flatMap((collection) =>
    getIncomeBreakdown(collection).map((item, idx) => ({
      key: `${collection._id}-${idx}`,
      receiptNumber: collection.receiptNumber,
      category: item.category,
      customerName: collection.customerId?.fullName || "-",
      loanCode: collection.loanId?.loanId || "-",
      amount: item.amount,
      date: formatDate(collection.collectedAt),
      method: collection.paymentMethod.replace(/_/g, " "),
      recordedBy: collection.employeeId?.name || "System",
    }))
  );

  const totalIncome = incomeRows.reduce((sum, r) => sum + r.amount, 0);
  const totalNormalInterest = incomeRows
    .filter((r) => r.category === "Normal Interest")
    .reduce((sum, r) => sum + r.amount, 0);
  const totalDocCharges = incomeRows
    .filter((r) => r.category === "Document Charges")
    .reduce((sum, r) => sum + r.amount, 0);
  const totalArrearsAndPenalties = incomeRows
    .filter((r) => r.category === "Arrears Interest" || r.category === "Penalties")
    .reduce((sum, r) => sum + r.amount, 0);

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

      {!loading && incomeRows.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Total Income</p>
            <p className="text-lg font-bold text-emerald-700">
              Rs. {totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Normal Interest (Collections)</p>
            <p className="text-lg font-bold text-slate-900">
              Rs. {totalNormalInterest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Document Charges</p>
            <p className="text-lg font-bold text-slate-900">
              Rs. {totalDocCharges.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Arrears Interest & Penalties</p>
            <p className="text-lg font-bold text-slate-900">
              Rs. {totalArrearsAndPenalties.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-slate-500">Loading income records...</div>
      ) : incomeRows.length === 0 ? (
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
                {incomeRows.map((row) => (
                  <tr key={row.key}>
                    <td className="py-3 px-4 font-bold text-deep-green">{row.receiptNumber}</td>
                    <td className="py-3 px-4 font-semibold">{row.category}</td>
                    <td className="py-3 px-4">{row.customerName}</td>
                    <td className="py-3 px-4">{row.loanCode}</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">
                      Rs. {row.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">{row.date}</td>
                    <td className="py-3 px-4 capitalize">{row.method}</td>
                    <td className="py-3 px-4">{row.recordedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
