"use client";

import React, { useState, useEffect, Suspense } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";
import api from "@/lib/api";
import { useRouter } from "next/navigation";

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
}

interface BankAccount {
  _id: string;
  accountName: string;
  accountNumber: string;
  bankName?: string;
  branch?: string;
  currentBalance: number;
  status: string;
}

export default function BankAccountTransactionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [bankAccount, setBankAccount] = useState<BankAccount | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [accountId, setAccountId] = useState<string>("");

  useEffect(() => {
    params.then((p) => {
      setAccountId(p.id);
      fetchBankAccount(p.id);
      fetchTransactions(p.id);
    });
  }, [params]);

  const fetchBankAccount = async (id: string) => {
    const response = await api.get<{ bankAccounts: BankAccount[] }>(
      "/bank-accounts"
    );
    if (response.data) {
      const account = response.data.bankAccounts.find(
        (acc) => acc._id === id
      );
      setBankAccount(account || null);
    }
  };

  const fetchTransactions = async (id: string) => {
    setLoading(true);
    const response = await api.get<{ transactions: Transaction[] }>(
      `/bank-accounts/${id}/transactions`
    );
    if (response.data) {
      setTransactions(response.data.transactions);
    }
    setLoading(false);
  };

  const getTransactionTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      deposit: "Deposit",
      withdrawal: "Withdrawal",
      transfer_in: "Transfer In",
      transfer_out: "Transfer Out",
      loan_disbursement: "Loan Disbursement",
      collection: "Collection",
      expense: "Expense",
      salary_payment: "Salary Payment",
    };
    return labels[type] || type;
  };

  const isCredit = (type: string) => {
    return ["deposit", "transfer_in", "collection"].includes(type);
  };

  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <DashboardShell
        title="Bank Account Transactions"
        subtitle={`View all transactions for ${bankAccount?.accountName || "Bank Account"}`}
        roleLabel="Admin"
        homeHref="/admin"
        bottomNavItems={financeBottomNav}
        showBack
        isAdmin
        breadcrumbs={[
          { label: "Admin Dashboard", href: "/admin" },
          { label: "Finance Management", href: "/admin/modules/finance-management" },
          { label: "Bank Accounts", href: "/admin/finance/bank-accounts" },
          { label: "Transactions" },
        ]}
      >
      <div className="space-y-6">
        {/* Bank Account Info */}
        {bankAccount && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-deep-green">
                  {bankAccount.accountName}
                </h3>
                <p className="text-slate-500 text-sm">
                  {bankAccount.bankName && `${bankAccount.bankName} · `}
                  {bankAccount.branch && `${bankAccount.branch} · `}
                  {bankAccount.accountNumber}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-extrabold text-slate-900">
                  Rs. {bankAccount.currentBalance.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500">Current Balance</p>
              </div>
            </div>
          </div>
        )}

        {/* Transactions Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          {loading ? (
            <div className="text-center py-8 text-slate-500">
              Loading transactions...
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No transactions found for this bank account.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Debit</th>
                    <th className="py-3 px-4">Credit</th>
                    <th className="py-3 px-4">Balance After</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td className="py-3 px-4 font-bold text-deep-green">
                        {tx.transactionId}
                      </td>
                      <td className="py-3 px-4">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        {getTransactionTypeLabel(tx.type)}
                      </td>
                      <td className="py-3 px-4">{tx.description}</td>
                      <td className="py-3 px-4">{tx.reference || "-"}</td>
                      <td className="py-3 px-4 text-rose-600 font-semibold">
                        {isCredit(tx.type) ? "-" : `Rs. ${tx.amount.toLocaleString()}`}
                      </td>
                      <td className="py-3 px-4 text-emerald-700 font-semibold">
                        {isCredit(tx.type) ? `Rs. ${tx.amount.toLocaleString()}` : "-"}
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        Rs. {tx.balanceAfter.toLocaleString()}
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
          )}
        </div>

        {/* Back Button */}
        <div>
          <Button
            variant="secondary"
            size="md"
            onClick={() => router.push("/admin/finance/bank-accounts")}
          >
            Back to Bank Accounts
          </Button>
        </div>
      </div>
      </DashboardShell>
    </Suspense>
  );
}