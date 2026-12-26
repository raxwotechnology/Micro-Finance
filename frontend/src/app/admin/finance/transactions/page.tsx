"use client";

import React, { useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";
import { toSLDate } from "@/lib/dates";

const financeBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Banks", href: "/admin/finance/bank-accounts", icon: "🏛️" },
  { label: "Transactions", href: "/admin/finance/transactions", icon: "📜" },
];

interface Transaction {
  _id: string;
  transactionId: string;
  type: string;
  amount: number;
  description: string;
  reference?: string;
  balanceAfter: number;
  status: string;
  createdAt: string;
  bankAccountId?: {
    accountName: string;
    accountNumber: string;
    bankName?: string;
  };
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const response = await api.get<{ transactions: Transaction[] }>("/transactions");
      if (response.data) {
        setTransactions(response.data.transactions);
      }
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
    }
    setLoading(false);
  };

  const formatAmount = (amount: number, type: string) => {
    const isCredit = ["deposit", "transfer_in", "collection"].includes(type);
    return isCredit ? `Rs. ${amount.toLocaleString()}` : "–";
  };

  const formatDebit = (amount: number, type: string) => {
    const isDebit = ["withdrawal", "transfer_out", "loan_disbursement", "expense", "salary_payment"].includes(type);
    return isDebit ? `Rs. ${amount.toLocaleString()}` : "–";
  };

  const formatDate = (date: string) => {
    return toSLDate(date);
  };

  return (
    <DashboardShell
      title="Financial Transactions"
      subtitle="Central ledger of all posted financial transactions"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Transactions" },
      ]}
    >
      {loading ? (
        <div className="text-center py-8 text-slate-500">Loading transactions...</div>
      ) : transactions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
          No transactions found.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Debit</th>
                  <th className="py-3 px-4">Credit</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-3 px-4 font-bold text-deep-green">{tx.transactionId}</td>
                    <td className="py-3 px-4">{formatDate(tx.createdAt)}</td>
                    <td className="py-3 px-4 font-semibold capitalize">{tx.type.replace(/_/g, " ")}</td>
                    <td className="py-3 px-4">{tx.reference || "–"}</td>
                    <td className="py-3 px-4 text-rose-600 font-semibold">{formatDebit(tx.amount, tx.type)}</td>
                    <td className="py-3 px-4 text-emerald-700 font-semibold">{formatAmount(tx.amount, tx.type)}</td>
                    <td className="py-3 px-4">
                      {tx.bankAccountId
                        ? `${tx.bankAccountId.bankName || ""} ${tx.bankAccountId.accountName}`
                        : "–"}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          tx.status === "posted"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : tx.status === "pending"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                      </span>
                    </td>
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
