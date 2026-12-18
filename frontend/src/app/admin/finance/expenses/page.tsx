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

const CATEGORIES = [
  { value: "fuel", label: "Fuel & Transport" },
  { value: "transport", label: "Transport" },
  { value: "food", label: "Food" },
  { value: "mobile_internet", label: "Mobile & Internet" },
  { value: "office", label: "Office Expenses" },
  { value: "loan_disbursement", label: "Loan Disbursement" },
  { value: "salary", label: "Salary" },
  { value: "commission", label: "Commission" },
  { value: "other", label: "Other" },
];

interface Expense {
  _id: string;
  category: string;
  amount: number;
  description: string;
  date: string;
  status: string;
  paymentMethod?: "cash" | "bank";
  reference?: string;
  createdAt: string;
}

interface BankAccount {
  _id: string;
  accountName: string;
  bankName: string;
  currentBalance: number;
  status: string;
}

export default function ExpenseManagementPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    category: "office",
    amount: "",
    description: "",
    date: "",
    paymentMethod: "cash" as "cash" | "bank",
    bankAccountId: "",
  });

  useEffect(() => {
    setFormData((prev) => ({ ...prev, date: new Date().toISOString().split("T")[0] }));
    fetchExpenses();
    fetchBankAccounts();
  }, []);

  const fetchBankAccounts = async () => {
    const res = await api.get<{ bankAccounts: BankAccount[] }>("/bank-accounts");
    const list = res.data?.bankAccounts || [];
    const active = list.filter((a) => a.status === "active");
    setBankAccounts(active);
    if (active.length > 0) {
      setFormData((prev) => ({ ...prev, bankAccountId: active[0]._id }));
    }
  };

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const response = await api.get<{ expenses: Expense[] }>("/expenses");
      if (response.data) {
        setExpenses(response.data.expenses);
      }
    } catch (error) {
      console.error("Failed to fetch expenses:", error);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    try {
      const response = await api.post<{ expense: Expense }>("/expenses", {
        category: formData.category,
        amount: Number(formData.amount),
        description: formData.description,
        date: formData.date,
        status: "approved",
        paymentMethod: formData.paymentMethod,
        bankAccountId:
          formData.paymentMethod === "bank" ? formData.bankAccountId : undefined,
      });

      if (response.data?.expense) {
        setExpenses([response.data.expense, ...expenses]);
        setFormData((prev) => ({
          ...prev,
          category: "office",
          amount: "",
          description: "",
          date: new Date().toISOString().split("T")[0],
        }));
        if (formData.paymentMethod === "bank") {
          fetchBankAccounts();
        }
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else if (response.error) {
        setErrorMsg(response.error);
      }
    } catch (error) {
      console.error("Failed to create expense:", error);
      setErrorMsg("Failed to create expense");
    }

    setSubmitting(false);
  };

  const handleApprovePending = async (expenseId: string) => {
    setErrorMsg("");
    const res = await api.patch<{ expense: Expense }>("/expenses", {
      expenseId,
      status: "approved",
    });
    if (res.data?.expense) {
      setExpenses((prev) =>
        prev.map((ex) => (ex._id === expenseId ? res.data!.expense : ex))
      );
      fetchBankAccounts();
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const formatDate = (date: string) => {
    if (!date) return "-";
    const d = new Date(date);
    return isNaN(d.getTime()) ? "-" : d.toISOString().split("T")[0];
  };

  const getCategoryLabel = (category: string) => {
    const cat = CATEGORIES.find((c) => c.value === category);
    return cat ? cat.label : category;
  };

  return (
    <DashboardShell
      title="Expense Management"
      subtitle="Record business expenses & update Cashbook / Bankbook"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={financeBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Finance Management", href: "/admin/modules/finance-management" },
        { label: "Expense Management" },
      ]}
    >
      <div className="space-y-6">
        {/* Add Expense Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-3xl space-y-4 text-xs"
        >
          <h2 className="text-base font-bold text-deep-green">Add New Expense</h2>
          {saved && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-deep-green font-semibold">
              ✅ Expense approved and deducted from {formData.paymentMethod === "bank" ? "Bank Account" : "Cashbook"}.
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
              ⚠️ {errorMsg}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Expense Date *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Expense Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Amount (Rs.) *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="5000"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Deduct From *</label>
              <select
                value={formData.paymentMethod}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    paymentMethod: e.target.value === "bank" ? "bank" : "cash",
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="cash">Cash in Hand (Cashbook)</option>
                <option value="bank">Bank Account</option>
              </select>
            </div>
            {formData.paymentMethod === "bank" && (
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Select Bank Account *</label>
                <select
                  value={formData.bankAccountId}
                  onChange={(e) =>
                    setFormData({ ...formData, bankAccountId: e.target.value })
                  }
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {bankAccounts.length === 0 ? (
                    <option value="">No active bank accounts</option>
                  ) : (
                    bankAccounts.map((acc) => (
                      <option key={acc._id} value={acc._id}>
                        {acc.accountName} ({acc.bankName}) — Rs.{" "}
                        {acc.currentBalance.toLocaleString()}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Description</label>
              <input
                type="text"
                required
                placeholder="Monthly office electricity bill"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Approve & Post Expense"}
            </button>
          </div>
        </form>

        {/* Expenses List */}
        {loading ? (
          <div className="text-center py-8 text-slate-500">Loading expenses...</div>
        ) : expenses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            No expenses found.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((expense) => (
                    <tr key={expense._id}>
                      <td className="py-3 px-4">{formatDate(expense.date)}</td>
                      <td className="py-3 px-4 font-semibold">{getCategoryLabel(expense.category)}</td>
                      <td className="py-3 px-4">{expense.description}</td>
                      <td className="py-3 px-4 font-bold text-rose-600">Rs. {expense.amount.toLocaleString()}</td>
                      <td className="py-3 px-4 capitalize">{expense.paymentMethod || "cash"}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold ${
                              expense.status === "approved"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : expense.status === "pending"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {expense.status.charAt(0).toUpperCase() + expense.status.slice(1)}
                          </span>
                          {expense.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => handleApprovePending(expense._id)}
                              className="px-2 py-0.5 rounded-lg bg-primary-green hover:bg-deep-green text-white text-[11px] font-semibold"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
