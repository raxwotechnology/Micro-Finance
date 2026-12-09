"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/finance", icon: "📊" },
  { label: "Settings", href: "/admin/settings", icon: "⚙️" },
];

function LoanSchedulePageContent() {
  const params = useParams();
  const id = params?.id as string;
  const [loan, setLoan] = useState<any>(null);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    if (!id) return;
    fetch(`${apiUrl}/loans/${id}/schedule`)
      .then((r) => r.json())
      .then((d) => {
        setLoan(d.loan || null);
        setSchedule(d.schedule || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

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
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-light-green text-deep-green text-xs font-semibold"
            >
              🖨️ Print / Save PDF
            </button>
          </div>

          {/* Schedule Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[550px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-3">#</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedule.map((item) => (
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
                      <span className="px-2 py-0.5 rounded-full bg-light-green text-deep-green capitalize font-semibold">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {schedule.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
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
