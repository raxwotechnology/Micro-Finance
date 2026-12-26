"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { loanPrincipal, round2 } from "@/lib/loanMath";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Loans", href: "/employee/loans", icon: "💵" },
  { label: "Collect", href: "/employee/collections", icon: "💰" },
];

function EmployeeLoanDetailsContent() {
  const params = useParams<{ id: string }>();
  const loanId = params.id;
  const [loanData, setLoanData] = useState<any>(null);
  const [scheduleData, setScheduleData] = useState<any>(null);
  const [paymentsData, setPaymentsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    async function fetchData() {
      if (!loanId) return;
      setLoading(true);
      setError(null);
      try {
        const [loanRes, scheduleRes, paymentsRes] = await Promise.all([
          fetch(`${apiUrl}/loans/${loanId}`),
          fetch(`${apiUrl}/loans/${loanId}/schedule`),
          fetch(`${apiUrl}/loans/${loanId}/payments`),
        ]);

        const loanResult = await loanRes.json();
        const scheduleResult = await scheduleRes.json();

        if (loanRes.ok) {
          setLoanData(loanResult);
        } else {
          setError(loanResult.error || "Failed to fetch loan details");
        }

        if (scheduleRes.ok) {
          setScheduleData(scheduleResult);
        }
        if (paymentsRes.ok) {
          setPaymentsData(await paymentsRes.json());
        }
      } catch (err) {
        console.error("Error fetching loan data:", err);
        setError("Failed to fetch loan data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [loanId]);

  if (loading) {
    return (
      <DashboardShell
        title="Loading..."
        subtitle="Fetching loan information"
        roleLabel="Employee"
        homeHref="/employee"
        bottomNavItems={employeeBottomNav}
        showBack
        breadcrumbs={[
          { label: "Employee Dashboard", href: "/employee" },
          { label: "My Loans", href: "/employee/loans" },
          { label: loanId || "..." },
        ]}
      >
        <div className="text-center py-8 text-slate-500">Loading...</div>
      </DashboardShell>
    );
  }

  if (error || !loanData?.loan) {
    return (
      <DashboardShell
        title="Error"
        subtitle="Could not load loan data"
        roleLabel="Employee"
        homeHref="/employee"
        bottomNavItems={employeeBottomNav}
        showBack
        breadcrumbs={[
          { label: "Employee Dashboard", href: "/employee" },
          { label: "My Loans", href: "/employee/loans" },
          { label: loanId || "..." },
        ]}
      >
        <div className="text-center py-8 text-rose-600">{error || "Loan not found"}</div>
      </DashboardShell>
    );
  }

  const loan = loanData.loan;
  const schedule = scheduleData?.schedule || [];
  const customer = loan.customerId || {};

  const paidSchedules = schedule.filter((s: any) => s.status === "paid" || s.status === "partial");
  const totalPaid = round2(paidSchedules.reduce((sum: number, s: any) => sum + (s.paidAmount || 0), 0));
  const originalAmount = loanPrincipal(loan);
  const totalPayable = loan.totalPayable || originalAmount;
  const outstandingBalance = loan.remainingBalance || 0;
  const progressPercent = totalPayable > 0 ? ((totalPayable - outstandingBalance) / totalPayable) * 100 : 0;
  const arrears = schedule.filter((s: any) => s.isPastDue && s.unpaidAmount > 0);
  const overdueAmount = round2(arrears.reduce((sum: number, s: any) => sum + s.unpaidAmount, 0));
  const lateInterestDue = round2(
    schedule.reduce((sum: number, s: any) => sum + (s.lateInterestDue || 0), 0)
  );
  const hasArrears = overdueAmount > 0 || lateInterestDue > 0;

  const scheduleRows = schedule.map((s: any) => ({
    no: String(s.installmentNumber).padStart(2, "0"),
    dueDate: new Date(s.dueDate).toLocaleDateString("en-US", { day: "numeric", month: "short" }),
    amount: `Rs. ${(s.amount || 0).toLocaleString()}`,
    status: s.status === "paid" ? "Paid" : s.status === "partial" ? "Partial" : s.isPastDue ? "Missed" : "Pending",
  }));

  const isOpen = loan.status === "active" || loan.status === "overdue";
  const paymentHistory = (paymentsData?.payments || []).map((p: any) => ({
    date: p.date,
    amount: `Rs. ${(p.amount || 0).toLocaleString()}`,
    method: p.method,
    receipt: p.receiptNumber || "-",
  }));

  return (
    <DashboardShell
      title={`Loan Details · ${loan.loanId}`}
      subtitle={`Customer: ${customer.fullName || "Unknown"} · ${customer.customerId || "Unknown"}`}
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "My Loans", href: "/employee/loans" },
        { label: loan.loanId },
      ]}
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Original Loan</p>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 tabular-nums">Rs. {originalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Outstanding</p>
          <p className="text-lg sm:text-xl font-extrabold text-rose-600 mt-1 tabular-nums">Rs. {outstandingBalance.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Total Repaid</p>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">Rs. {totalPaid.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Installment</p>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">Rs. {(loan.dailyInstallment || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Repayment Progress */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-6 shadow-2xs text-xs">
        <div className="flex justify-between mb-1.5">
          <span className="font-bold text-slate-800">Repayment Progress · {progressPercent.toFixed(0)}% completed</span>
          <span className="font-bold text-emerald-700 tabular-nums">Rs. {round2(totalPayable - outstandingBalance).toLocaleString()} / Rs. {totalPayable.toLocaleString()}</span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full" style={{ width: `${Math.min(100, progressPercent)}%` }} />
        </div>
      </div>

      {/* Card-based Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content Column (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Repayment Schedule Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AppIcon name="calendar" className="w-4 h-4 text-emerald-600" />
                Repayment Schedule
              </h3>
              <Badge tone="emerald">{schedule.length} Installments</Badge>
            </div>
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-2.5 px-3">Installment</th>
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scheduleRows.map((r: any) => (
                    <tr key={r.no}>
                      <td className="py-2.5 px-3 font-bold">{r.no}</td>
                      <td className="py-2.5 px-3">{r.dueDate}</td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums">{r.amount}</td>
                      <td className="py-2.5 px-3">
                        <Badge tone={r.status === "Paid" ? "emerald" : r.status === "Partial" ? "sky" : r.status === "Missed" ? "rose" : "amber"}>
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {r.status === "Paid" || !isOpen ? (
                          <span className="text-slate-400">{r.status === "Paid" ? "Recorded" : "-"}</span>
                        ) : (
                          <Link href={`/employee/collections?loanId=${loan._id}`} className="text-emerald-700 font-semibold hover:underline">
                            Collect Payment
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment History Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AppIcon name="history" className="w-4 h-4 text-emerald-600" />
                Payment History
              </h3>
              <Badge tone="slate">{paymentHistory.length} Payments</Badge>
            </div>
            <div className="space-y-3 text-xs">
              {paymentHistory.length === 0 ? (
                <p className="text-slate-500 text-center py-4">No payment history</p>
              ) : (
                paymentHistory.map((payment: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center">
                        <AppIcon name="check" className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{payment.date}</p>
                        <p className="text-slate-500">{payment.method} · {payment.receipt}</p>
                      </div>
                    </div>
                    <p className="font-bold text-emerald-700 tabular-nums">{payment.amount}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Arrears & Penalties Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AppIcon name="alert" className="w-4 h-4 text-rose-600" />
                Arrears & Penalties
              </h3>
              <Badge tone={hasArrears ? "rose" : "emerald"}>{hasArrears ? `${arrears.length} Late` : "No Issues"}</Badge>
            </div>
            <div className="text-xs text-slate-600">
              {hasArrears ? (
                <p>
                  Overdue installments: <strong>Rs. {overdueAmount.toLocaleString()}</strong> · Late
                  interest: <strong>Rs. {lateInterestDue.toLocaleString()}</strong> · Total arrears:{" "}
                  <strong className="text-rose-700">Rs. {round2(overdueAmount + lateInterestDue).toLocaleString()}</strong>
                </p>
              ) : (
                <p>No arrears or penalties currently applied to this loan.</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Column (1/3 width) */}
        <div className="space-y-6">
          {/* Customer Information Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <AppIcon name="users" className="w-4 h-4 text-emerald-600" />
              Customer Information
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-500 mb-0.5">Full Name</p>
                <p className="font-semibold text-slate-900">{customer.fullName || "Unknown"}</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Customer ID</p>
                <p className="font-semibold text-slate-900">{customer.customerId || "Unknown"}</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Phone</p>
                <p className="font-semibold text-slate-900">{customer.phone || "Unknown"}</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Address</p>
                <p className="font-semibold text-slate-900">{customer.address || "Unknown"}</p>
              </div>
              <ButtonLink
                href={`/employee/customers/${customer.customerId}`}
                variant="soft"
                size="xs"
                className="w-full mt-2"
              >
                View Full Profile
              </ButtonLink>
            </div>
          </div>

          {/* Loan Details Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <AppIcon name="loans" className="w-4 h-4 text-emerald-600" />
              Loan Details
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-500 mb-0.5">Loan Type</p>
                <p className="font-semibold text-slate-900">{loan.loanProductId?.name || "Loan"}</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Interest Type</p>
                <p className="font-semibold text-slate-900">Flat Rate</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Duration</p>
                <p className="font-semibold text-slate-900">{loan.durationDays || loan.loanProductId?.durationDays || 0} Days</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Frequency</p>
                <p className="font-semibold text-slate-900">Daily</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Interest Rate</p>
                <p className="font-semibold text-slate-900">{Number((loan.dailyInterestRate || 0).toFixed(4))}% per day</p>
              </div>
            </div>
          </div>

          {/* Guarantor Information Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <AppIcon name="shield" className="w-4 h-4 text-emerald-600" />
              Guarantor Information
            </h3>
            <div className="space-y-3 text-xs">
              {customer.guarantors && customer.guarantors.length > 0 ? (
                customer.guarantors.map((g: any, idx: number) => (
                  <div key={idx}>
                    <p className="font-semibold text-slate-900">{g.name || "Unknown"}</p>
                    <div className="mt-2 space-y-1">
                      <p className="text-slate-500">NIC: <span className="font-semibold text-slate-900">{g.nic || "-"}</span></p>
                      <p className="text-slate-500">Phone: <span className="font-semibold text-slate-900">{g.phone || "-"}</span></p>
                      <p className="text-slate-500">Relation: <span className="font-semibold text-slate-900">{g.relation || "-"}</span></p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-500">No guarantor information</p>
              )}
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 border border-emerald-700/50 rounded-2xl p-5 shadow-2xs text-white">
            <h3 className="text-base font-bold mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <ButtonLink
                href={`/employee/collections?loanId=${loan._id}`}
                variant="secondary"
                size="sm"
                className="w-full"
              >
                Collect Payment
              </ButtonLink>
              <ButtonLink
                href={`/employee/customers/${customer.customerId}`}
                variant="outline"
                size="sm"
                className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                View Profile
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export default function EmployeeLoanDetailsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading loan details...</div>}>
      <EmployeeLoanDetailsContent />
    </Suspense>
  );
}
