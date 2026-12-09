"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/modules/finance-management", icon: "bank" },
  { label: "Settings", href: "/admin/modules/system-management", icon: "settings" },
];

interface LoanItem {
  _id: string;
  loanId: string;
  principalAmount: number;
  totalPayable?: number;
  dailyInstallment: number;
  remainingBalance: number;
  status: string;
  createdAt?: string;
  customerId?: { _id?: string; fullName: string; customerId: string };
  loanProductId?: { name: string; durationDays: number };
  durationDays: number;
}

// Sample data for demonstration
const sampleLoans: LoanItem[] = [
  {
    _id: "1",
    loanId: "LN-00045",
    principalAmount: 50000,
    totalPayable: 60000,
    dailyInstallment: 1200,
    remainingBalance: 25000,
    status: "active",
    durationDays: 50,
    createdAt: "2024-11-01T00:00:00.000Z",
    customerId: { _id: "c1", fullName: "Kamal Perera", customerId: "CUS-00045" },
    loanProductId: { name: "Personal Loan", durationDays: 50 },
  },
  {
    _id: "2",
    loanId: "LN-00046",
    principalAmount: 100000,
    totalPayable: 130000,
    dailyInstallment: 2600,
    remainingBalance: 80000,
    status: "active",
    durationDays: 50,
    createdAt: "2024-11-15T00:00:00.000Z",
    customerId: { _id: "c2", fullName: "Nimal Fernando", customerId: "CUS-00046" },
    loanProductId: { name: "Business Loan", durationDays: 50 },
  },
  {
    _id: "3",
    loanId: "LN-00047",
    principalAmount: 30000,
    totalPayable: 36000,
    dailyInstallment: 720,
    remainingBalance: 30000,
    status: "pending",
    durationDays: 50,
    createdAt: "2024-12-09T00:00:00.000Z",
    customerId: { _id: "c3", fullName: "Sunil Silva", customerId: "CUS-00047" },
    loanProductId: { name: "Personal Loan", durationDays: 50 },
  },
  {
    _id: "4",
    loanId: "LN-00044",
    principalAmount: 20000,
    totalPayable: 27000,
    dailyInstallment: 540,
    remainingBalance: 5000,
    status: "overdue",
    durationDays: 50,
    createdAt: "2024-10-01T00:00:00.000Z",
    customerId: { _id: "c4", fullName: "Ruwan Jayasinghe", customerId: "CUS-00044" },
    loanProductId: { name: "Emergency Loan", durationDays: 50 },
  },
  {
    _id: "5",
    loanId: "LN-00040",
    principalAmount: 40000,
    totalPayable: 48000,
    dailyInstallment: 960,
    remainingBalance: 0,
    status: "completed",
    durationDays: 50,
    createdAt: "2024-09-01T00:00:00.000Z",
    customerId: { _id: "c5", fullName: "Priya Kumari", customerId: "CUS-00040" },
    loanProductId: { name: "Personal Loan", durationDays: 50 },
  },
];

