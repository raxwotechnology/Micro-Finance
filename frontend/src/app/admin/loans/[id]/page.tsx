"use client";

import React, { useState, Suspense, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { round2 } from "@/lib/loanMath";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/modules/finance-management", icon: "bank" },
  { label: "Settings", href: "/admin/modules/system-management", icon: "settings" },
];

function LoanDetailsPageContent() {
  const params = useParams<{ id: string }>();
  const loanId = params.id || "";
  const [loan, setLoan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lateInterestData, setLateInterestData] = useState<any>(null);
  const [showLateInterest, setShowLateInterest] = useState(false);
  const [payments, setPayments] = useState<any[]>([]);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    async function fetchLoan() {
      try {
        const response = await fetch(`${apiUrl}/loans/${loanId}`, { headers: getAuthHeaders() });
        const data = await response.json();
        if (response.ok) {
          setLoan(data.loan);
        } else {
          setError(data.error || "Failed to fetch loan details");
        }
      } catch (err) {
        setError("Failed to connect to the server");
      } finally {
        setLoading(false);
      }
    }

    async function fetchPayments() {
      try {
        const response = await fetch(`${apiUrl}/loans/${loanId}/payments`, { headers: getAuthHeaders() });
        const data = await response.json();
        if (response.ok) {
          setPayments(data.payments || []);
        }
      } catch (err) {
        console.error("Failed to fetch payments:", err);
      }
    }

    if (loanId) {
      fetchLoan();
      fetchPayments();
    }
  }, [loanId, apiUrl]);

  useEffect(() => {
    if (!loanId || !showLateInterest) return;
    fetch(`${apiUrl}/loans/calculate-late-interest?loanId=${loanId}`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        setLateInterestData(d);
      });
  }, [loanId, showLateInterest, apiUrl]);

  const handleCalculateLateInterest = async () => {
    if (!loanId) return;
    try {
      const response = await fetch(`${apiUrl}/loans/calculate-late-interest`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ loanId }),
      });
      const data = await response.json();
      setLateInterestData(data);
    } catch (err) {
      console.error("Failed to calculate late interest:", err);
    }
  };

  return (
    <DashboardShell
      title={`Loan Details · ${loanId}`}
      subtitle="View complete loan information"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/loans" },
        { label: "Loan Details" },
      ]}
    >
      {loading ? (
        <div className="py-8 text-center text-slate-500">Loading loan details...</div>
      ) : error ? (
        <div className="py-8 text-center text-rose-600">{error}</div>
      ) : loan ? (
        <div className="space-y-6">
          {/* Loan Summary Card */}
          <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 text-white rounded-2xl p-6 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">Loan Summary</p>
                <h4 className="text-2xl font-extrabold mt-1">{loan.loanId}</h4>
                <p className="text-sm text-emerald-100 mt-1">{loan.loanProductId?.name || "Loan"}</p>
                <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                  loan.status === "active" ? "bg-emerald-400/20 text-emerald-100" :
                  loan.status === "completed" || loan.status === "settled" ? "bg-sky-400/20 text-sky-100" :
                  loan.status === "pending" || loan.status === "approved" ? "bg-amber-400/20 text-amber-100" :
                  loan.status === "overdue" ? "bg-rose-400/20 text-rose-100" :
                  "bg-slate-400/20 text-slate-100"
                }`}>
                  {loan.status}
                </span>
              </div>
              <div className="text-right">
                <p className="text-emerald-200 text-xs">Outstanding Balance</p>
                <p className="text-3xl font-extrabold mt-0.5">Rs. {loan.remainingBalance.toLocaleString()}</p>
                <p className="text-emerald-200 text-xs mt-1">
                  {loan.totalPayable > 0 ? `${Math.round(((loan.totalPayable - loan.remainingBalance) / loan.totalPayable) * 100)}% of loan repaid` : "0% repaid"}
                </p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <div className="flex justify-between mb-2">
              <span className="font-semibold text-slate-700">Repayment Progress</span>
              <span className="font-bold text-emerald-700">
                {loan.totalPayable > 0 ? `${Math.round(((loan.totalPayable - loan.remainingBalance) / loan.totalPayable) * 100)}%` : "0%"}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
                style={{ width: `${loan.totalPayable > 0 ? ((loan.totalPayable - loan.remainingBalance) / loan.totalPayable) * 100 : 0}%` }}
              />
            </div>
            <div className="flex justify-between mt-2 text-slate-500">
              <span>Rs. {round2(loan.totalPayable - loan.remainingBalance).toLocaleString()} paid</span>
              <span>Rs. {loan.remainingBalance.toLocaleString()} remaining</span>
            </div>
          </div>

          {/* Late Interest Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">⚠️</span>
                Late Interest Summary
              </h5>
              <button
                type="button"
                onClick={() => setShowLateInterest(!showLateInterest)}
                className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold"
              >
                {showLateInterest ? "Hide" : "Show"} Details
              </button>
            </div>
            {showLateInterest && (
              <div className="space-y-4">
                {lateInterestData ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                        <p className="text-[11px] text-rose-600">Total Late Interest</p>
                        <p className="text-lg font-extrabold text-rose-700">Rs. {(lateInterestData.totalLateInterestAmount || 0).toLocaleString()}</p>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                        <p className="text-[11px] text-amber-600">Grace Period</p>
                        <p className="text-lg font-extrabold text-amber-700">{lateInterestData.settings?.gracePeriodDays || 0} Days</p>
                      </div>
                      <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
                        <p className="text-[11px] text-sky-600">Late Interest Rate</p>
                        <p className="text-lg font-extrabold text-sky-700">{lateInterestData.settings?.lateInterestRate || 0}%</p>
                      </div>
                      <div className="bg-violet-50 border border-violet-200 rounded-xl p-3">
                        <p className="text-[11px] text-violet-600">Calculation Type</p>
                        <p className="text-lg font-extrabold text-violet-700 capitalize">{lateInterestData.settings?.lateInterestCalculationType || "monthly"}</p>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleCalculateLateInterest}
                        className="px-4 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
                      >
                        Recalculate Late Interest
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Click "Recalculate Late Interest" to see the summary.</p>
                    <button
                      type="button"
                      onClick={handleCalculateLateInterest}
                      className="px-4 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
                    >
                      Calculate Late Interest
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Customer Information */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">👤</span>
              Customer Information
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-slate-500">Customer Name</p>
                <p className="font-bold text-slate-900 mt-1">{loan.customerId?.fullName || "-"}</p>
              </div>
              <div>
                <p className="text-slate-500">Customer ID</p>
                <p className="font-bold text-slate-900 mt-1">{loan.customerId?.customerId || "-"}</p>
              </div>
            </div>
          </div>

          {/* Assigned Employee Information */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center">👨‍💼</span>
              Assigned Employee
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-slate-500">Employee Name</p>
                <p className="font-bold text-slate-900 mt-1">{loan.assignedEmployeeId?.name || "Not Assigned"}</p>
              </div>
              <div>
                <p className="text-slate-500">Employee Email</p>
                <p className="font-bold text-slate-900 mt-1">{loan.assignedEmployeeId?.email || "-"}</p>
              </div>
            </div>
          </div>

          {/* Financial Details Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">💰</span>
              Financial Details
            </h5>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-slate-500">Original Amount</p>
                <p className="font-bold text-slate-900 mt-1">Rs. {loan.principalAmount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-500">Outstanding Principal</p>
                <p className="font-bold text-rose-600 mt-1">Rs. {loan.remainingBalance.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Amount Paid</p>
                <p className="font-bold text-emerald-700 mt-1">Rs. {round2(loan.totalPayable - loan.remainingBalance).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Payable</p>
                <p className="font-bold text-slate-900 mt-1">Rs. {loan.totalPayable.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Key Terms Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">📋</span>
              Key Loan Terms
            </h5>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <p className="text-slate-500">Daily Interest Rate</p>
                <p className="font-bold text-slate-900 mt-1">{Number((loan.dailyInterestRate || 0).toFixed(4))}%</p>
              </div>
              <div>
                <p className="text-slate-500">Loan Tenure</p>
                <p className="font-bold text-slate-900 mt-1">{loan.durationDays} days</p>
              </div>
              <div>
                <p className="text-slate-500">Repayment Frequency</p>
                <p className="font-bold text-slate-900 mt-1">Daily</p>
              </div>
              <div>
                <p className="text-slate-500">Daily Installment</p>
                <p className="font-bold text-slate-900 mt-1">Rs. {loan.dailyInstallment.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-500">Start Date</p>
                <p className="font-bold text-slate-900 mt-1">{loan.createdAt ? new Date(loan.createdAt).toLocaleDateString() : "-"}</p>
              </div>
              <div>
                <p className="text-slate-500">Document Charges</p>
                <p className="font-bold text-slate-900 mt-1">{loan.documentChargePercent}% - {loan.documentChargePaid ? "Paid" : "Pending"}</p>
              </div>
            </div>
          </div>

          {/* Payment History Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">📊</span>
              Payment History
            </h5>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Receipt No</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Total Paid</th>
                    <th className="py-3 px-4">Principal</th>
                    <th className="py-3 px-4">Interest</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.length > 0 ? (
                    payments.map((payment) => (
                      <tr key={payment._id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-semibold text-deep-green">{payment.receiptNumber}</td>
                        <td className="py-3 px-4">{new Date(payment.date).toLocaleDateString()}</td>
                        <td className="py-3 px-4 font-bold text-emerald-700">Rs. {payment.amountPaid.toLocaleString()}</td>
                        <td className="py-3 px-4">Rs. {payment.principal.toLocaleString()}</td>
                        <td className="py-3 px-4">Rs. {payment.interest.toLocaleString()}</td>
                        <td className="py-3 px-4 capitalize">{payment.paymentMethod}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold capitalize">
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">No payment history available</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 text-xs">
              <div className="bg-emerald-50 p-3 rounded-xl">
                <p className="text-emerald-700">Total Payments</p>
                <p className="font-bold text-emerald-900 text-lg">{payments.length}</p>
              </div>
              <div className="bg-sky-50 p-3 rounded-xl">
                <p className="text-sky-700">Total Amount Paid</p>
                <p className="font-bold text-sky-900 text-lg">Rs. {payments.reduce((sum, p) => sum + p.amountPaid, 0).toLocaleString()}</p>
              </div>
              <div className="bg-amber-50 p-3 rounded-xl">
                <p className="text-amber-700">Total Principal Paid</p>
                <p className="font-bold text-amber-900 text-lg">Rs. {payments.reduce((sum, p) => sum + p.principal, 0).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            {(loan.status === "active" || loan.status === "overdue") && (
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-primary-green text-slate-700 text-xs font-semibold flex items-center gap-2"
              >
                🖨️ Print Details
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-slate-500">Loan not found</div>
      )}
    </DashboardShell>
  );
}

export default function LoanDetailsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <LoanDetailsPageContent />
    </Suspense>
  );
}
