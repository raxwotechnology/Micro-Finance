"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { round2 } from "@/lib/loanMath";

const loanBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Loan Hub", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Applications", href: "/admin/loans/applications", icon: "📝" },
  { label: "Approvals", href: "/admin/loans/approvals", icon: "✅" },
  { label: "Active Loans", href: "/admin/loans", icon: "📊" },
];

interface PendingApp {
  _id: string;
  id: string;
  customerMongoId: string;
  customerId: string;
  customerName: string;
  product: string;
  requestedAmount: number;
  durationDays: number;
  assignedEmployee: string;
  guarantor: string;
}

export default function LoanApprovalsPage() {
  const [apps, setApps] = useState<PendingApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [calcAmount, setCalcAmount] = useState(50000);
  const [calcDuration, setCalcDuration] = useState(60);
  const [calcRate, setCalcRate] = useState(10);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState("");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    async function loadPending() {
      try {
        const res = await fetch(`${apiUrl}/loans?status=pending`, {
          headers: getAuthHeaders(),
        });
        if (!res.ok) return;
        const data = await res.json();
        const mapped: PendingApp[] = (data.loans || []).map((l: any) => ({
          _id: l._id,
          id: l.loanId || l._id,
          customerMongoId: l.customerId?._id || "",
          customerId: l.customerId?.customerId || l.customerId?._id || "-",
          customerName: l.customerId?.fullName || "Unknown Customer",
          product: l.loanProductId?.name || l.notes?.split("|")[0]?.trim() || "Microfinance Loan",
          requestedAmount: l.principalAmount ?? 0,
          durationDays: l.durationDays ?? 60,
          assignedEmployee: l.assignedEmployeeId?.name || "Unassigned",
          guarantor: l.guarantorName ? `${l.guarantorName}${l.guarantorNic ? ` (${l.guarantorNic})` : ""}` : "None",
        }));
        setApps(mapped);
      } catch {
        setStatusMsg("Failed to load pending loan applications.");
      } finally {
        setLoading(false);
      }
    }
    loadPending();
  }, [apiUrl]);

  // Same formula as the server: monthly rate x days / 30
  const interest = round2((calcAmount * calcRate * calcDuration) / (100 * 30));
  const totalRepayment = round2(calcAmount + interest);
  const dailyInstallment = (totalRepayment / calcDuration).toFixed(2);

  const handleApprove = async (app: PendingApp) => {
    setSubmittingId(app._id);
    try {
      const res = await fetch(`${apiUrl}/loans`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          loanId: app._id,
          status: "approved",
          approvedAmount: app.requestedAmount,
          approvalNotes: "Approved by Admin",
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatusMsg(err.error || `Failed to approve ${app.id}.`);
        return;
      }
      setApps((prev) => prev.filter((a) => a._id !== app._id));
      setStatusMsg(`Application ${app.id} approved and queued for Disbursement.`);
    } catch {
      setStatusMsg(`Network error approving ${app.id}.`);
    } finally {
      setSubmittingId(null);
    }
  };

  const handleReject = async (app: PendingApp) => {
    const reason = rejectReasons[app._id] || "";
    setSubmittingId(app._id);
    try {
      const res = await fetch(`${apiUrl}/loans`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          loanId: app._id,
          status: "rejected",
          approvalNotes: reason || "Rejected by Admin",
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatusMsg(err.error || `Failed to reject ${app.id}.`);
        return;
      }
      setApps((prev) => prev.filter((a) => a._id !== app._id));
      setStatusMsg(`Application ${app.id} rejected${reason ? `: ${reason}` : "."}`);
    } catch {
      setStatusMsg(`Network error rejecting ${app.id}.`);
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <DashboardShell
      title="Loan Approvals"
      subtitle="Review pending applications, calculate terms & authorize"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={loanBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/modules/loan-management" },
        { label: "Loan Approvals" },
      ]}
    >
      {statusMsg && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-deep-green flex items-center justify-between">
          <span>✅ {statusMsg}</span>
          <Link href="/admin/loans/disbursement" className="underline">
            Go to Disbursement →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Approvals List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Pending Approvals ({apps.length})
          </h2>
          {apps.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              All pending applications have been processed.
            </div>
          ) : (
            apps.map((app) => (
              <div
                key={app.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-primary-green">{app.id}</span>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {app.customerName} ({app.customerId})
                    </h3>
                    <p className="text-xs text-slate-500">
                      {app.product} · Assigned: {app.assignedEmployee}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Requested Amount</p>
                    <p className="text-lg font-extrabold text-deep-green">
                      Rs. {app.requestedAmount.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-500">Duration:</span>{" "}
                    <strong className="text-slate-800">{app.durationDays} Days</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Guarantor:</span>{" "}
                    <strong className="text-slate-800">{app.guarantor}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  {app.customerMongoId ? (
                    <Link
                      href={`/admin/customers/${app.customerMongoId}`}
                      className="text-xs font-semibold text-primary-green hover:underline"
                    >
                      View Customer Profile →
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-400">No customer profile</span>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={rejectReasons[app._id] || ""}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [app._id]: e.target.value }))
                      }
                      placeholder="Rejection reason (if rejecting)"
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      disabled={submittingId === app._id}
                      onClick={() => handleReject(app)}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={submittingId === app._id}
                      onClick={() => handleApprove(app)}
                      className="px-4 py-1.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold disabled:opacity-50"
                    >
                      {submittingId === app._id ? "Processing..." : "Approve Loan"}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Loan Calculator */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs h-fit">
          <h3 className="text-base font-bold text-deep-green mb-1">
            Loan Calculation Preview
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Preview repayment before approving
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Loan Amount (Rs.)
              </label>
              <input
                type="number"
                value={calcAmount}
                onChange={(e) => setCalcAmount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Loan Duration
              </label>
              <select
                value={calcDuration}
                onChange={(e) => setCalcDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value={30}>30 Days</option>
                <option value={60}>60 Days</option>
                <option value={90}>90 Days</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Flat Interest Rate (% per month)
              </label>
              <input
                type="number"
                value={calcRate}
                onChange={(e) => setCalcRate(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Principal</span>
              <span className="font-bold text-slate-900">Rs. {calcAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Interest</span>
              <span className="font-bold text-slate-900">Rs. {interest.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-emerald-200 pt-2">
              <span className="font-semibold text-deep-green">Total Repayment</span>
              <span className="font-extrabold text-deep-green">Rs. {totalRepayment.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Illustrative Daily Installment</span>
              <span className="font-bold text-primary-green">Rs. {dailyInstallment}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-3">
            Calculator demo assumes flat interest for the entire term, with equal daily installments and no additional charges.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
