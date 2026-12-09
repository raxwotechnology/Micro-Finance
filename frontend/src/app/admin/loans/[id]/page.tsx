"use client";

import React, { useState, Suspense, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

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

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  // Sample data for demonstration
  const sampleLoan = {
    _id: "1",
    loanId: "LN-00045",
    principalAmount: 50000,
    totalPayable: 60000,
    dailyInstallment: 1200,
    remainingBalance: 25000,
    status: "active",
    durationDays: 50,
    dailyInterestRate: 0.5,
    documentChargePercent: 2,
    documentChargePaid: true,
    createdAt: "2024-11-01T00:00:00.000Z",
    customerId: { _id: "c1", fullName: "Kamal Perera", customerId: "CUS-00045" },
    loanProductId: { name: "Personal Loan", durationDays: 50 },
    assignedEmployeeId: { _id: "e1", fullName: "Rasanayaka R.M.S.", employeeId: "EMP-001" },
  };

  // Sample payment history data
  const samplePayments = [
    { _id: "p1", receiptNumber: "PAY-000001", date: "2024-11-02", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p2", receiptNumber: "PAY-000002", date: "2024-11-03", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p3", receiptNumber: "PAY-000003", date: "2024-11-04", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p4", receiptNumber: "PAY-000004", date: "2024-11-05", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p5", receiptNumber: "PAY-000005", date: "2024-11-06", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p6", receiptNumber: "PAY-000006", date: "2024-11-07", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p7", receiptNumber: "PAY-000007", date: "2024-11-08", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p8", receiptNumber: "PAY-000008", date: "2024-11-09", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p9", receiptNumber: "PAY-000009", date: "2024-11-10", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p10", receiptNumber: "PAY-000010", date: "2024-11-11", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p11", receiptNumber: "PAY-000011", date: "2024-11-12", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p12", receiptNumber: "PAY-000012", date: "2024-11-13", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p13", receiptNumber: "PAY-000013", date: "2024-11-14", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p14", receiptNumber: "PAY-000014", date: "2024-11-15", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p15", receiptNumber: "PAY-000015", date: "2024-11-16", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p16", receiptNumber: "PAY-000016", date: "2024-11-17", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p17", receiptNumber: "PAY-000017", date: "2024-11-18", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p18", receiptNumber: "PAY-000018", date: "2024-11-19", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p19", receiptNumber: "PAY-000019", date: "2024-11-20", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p20", receiptNumber: "PAY-000020", date: "2024-11-21", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p21", receiptNumber: "PAY-000021", date: "2024-11-22", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p22", receiptNumber: "PAY-000022", date: "2024-11-23", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p23", receiptNumber: "PAY-000023", date: "2024-11-24", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p24", receiptNumber: "PAY-000024", date: "2024-11-25", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p25", receiptNumber: "PAY-000025", date: "2024-11-26", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p26", receiptNumber: "PAY-000026", date: "2024-11-27", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p27", receiptNumber: "PAY-000027", date: "2024-11-28", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p28", receiptNumber: "PAY-000028", date: "2024-11-29", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
    { _id: "p29", receiptNumber: "PAY-000029", date: "2024-11-30", amountPaid: 1200, principal: 800, interest: 400, paymentMethod: "Cash", status: "Paid" },
  ];

  useEffect(() => {
    async function fetchLoan() {
      try {
        const response = await fetch(`${apiUrl}/loans/${loanId}`);
        const data = await response.json();
        if (response.ok) {
          setLoan(data.loan);
        } else {
          // Use sample data if API fails
          setLoan(sampleLoan);
        }
      } catch (err) {
        // Use sample data if API fails
        setLoan(sampleLoan);
      } finally {
        setLoading(false);
      }
    }

    if (loanId) {
      fetchLoan();
    }
  }, [loanId]);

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
              <span>Rs. {(loan.totalPayable - loan.remainingBalance).toLocaleString()} paid</span>
              <span>Rs. {loan.remainingBalance.toLocaleString()} remaining</span>
            </div>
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
                <p className="font-bold text-slate-900 mt-1">{loan.assignedEmployeeId?.fullName || "Not Assigned"}</p>
              </div>
              <div>
                <p className="text-slate-500">Employee ID</p>
                <p className="font-bold text-slate-900 mt-1">{loan.assignedEmployeeId?.employeeId || "-"}</p>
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
                <p className="font-bold text-emerald-700 mt-1">Rs. {(loan.totalPayable - loan.remainingBalance).toLocaleString()}</p>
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
                <p className="font-bold text-slate-900 mt-1">{loan.dailyInterestRate}%</p>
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
                  {samplePayments.map((payment) => (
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
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 text-xs">
              <div className="bg-emerald-50 p-3 rounded-xl">
                <p className="text-emerald-700">Total Payments</p>
                <p className="font-bold text-emerald-900 text-lg">{samplePayments.length}</p>
              </div>
              <div className="bg-sky-50 p-3 rounded-xl">
                <p className="text-sky-700">Total Amount Paid</p>
                <p className="font-bold text-sky-900 text-lg">Rs. {samplePayments.reduce((sum, p) => sum + p.amountPaid, 0).toLocaleString()}</p>
              </div>
              <div className="bg-amber-50 p-3 rounded-xl">
                <p className="text-amber-700">Total Principal Paid</p>
                <p className="font-bold text-amber-900 text-lg">Rs. {samplePayments.reduce((sum, p) => sum + p.principal, 0).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            {loan.status === "active" && (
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
