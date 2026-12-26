"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { toSLDate } from "@/lib/dates";

const loanBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Loan Hub", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Applications", href: "/admin/loans/applications", icon: "📝" },
  { label: "Approvals", href: "/admin/loans/approvals", icon: "✅" },
  { label: "Active Loans", href: "/admin/loans", icon: "📊" },
];

export default function LoanReschedulingPage() {
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loanId, setLoanId] = useState("");
  const [extendDays, setExtendDays] = useState("15");
  const [reason, setReason] = useState("");
  const [unpaidCount, setUnpaidCount] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  const loadLoans = async () => {
    try {
      const res = await fetch(`${apiUrl}/loans?status=active,overdue`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLoans(data.loans || []);
    } catch {
      setError("Failed to load active loans.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoans();
  }, []);

  useEffect(() => {
    setUnpaidCount(null);
    if (!loanId) return;
    let isCurrent = true;
    fetch(`${apiUrl}/loans/${loanId}/schedule`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (!isCurrent) return;
        setUnpaidCount(
          (d.schedule || []).filter((s: any) => (s.unpaidAmount ?? 0) > 0).length
        );
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [apiUrl, loanId]);

  const loan = loans.find((l) => l._id === loanId);
  const days = Number(extendDays) || 0;
  const newCount = unpaidCount === null ? 0 : unpaidCount + days;
  const newInstallment =
    loan && newCount > 0
      ? Math.round((loan.remainingBalance / newCount) * 100) / 100
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!loan) {
      setError("Please select a loan.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/loans/reschedule`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ loanId: loan._id, extendDays: days, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reschedule loan.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while rescheduling.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Loan Rescheduling"
      subtitle="Extend loan period, adjust installments & log Admin approval"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={loanBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/modules/loan-management" },
        { label: "Loan Rescheduling" },
      ]}
    >
      {result ? (
        <div className="bg-white border border-emerald-200 rounded-3xl p-8 text-center shadow-xs max-w-xl mx-auto">
          <div className="text-4xl mb-3">📅</div>
          <h2 className="text-xl font-extrabold text-deep-green">
            Repayment Schedule Updated!
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            <strong>{result.loan.loanId}</strong> now has {result.installments} installments
            of Rs. {result.loan.dailyInstallment.toLocaleString()}, from{" "}
            {toSLDate(result.firstDueDate)} to {toSLDate(result.lastDueDate)}. This is
            recorded in the audit log.
          </p>
          {result.lateInterestDue > 0 && (
            <p className="text-sm text-amber-700 mt-2">
              Late interest of Rs. {result.lateInterestDue.toLocaleString()} is still due
              with the first new installment.
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setLoanId("");
              setReason("");
              loadLoans();
            }}
            className="mt-5 px-5 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
          >
            Reschedule Another Loan
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl space-y-4 text-xs"
        >
          <h2 className="text-base font-bold text-deep-green">
            Reschedule Loan Terms
          </h2>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-medium">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="reschedule-loan" className="block font-semibold text-slate-600 mb-1">
                Loan *
              </label>
              <select
                id="reschedule-loan"
                required
                value={loanId}
                onChange={(e) => setLoanId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value="">
                  {loading ? "Loading..." : loans.length ? "Select a loan" : "No active loans"}
                </option>
                {loans.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.loanId} · {l.customerId?.fullName || "Unknown"} · Balance Rs.{" "}
                    {l.remainingBalance.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="reschedule-days" className="block font-semibold text-slate-600 mb-1">
                Extend By (Days) *
              </label>
              <input
                id="reschedule-days"
                type="number"
                required
                min={1}
                max={365}
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <span className="block font-semibold text-slate-600 mb-1">New Daily Installment</span>
              <p className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold">
                {newInstallment > 0
                  ? `Rs. ${newInstallment.toLocaleString()} × ${newCount} days`
                  : "-"}
              </p>
              {loan && (
                <p className="text-slate-500 mt-1">
                  Now Rs. {loan.dailyInstallment.toLocaleString()} × {unpaidCount ?? "..."} days left
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="reschedule-reason" className="block font-semibold text-slate-600 mb-1">
                Reason for Rescheduling *
              </label>
              <textarea
                id="reschedule-reason"
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Customer requested temporary relief due to..."
                className="w-full p-3 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <p className="text-slate-500">
            The remaining balance is spread over the new period, starting tomorrow. No extra
            interest is added.
          </p>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : "Approve & Save Schedule"}
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
