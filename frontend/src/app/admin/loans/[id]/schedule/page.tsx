"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/modules/finance-management", icon: "📊" },
  { label: "Settings", href: "/admin/modules/system-management", icon: "⚙️" },
];

function LoanSchedulePageContent() {
  const params = useParams();
  const id = params?.id as string;
  const [loan, setLoan] = useState<any>(null);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [lateInterestData, setLateInterestData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLateInterest, setShowLateInterest] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    if (!id) return;
    fetch(`${apiUrl}/loans/${id}/schedule`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        setLoan(d.loan || null);
        setSchedule(d.schedule || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id || !showLateInterest) return;
    fetch(`${apiUrl}/loans/calculate-late-interest?loanId=${id}`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        setLateInterestData(d);
      });
  }, [id, showLateInterest, apiUrl]);

  const handleCalculateLateInterest = async () => {
    if (!id) return;
    try {
      const response = await fetch(`${apiUrl}/loans/calculate-late-interest`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ loanId: id }),
      });
      const data = await response.json();
      setLateInterestData(data);
      // Refresh schedule after calculation
      fetch(`${apiUrl}/loans/${id}/schedule`, { headers: getAuthHeaders() })
        .then((r) => r.json())
        .then((d) => {
          setSchedule(d.schedule || []);
        });
    } catch (err) {
      console.error("Failed to calculate late interest:", err);
    }
  };

  return (
    <DashboardShell
      title="Repayment Schedule"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <p className="text-xs text-slate-500 mb-3">
        <Link href="/admin" className="hover:text-primary-green">
          Dashboard
        </Link>{" "}
        /{" "}
        <Link href="/admin/loans" className="hover:text-primary-green">
          Loan Management
        </Link>{" "}
        / <span className="text-slate-800 font-medium">Schedule</span>
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 p-8 text-center">Loading...</p>
      ) : !loan ? (
        <p className="text-sm text-red-600 p-8 text-center">Loan not found.</p>
      ) : (
        <div className="space-y-5">
          {/* Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {loan.loanId} · {loan.customerId?.fullName}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Duration: <strong>{loan.durationDays} Days</strong> · Total
                Repayment: <strong>Rs. {loan.totalPayable.toLocaleString()}</strong>{" "}
                · Daily Installment:{" "}
                <strong className="text-primary-green">
                  Rs. {loan.dailyInstallment}
                </strong>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowLateInterest(!showLateInterest)}
                className="px-4 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold"
              >
                {showLateInterest ? "Hide" : "Show"} Late Interest
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-light-green text-deep-green text-xs font-semibold"
              >
                🖨️ Print / Save PDF
              </button>
            </div>
          </div>

          {/* Late Interest Summary */}
          {showLateInterest && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900">Late Interest Summary</h3>
                <button
                  type="button"
                  onClick={handleCalculateLateInterest}
                  className="px-3 py-1.5 rounded-xl bg-primary-green text-white text-xs font-semibold"
                >
                  Calculate Late Interest
                </button>
              </div>
              {lateInterestData ? (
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
              ) : (
                <p className="text-xs text-slate-500">Click "Calculate Late Interest" to see the summary.</p>
              )}
            </div>
          )}

          {/* Schedule Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-3">#</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Status</th>
                  {showLateInterest && (
                    <>
                      <th className="p-3">Overdue Days</th>
                      <th className="p-3">Late Interest</th>
                      <th className="p-3">Total Outstanding</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedule.map((item) => {
                  const overdueAmount = Math.max(0, item.amount - item.paidAmount);
                  const totalOutstanding = item.totalOutstanding || (overdueAmount + (item.lateInterestAmount || 0));
                  return (
                    <tr key={item._id}>
                      <td className="p-3 font-mono font-semibold">
                        {String(item.installmentNumber).padStart(2, "0")}
                      </td>
                      <td className="p-3">
                        {new Date(item.dueDate).toLocaleDateString()}
                      </td>
                      <td className="p-3 font-semibold">Rs. {item.amount}</td>
                      <td className="p-3">Rs. {item.paidAmount}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full capitalize font-semibold ${
                          item.status === "paid" ? "bg-emerald-100 text-emerald-700" :
                          item.status === "partial" ? "bg-amber-100 text-amber-700" :
                          item.status === "missed" ? "bg-rose-100 text-rose-700" :
                          "bg-slate-100 text-slate-700"
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      {showLateInterest && (
                        <>
                          <td className="p-3">
                            {item.overdueDays > 0 ? (
                              <span className="font-semibold text-rose-600">{item.overdueDays} days</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            {item.lateInterestAmount > 0 ? (
                              <span className="font-semibold text-amber-600">Rs. {item.lateInterestAmount}</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="p-3 font-bold text-slate-900">
                            Rs. {totalOutstanding}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
                {schedule.length === 0 && (
                  <tr>
                    <td colSpan={showLateInterest ? 8 : 5} className="p-6 text-center text-slate-500">
                      Schedule will be generated when the loan is disbursed.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function LoanSchedulePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <LoanSchedulePageContent />
    </Suspense>
  );
}
