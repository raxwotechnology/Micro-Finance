"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/finance", icon: "📊" },
  { label: "Settings", href: "/admin/settings", icon: "⚙️" },
];

export default function AdminArrearsPage() {
  const [overdueLoans, setOverdueLoans] = useState<any[]>([]);
  const [reminderMsg, setReminderMsg] = useState("");
  const [adjustingLoan, setAdjustingLoan] = useState<any>(null);
  const [waiveAmount, setWaiveAmount] = useState("0");
  const [reason, setReason] = useState("");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  function loadOverdue() {
    return fetch(`${apiUrl}/loans?status=overdue`)
      .then((r) => r.json())
      .then((d) => setOverdueLoans(d.loans || []))
      .catch(() => setReminderMsg("Failed to load overdue loans."));
  }

  useEffect(() => {
    loadOverdue();
  }, []);

  function sendReminder(loan: any) {
    const digits = String(loan.customerId?.phone || "").replace(/\D/g, "");
    if (!digits) {
      setReminderMsg("This customer has no phone number.");
      return;
    }
    const phone = digits.startsWith("94") ? digits : `94${digits.replace(/^0/, "")}`;
    const text = `Dear ${loan.customerId?.fullName || "Customer"}, your loan ${loan.loanId} has arrears of Rs. ${(loan.totalArrears ?? 0).toLocaleString()} (${loan.overdueCount ?? 0} installment(s)). Please pay as soon as possible. Thank you. - LAEL Investment`;
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function exportArrearsCSV() {
    const headers = ["Loan ID", "Customer", "Phone", "Late Installments", "Overdue Amount", "Late Interest", "Total Arrears", "Remaining Balance", "Daily Installment"];
    const rows = overdueLoans.map((l) => [
      l.loanId,
      `"${l.customerId?.fullName || "-"}"`,
      l.customerId?.phone || "-",
      l.overdueCount ?? 0,
      l.overdueAmount ?? 0,
      l.lateInterestDue ?? 0,
      l.totalArrears ?? 0,
      l.remainingBalance,
      l.dailyInstallment,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "arrears-report.csv";
    a.click();
  }

  return (
    <DashboardShell
      title="Overdue Loan Management"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-xs text-slate-500">
          <Link href="/admin" className="hover:text-primary-green">
            Dashboard
          </Link>{" "}
          / <span className="text-slate-800 font-medium">Arrears Management</span>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportArrearsCSV}
            className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
          >
            ⬇ Arrears Report
          </button>
          <Link
            href="/admin/interest-settings"
            className="px-3.5 py-1.5 rounded-xl bg-light-green text-deep-green text-xs font-semibold"
          >
            ⚙️ Arrears Rules
          </Link>
        </div>
      </div>

      {reminderMsg && (
        <div className="mb-4 p-3 rounded-xl bg-light-green text-deep-green text-xs font-semibold">
          {reminderMsg}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse text-xs min-w-[800px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3.5">Loan ID</th>
              <th className="p-3.5">Customer Name</th>
              <th className="p-3.5">Contact</th>
              <th className="p-3.5">Daily Installment</th>
              <th className="p-3.5">Arrears Rate</th>
              <th className="p-3.5">Total Overdue</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {overdueLoans.map((l) => (
              <tr key={l._id} className="hover:bg-red-50/30">
                <td className="p-3.5 font-mono font-semibold text-deep-green">
                  {l.loanId}
                </td>
                <td className="p-3.5 font-semibold text-slate-900">
                  {l.customerId?.fullName || "-"}
                </td>
                <td className="p-3.5">{l.customerId?.phone || "-"}</td>
                <td className="p-3.5">Rs. {l.dailyInstallment}</td>
                <td className="p-3.5">{l.lateInterestRate ?? l.arrearsInterestRate}%</td>
                <td className="p-3.5 font-bold text-red-600">
                  Rs. {(l.totalArrears ?? 0).toLocaleString()}
                  <p className="text-[11px] font-normal text-slate-500">
                    {l.overdueCount ?? 0} late · interest Rs. {(l.lateInterestDue ?? 0).toLocaleString()}
                  </p>
                </td>
                <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                  {l.customerId?._id && (
                    <Link
                      href={`/admin/customers/${l.customerId._id}`}
                      className="px-2.5 py-1 rounded-lg bg-light-green text-deep-green font-semibold"
                    >
                      History
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustingLoan(l);
                      setWaiveAmount("0");
                      setReason("");
                    }}
                    className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 font-semibold"
                  >
                    Waive / Adjust
                  </button>
                  <button
                    type="button"
                    onClick={() => sendReminder(l)}
                    className="px-2.5 py-1 rounded-lg bg-primary-green text-white font-semibold"
                  >
                    Send Reminder
                  </button>
                </td>
              </tr>
            ))}
            {overdueLoans.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-sm text-slate-500">
                  No overdue loans at the moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Waive / Adjust Modal */}
      {adjustingLoan && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Waive / Adjust Arrears · {adjustingLoan.loanId}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustingLoan(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Total arrears: <strong>Rs. {(adjustingLoan.totalArrears ?? 0).toLocaleString()}</strong>
              . Late interest is waived first, then late installments.
            </p>
            <input
              type="number"
              min="0"
              placeholder="Waive / Adjustment Amount (Rs.)"
              value={waiveAmount}
              onChange={(e) => setWaiveAmount(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              required
              placeholder="Mandatory Reason for Audit Log *"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              disabled={!reason.trim()}
              onClick={async () => {
                const waive = Number(waiveAmount || 0);
                if (waive <= 0 || waive > (adjustingLoan.totalArrears ?? 0)) {
                  setReminderMsg(
                    `Waive amount must be between 1 and the arrears of Rs. ${(adjustingLoan.totalArrears ?? 0).toLocaleString()}.`
                  );
                  return;
                }
                try {
                  const res = await fetch(`${apiUrl}/loans`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      loanId: adjustingLoan._id,
                      waiveAmount: waive,
                      approvalNotes: reason,
                    }),
                  });
                  if (!res.ok) {
                    const error = await res.json().catch(() => ({}));
                    setReminderMsg(error.error || "Failed to adjust arrears.");
                    return;
                  }
                  await loadOverdue();
                  setAdjustingLoan(null);
                  setReminderMsg(`✓ Arrears adjusted for ${adjustingLoan.loanId} (Audit logged)`);
                } catch {
                  setReminderMsg("Network error while adjusting arrears.");
                }
              }}
              className="w-full py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold disabled:opacity-50"
            >
              Confirm Adjustment
            </button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