function AdminLoansPageContent() {
  const searchParams = useSearchParams();
  const [loans, setLoans] = useState<LoanItem[]>(sampleLoans);
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get("status") || "active");
  const [searchQuery, setSearchQuery] = useState("");
  const [settlingLoan, setSettlingLoan] = useState<LoanItem | null>(null);
  const [discountAmount, setDiscountAmount] = useState("0");
  const [settledLoanCert, setSettledLoanCert] = useState<any>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  async function loadLoans() {
    try {
      const res = await fetch(`${apiUrl}/loans`);
      const data = await res.json();
      if (data.loans && data.loans.length > 0) {
        setLoans(data.loans);
      }
    } catch {
      // ignore - keep using current loans
    }
  }

  useEffect(() => {
    loadLoans();
  }, []);

  // Update status filter when URL parameter changes
  useEffect(() => {
    const status = searchParams.get("status");
    if (status) {
      setStatusFilter(status);
      // Reload loans to get latest data after disbursement
      loadLoans();
    }
  }, [searchParams]);

  const displayLoans = loans;

  const filteredLoans = displayLoans.filter((l) => {
    // Apply status filter
    if (statusFilter !== "all" && l.status !== statusFilter) return false;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesLoanId = l.loanId.toLowerCase().includes(query);
      const matchesCustomer = l.customerId?.fullName.toLowerCase().includes(query);
      const matchesCustomerId = l.customerId?.customerId.toLowerCase().includes(query);
      if (!matchesLoanId && !matchesCustomer && !matchesCustomerId) return false;
    }

    return true;
  });

  const activeLoans = displayLoans.filter((l) => l.status === "active");

  return (
    <DashboardShell
      title="Active Loans"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/modules/loan-management" },
        { label: "Active Loans" },
      ]}
    >
      {/* Filter Buttons */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { label: "All Loans", value: "all" },
          { label: "Pending", value: "pending" },
          { label: "Active", value: "active" },
          { label: "Overdue", value: "overdue" },
          { label: "Completed", value: "completed" },
        ].map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setStatusFilter(filter.value)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              statusFilter === filter.value
                ? "bg-deep-green text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:border-primary-green"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Search/Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Loan ID, Customer Name, or Customer ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green focus:ring-2 focus:ring-primary-green/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="text-xs text-slate-500">
            Showing {filteredLoans.length} of {displayLoans.length} loans
          </div>
        </div>
      </div>

      {/* Top Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-light-green border border-emerald-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-deep-green">Total Loans</p>
          <p className="text-xl font-extrabold text-deep-green mt-1">
            {filteredLoans.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Principal</p>
          <p className="text-xl font-extrabold text-primary-green mt-1">
            Rs. {filteredLoans.reduce((s, l) => s + l.principalAmount, 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">
            Outstanding Balance
          </p>
          <p className="text-xl font-extrabold text-amber-600 mt-1">
            Rs. {filteredLoans.reduce((s, l) => s + l.remainingBalance, 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Collected</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">
            Rs. {filteredLoans.reduce((s, l) => {
              const totalPay = l.totalPayable || l.principalAmount;
              return s + (totalPay - l.remainingBalance);
            }, 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Loans List */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-slate-800">
          {statusFilter === "all" ? "All Loans" : `${statusFilter} Loans`} ({filteredLoans.length})
        </h2>
      </div>

      {/* Loans Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse min-w-[950px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3.5">Loan ID</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Principal</th>
              <th className="p-3.5">Duration</th>
              <th className="p-3.5">Daily</th>
              <th className="p-3.5">Paid</th>
              <th className="p-3.5">Outstanding</th>
              <th className="p-3.5">Start Date</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLoans.map((loan) => {
              const totalPay = loan.totalPayable || loan.principalAmount;
              const paidAmt = Math.max(0, totalPay - loan.remainingBalance);
              return (
              <tr key={loan._id} className="hover:bg-slate-50/70">
                <td className="p-3.5 font-mono font-semibold text-deep-green">
                  {loan.loanId}
                </td>
                <td className="p-3.5">
                  <Link
                    href={`/admin/customers/${loan.customerId?._id || ""}`}
                    className="font-semibold text-slate-900 hover:text-primary-green"
                  >
                    {loan.customerId?.fullName || "Customer"}
                  </Link>
                  <p className="text-[11px] font-mono text-slate-500">
                    {loan.customerId?.customerId || "-"}
                  </p>
                </td>
                <td className="p-3.5 font-semibold">
                  Rs. {loan.principalAmount.toLocaleString()}
                </td>
                <td className="p-3.5">{loan.durationDays} Days</td>
                <td className="p-3.5">Rs. {loan.dailyInstallment}</td>
                <td className="p-3.5 text-primary-green font-semibold">
                  Rs. {paidAmt.toLocaleString()}
                </td>
                <td className="p-3.5 font-semibold">
                  Rs. {loan.remainingBalance.toLocaleString()}
                </td>
                <td className="p-3.5 text-slate-500">
                  {loan.createdAt
                    ? new Date(loan.createdAt).toLocaleDateString()
                    : "-"}
                </td>
                <td className="p-3.5">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                    loan.status === "active" ? "bg-emerald-100 text-emerald-700" :
                    loan.status === "pending" ? "bg-amber-100 text-amber-700" :
                    loan.status === "approved" ? "bg-sky-100 text-sky-700" :
                    loan.status === "overdue" ? "bg-rose-100 text-rose-700" :
                    loan.status === "completed" || loan.status === "settled" ? "bg-teal-100 text-teal-700" :
                    "bg-slate-100 text-slate-700"
                  }`}>
                    {loan.status}
                  </span>
                </td>
                <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                  <Link
                    href={`/admin/loans/${loan._id}`}
                    className="px-2.5 py-1 rounded-lg bg-primary-green text-white font-semibold"
                  >
                    View
                  </Link>
                  {loan.status === "pending" && (
                    <Link
                      href={`/admin/loans/disbursement?loanId=${loan._id}`}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-semibold"
                    >
                      Disburse
                    </Link>
                  )}
                  {loan.status === "active" && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettlingLoan(loan);
                        setDiscountAmount("0");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-semibold"
                    >
                      Settle
                    </button>
                  )}
                </td>
              </tr>
              );
            })}
            {filteredLoans.length === 0 && (
              <tr>
                <td colSpan={10} className="p-8 text-center text-sm text-slate-500">
                  No loans found for this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Loan Settlement Modal */}
      {settlingLoan && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Early Settlement · {settlingLoan.loanId}
              </h3>
              <button
                type="button"
                onClick={() => setSettlingLoan(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p>
                <strong>Customer:</strong>{" "}
                {settlingLoan.customerId?.fullName || "-"}
              </p>
              <p>
                <strong>Original Principal:</strong> Rs.{" "}
                {settlingLoan.principalAmount.toLocaleString()}
              </p>
              <p>
                <strong>Remaining Balance:</strong> Rs.{" "}
                {settlingLoan.remainingBalance.toLocaleString()}
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Approved Discount (Rs.)
              </label>
              <input
                type="number"
                min="0"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="p-3 rounded-xl bg-light-green text-deep-green text-xs font-bold flex justify-between">
              <span>Final Settlement Amount:</span>
              <span>
                Rs.{" "}
                {Math.max(
                  0,
                  settlingLoan.remainingBalance - Number(discountAmount || 0)
                ).toLocaleString()}
              </span>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const finalAmt = Math.max(
                    0,
                    settlingLoan.remainingBalance - Number(discountAmount || 0)
                  );

                  // Check if this is sample data (string ID) or real data (MongoDB ObjectId)
                  const isSampleData = typeof settlingLoan._id === 'string' && settlingLoan._id.length < 10;

                  if (isSampleData) {
                    // Handle sample data settlement locally
                    const updatedLoan = { ...settlingLoan, status: "completed", remainingBalance: 0 };
                    setSettledLoanCert({
                      loan: updatedLoan,
                      discountAmount: Number(discountAmount || 0),
                      finalAmount: finalAmt,
                      settlementDate: new Date().toISOString(),
                    });
                    setSettlingLoan(null);

                    // Update loans state
                    setLoans((prevLoans) =>
                      prevLoans.map((l) =>
                        l._id === settlingLoan._id ? updatedLoan : l
                      )
                    );
                  } else {
                    // Call API for real data
                    const response = await fetch(`${apiUrl}/loans/settle`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        loanId: settlingLoan._id,
                        discountAmount: Number(discountAmount || 0),
                        finalPaymentAmount: finalAmt,
                      }),
                    });

                    if (response.ok) {
                      // Update the loan status locally to "completed"
                      const updatedLoan = { ...settlingLoan, status: "completed", remainingBalance: 0 };
                      setSettledLoanCert({
                        loan: updatedLoan,
                        discountAmount: Number(discountAmount || 0),
                        finalAmount: finalAmt,
                        settlementDate: new Date().toISOString(),
                      });
                      setSettlingLoan(null);
                      await loadLoans();
                    } else {
                      alert("Failed to settle loan. Please try again.");
                    }
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
              >
                Approve & Settle Loan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Certificate Modal */}
      {settledLoanCert && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Certificate Header */}
            <div className="bg-gradient-to-r from-emerald-950 to-emerald-800 text-white p-6 rounded-t-2xl flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Loan Settlement Certificate</h3>
                <p className="text-xs text-emerald-200 mt-1">{settledLoanCert.loan.loanId}</p>
              </div>
              <button
                type="button"
                onClick={() => setSettledLoanCert(null)}
                className="text-white hover:text-emerald-200"
              >
                ✕
              </button>
            </div>

            {/* Certificate Content */}
            <div className="p-8 space-y-6" id="certificate-content">
              {/* Company Header */}
              <div className="text-center border-b-2 border-emerald-600 pb-6">
                <h2 className="text-2xl font-bold text-emerald-900">MICROFINANCE SYSTEM</h2>
                <p className="text-slate-600 mt-1">මයික්‍රෝෆයිනෑන්ස් පද්ධතිය</p>
                <p className="text-xs text-slate-500 mt-2">Certificate of Loan Settlement</p>
                <p className="text-xs text-slate-500">ණය පිරිසිඳුම් සහතික පත්‍රය</p>
              </div>

              {/* Certificate Number & Date */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl">
                <div>
                  <p className="text-slate-500 text-xs">Certificate No / සහතික පත්‍ර අංකය</p>
                  <p className="font-bold text-slate-900">CERT-{settledLoanCert.loan.loanId.replace('LN-', '')}-{new Date().getFullYear()}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-xs">Date / දිනය</p>
                  <p className="font-bold text-slate-900">{new Date(settledLoanCert.settlementDate).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Declaration */}
              <div className="bg-sky-50 p-5 rounded-xl border border-sky-200">
                <p className="text-sm text-slate-700 leading-relaxed">
                  This is to certify that the loan referenced below has been <strong>fully settled</strong> and all obligations have been fulfilled.
                </p>
                <p className="text-sm text-slate-700 leading-relaxed mt-2">
                  මෙයින් සනාථ කරනුයේ, පහත සඳහන් ණය <strong>සම්පූර්ණයෙන් පිරිසිඳු</strong> කර ඇති බවත්, සියලුම වගකීම් ඉටු කර ඇති බවත්ය.
                </p>
              </div>

              {/* Loan Details */}
              <div className="bg-white border-2 border-slate-200 rounded-xl p-5">
                <h4 className="font-bold text-slate-900 mb-4 text-sm border-b pb-2">Loan Details / ණය විස්තර</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500 text-xs">Loan ID / ණය අංකය</p>
                    <p className="font-semibold text-slate-900">{settledLoanCert.loan.loanId}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Customer Name / පාරිභෝගික නම</p>
                    <p className="font-semibold text-slate-900">{settledLoanCert.loan.customerId?.fullName}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Customer ID / පාරිභෝගික අනන්‍ය අංකය</p>
                    <p className="font-semibold text-slate-900">{settledLoanCert.loan.customerId?.customerId}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Loan Product / ණය නිෂ්පාදනය</p>
                    <p className="font-semibold text-slate-900">{settledLoanCert.loan.loanProductId?.name}</p>
                  </div>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="bg-emerald-50 p-5 rounded-xl border border-emerald-200">
                <h4 className="font-bold text-emerald-900 mb-4 text-sm border-b border-emerald-200 pb-2">Settlement Summary / පිරිසිඳුම් සාරාංශය</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Original Principal / මුල් මුදල</span>
                    <span className="font-semibold text-slate-900">Rs. {settledLoanCert.loan.principalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Remaining Balance / ඉතිරි මුදල</span>
                    <span className="font-semibold text-slate-900">Rs. {settledLoanCert.loan.remainingBalance.toLocaleString()}</span>
                  </div>
                  {settledLoanCert.discountAmount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Approved Discount / අනුමත කළ විශේෂ සහනය</span>
                      <span className="font-semibold">Rs. {settledLoanCert.discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="border-t-2 border-emerald-300 pt-3 mt-3 flex justify-between">
                    <span className="font-bold text-emerald-900">Final Settlement Amount / අවසන් පිරිසිඳුම් මුදල</span>
                    <span className="font-bold text-emerald-900 text-lg">Rs. {settledLoanCert.finalAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-4">
                <div className="text-center">
                  <div className="border-t-2 border-slate-300 pt-2 mt-8">
                    <p className="text-xs text-slate-500">Authorized Signature</p>
                    <p className="text-xs text-slate-500">අධිකාරී අත්සන</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t-2 border-slate-300 pt-2 mt-8">
                    <p className="text-xs text-slate-500">Customer Signature</p>
                    <p className="text-xs text-slate-500">පාරිභෝගික අත්සන</p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-xs text-slate-500 pt-4 border-t">
                <p>This certificate is issued as proof of loan settlement.</p>
                <p>මෙම සහතික පත්‍රය ණය පිරිසිඳුම් සාක්ෂියක් ලෙස නිකුත් කර ඇත.</p>
                <p className="mt-2">📞 011 234 5678 | 📧 info@microfinance.lk</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="bg-slate-50 p-4 rounded-b-2xl flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                🖨️ Print Certificate
              </button>
              <button
                type="button"
                onClick={() => {
                  const content = document.getElementById('certificate-content')?.innerHTML;
                  if (content) {
                    const printWindow = window.open('', '_blank');
                    if (printWindow) {
                      printWindow.document.write(`
                        <html>
                        <head>
                          <title>Settlement Certificate - ${settledLoanCert.loan.loanId}</title>
                          <style>
                            body { font-family: Arial, sans-serif; padding: 20px; }
                            .grid { display: grid; }
                            .grid-cols-2 { grid-template-columns: repeat(2, 1fr); gap: 1rem; }
                            .font-bold { font-weight: bold; }
                            .text-emerald-900 { color: #064e3b; }
                            .text-slate-900 { color: #0f172a; }
                            .text-slate-700 { color: #334155; }
                            .text-slate-600 { color: #475569; }
                            .text-slate-500 { color: #64748b; }
                            .text-amber-700 { color: #b45309; }
                            .text-xs { font-size: 0.75rem; }
                            .text-sm { font-size: 0.875rem; }
                            .text-lg { font-size: 1.125rem; }
                            .text-xl { font-size: 1.25rem; }
                            .text-2xl { font-size: 1.5rem; }
                            .mt-1 { margin-top: 0.25rem; }
                            .mt-2 { margin-top: 0.5rem; }
                            .mt-4 { margin-top: 1rem; }
                            .mt-8 { margin-top: 2rem; }
                            .mb-4 { margin-bottom: 1rem; }
                            .mb-2 { margin-bottom: 0.5rem; }
                            .p-4 { padding: 1rem; }
                            .p-5 { padding: 1.25rem; }
                            .p-6 { padding: 1.5rem; }
                            .p-8 { padding: 2rem; }
                            .pt-2 { padding-top: 0.5rem; }
                            .pt-3 { padding-top: 0.75rem; }
                            .pt-4 { padding-top: 1rem; }
                            .pb-2 { padding-bottom: 0.5rem; }
                            .pb-6 { padding-bottom: 1.5rem; }
                            .space-y-3 > * + * { margin-top: 0.75rem; }
                            .space-y-4 > * + * { margin-top: 1rem; }
                            .space-y-6 > * + * { margin-top: 1.5rem; }
                            .gap-2 { gap: 0.5rem; }
                            .gap-3 { gap: 0.75rem; }
                            .gap-4 { gap: 1rem; }
                            .gap-8 { gap: 2rem; }
                            .flex { display: flex; }
                            .flex-col { flex-direction: column; }
                            .justify-between { justify-content: space-between; }
                            .justify-center { justify-content: center; }
                            .items-center { align-items: center; }
                            .text-center { text-align: center; }
                            .leading-relaxed { line-height: 1.625; }
                            .border-b { border-bottom: 1px solid #e2e8f0; }
                            .border-b-2 { border-bottom: 2px solid #e2e8f0; }
                            .border-t { border-top: 1px solid #e2e8f0; }
                            .border-t-2 { border-top: 2px solid #e2e8f0; }
                            .border-2 { border: 2px solid #e2e8f0; }
                            .rounded-xl { border-radius: 0.75rem; }
                            .rounded-2xl { border-radius: 1rem; }
                            .bg-slate-50 { background-color: #f8fafc; }
                            .bg-sky-50 { background-color: #f0f9ff; }
                            .bg-emerald-50 { background-color: #ecfdf5; }
                            .bg-white { background-color: white; }
                            .border-slate-200 { border-color: #e2e8f0; }
                            .border-slate-300 { border-color: #cbd5e1; }
                            .border-sky-200 { border-color: #bae6fd; }
                            .border-emerald-200 { border-color: #a7f3d0; }
                            .border-emerald-300 { border-color: #6ee7b7; }
                            .border-emerald-600 { border-color: #059669; }
                          </style>
                        </head>
                        <body>${content}</body>
                        </html>
                      `);
                      printWindow.document.close();
                      printWindow.print();
                    }
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
              >
                📥 Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function AdminLoansPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <AdminLoansPageContent />
    </Suspense>
  );
}
