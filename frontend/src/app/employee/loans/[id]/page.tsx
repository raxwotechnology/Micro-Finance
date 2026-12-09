"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "home" },
  { label: "Customers", href: "/employee/customers", icon: "users" },
  { label: "Loans", href: "/employee/loans", icon: "loans" },
  { label: "Collect", href: "/employee/collections", icon: "collections" },
];

const scheduleRows = [
  { no: "01", dueDate: "08 Nov", amount: "Rs. 2,500", status: "Paid" },
  { no: "02", dueDate: "15 Nov", amount: "Rs. 2,500", status: "Paid" },
  { no: "03", dueDate: "22 Nov", amount: "Rs. 2,500", status: "Pending" },
  { no: "04", dueDate: "29 Nov", amount: "Rs. 2,500", status: "Upcoming" },
];

const paymentHistory = [
  { date: "08 Nov 2024", amount: "Rs. 2,500", method: "Cash", receipt: "RCP-000001" },
  { date: "15 Nov 2024", amount: "Rs. 2,500", method: "Cash", receipt: "RCP-000002" },
];

export default function EmployeeLoanDetailsPage() {
  const params = useParams<{ id: string }>();
  const loanId = params.id || "LN-00045";

  return (
    <DashboardShell
      title={`Loan Details · ${loanId}`}
      subtitle="Customer: Kamal Perera · CUS-00045"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "My Loans", href: "/employee/loans" },
        { label: loanId },
      ]}
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Original Loan</p>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 tabular-nums">Rs. 50,000</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Outstanding</p>
          <p className="text-lg sm:text-xl font-extrabold text-rose-600 mt-1 tabular-nums">Rs. 25,000</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Total Repaid</p>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">Rs. 25,000</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Installment</p>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">Rs. 2,500</p>
        </div>
      </div>

      {/* Repayment Progress */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-6 shadow-2xs text-xs">
        <div className="flex justify-between mb-1.5">
          <span className="font-bold text-slate-800">Repayment Progress · 50% completed</span>
          <span className="font-bold text-emerald-700 tabular-nums">Rs. 25,000 / Rs. 50,000</span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full" style={{ width: "50%" }} />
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
              <Badge tone="emerald">4 Installments</Badge>
            </div>
            <div className="overflow-x-auto">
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
                  {scheduleRows.map((r) => (
                    <tr key={r.no}>
                      <td className="py-2.5 px-3 font-bold">{r.no}</td>
                      <td className="py-2.5 px-3">{r.dueDate}</td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums">{r.amount}</td>
                      <td className="py-2.5 px-3">
                        <Badge tone={r.status === "Paid" ? "emerald" : r.status === "Pending" ? "amber" : "slate"}>
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {r.status === "Paid" ? (
                          <button type="button" className="text-emerald-700 font-semibold hover:underline">
                            View Receipt
                          </button>
                        ) : (
                          <Link href="/employee/collections" className="text-emerald-700 font-semibold hover:underline">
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
              <Badge tone="slate">2 Payments</Badge>
            </div>
            <div className="space-y-3 text-xs">
              {paymentHistory.map((payment, idx) => (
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
              ))}
            </div>
          </div>

          {/* Arrears & Penalties Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AppIcon name="alert" className="w-4 h-4 text-rose-600" />
                Arrears & Penalties
              </h3>
              <Badge tone="emerald">No Issues</Badge>
            </div>
            <div className="text-xs text-slate-600">
              <p>No arrears or penalties currently applied to this loan.</p>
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
                <p className="font-semibold text-slate-900">Kamal Perera</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Customer ID</p>
                <p className="font-semibold text-slate-900">CUS-00045</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Phone</p>
                <p className="font-semibold text-slate-900">077-1234567</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Address</p>
                <p className="font-semibold text-slate-900">123 Main Street, Colombo</p>
              </div>
              <ButtonLink
                href={`/employee/customers/CUS-00045`}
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
                <p className="font-semibold text-slate-900">Personal Loan</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Interest Type</p>
                <p className="font-semibold text-slate-900">Flat Rate</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Duration</p>
                <p className="font-semibold text-slate-900">90 Days</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Frequency</p>
                <p className="font-semibold text-slate-900">Weekly</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Interest Rate</p>
                <p className="font-semibold text-slate-900">5% per day</p>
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
              <div>
                <p className="text-slate-500 mb-0.5">Guarantor Name</p>
                <p className="font-semibold text-slate-900">Nimal Fernando</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">NIC</p>
                <p className="font-semibold text-slate-900">901234567V</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Phone</p>
                <p className="font-semibold text-slate-900">071-9876543</p>
              </div>
              <div>
                <p className="text-slate-500 mb-0.5">Relationship</p>
                <p className="font-semibold text-slate-900">Brother</p>
              </div>
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 border border-emerald-700/50 rounded-2xl p-5 shadow-2xs text-white">
            <h3 className="text-base font-bold mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <ButtonLink
                href="/employee/collections"
                variant="secondary"
                size="sm"
                className="w-full"
              >
                Collect Payment
              </ButtonLink>
              <ButtonLink
                href="#"
                variant="outline"
                size="sm"
                className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Contact Customer
              </ButtonLink>
              <ButtonLink
                href="#"
                variant="outline"
                size="sm"
                className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                View Documents
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
