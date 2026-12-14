"use client";

import React, { useState, useEffect } from "react";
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

interface BankAccount {
  _id: string;
  accountName: string;
  accountNumber: string;
  bankName?: string;
  branch?: string;
  openingBalance: number;
  currentBalance: number;
  status: string;
  createdAt: string;
}

export default function BankAccountsPage() {
  const router = useRouter();
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    accountName: "",
    accountNumber: "",
    bankName: "",
    branch: "",
    openingBalance: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchBankAccounts();
  }, []);

  const fetchBankAccounts = async () => {
    setLoading(true);
    const response = await api.get<{ bankAccounts: BankAccount[] }>("/bank-accounts");
    if (response.data) {
      setBankAccounts(response.data.bankAccounts);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const openingBalance = Number(formData.openingBalance);
    if (isNaN(openingBalance) || openingBalance < 0) return;
    setSubmitting(true);

    const response = await api.post<{ bankAccount: BankAccount }>("/bank-accounts", {
      ...formData,
      accountName: formData.accountName.trim(),
      accountNumber: formData.accountNumber.trim(),
      openingBalance,
    });

    if (response.data) {
      setBankAccounts([...bankAccounts, response.data.bankAccount]);
      setFormData({
        accountName: "",
        accountNumber: "",
        bankName: "",
        branch: "",
        openingBalance: "",
      });
      setShowAddForm(false);
    }

    setSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this bank account?")) return;

    const response = await api.delete(`/bank-accounts?id=${id}`);
    if (response.data) {
      setBankAccounts(bankAccounts.filter((acc) => acc._id !== id));
    }
  };

  return (
    <DashboardShell
      title="Bank Accounts"
      subtitle="Manage business bank accounts, deposits & transfers"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Bank Accounts" },
      ]}
    >
      <div className="space-y-6">
        {/* Add Bank Account Button */}
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="md"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? "Cancel" : "+ Add Bank Account"}
          </Button>
        </div>

        {/* Add Bank Account Form */}
        {showAddForm && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Add New Bank Account</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Account Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.accountName}
                    onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    placeholder="e.g., Business Savings Account"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    placeholder="e.g., 1234567890"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    placeholder="e.g., Commercial Bank"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Branch
                  </label>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    placeholder="e.g., Main Branch"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Opening Balance *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.openingBalance}
                    onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    placeholder="e.g., 50000"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" variant="primary" size="md" isLoading={submitting}>
                  Add Account
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Bank Accounts List */}
        {loading ? (
          <div className="text-center py-8 text-slate-500">Loading bank accounts...</div>
        ) : bankAccounts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            No bank accounts found. Add your first bank account to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bankAccounts.map((account) => (
              <div
                key={account._id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-deep-green">{account.accountName}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold ${
                      account.status === "active"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : account.status === "inactive"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {account.status.charAt(0).toUpperCase() + account.status.slice(1)}
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-slate-900">
                  Rs. {account.currentBalance.toLocaleString()}
                </p>
                <p className="text-slate-500">
                  {account.bankName && `${account.bankName} · `}
                  {account.branch && `${account.branch} · `}
                  {account.accountNumber}
                </p>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-500">Opening Balance</span>
                    <p className="font-bold text-slate-700">
                      Rs. {account.openingBalance.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Status</span>
                    <p className="font-bold text-slate-700">
                      {account.status.charAt(0).toUpperCase() + account.status.slice(1)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => router.push(`/admin/finance/bank-accounts/${account._id}/transactions`)}
                  >
                    View Transactions
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(account._id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
