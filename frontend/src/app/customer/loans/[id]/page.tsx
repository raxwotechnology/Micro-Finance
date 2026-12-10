"use client";

import React, { useState, Suspense, useEffect } from "react";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Receipt, Download, ChevronDown, ChevronUp, Search, Calendar, X, Printer } from "lucide-react";
import { loanService, Loan } from "@/lib/services/loanService";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/customer", icon: "🏠" },
  { label: "My Loans", href: "/customer/loans", icon: "💳" },
  { label: "Receipts", href: "/customer#payment-history", icon: "📄" },
];

const SECTIONS = [
  "Loan Overview",
  "Payment History",
] as const;

function CustomerLoanDetailsPageContent() {
  const params = useParams<{ id: string }>();
  const loanId = params.id || "LN-00045";
  const [activeTab, setActiveTab] = useState<(typeof SECTIONS)[number]>("Loan Overview");
  const [dateFilter, setDateFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [loan, setLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payments, setPayments] = useState<any[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    async function fetchLoan() {
      try {
        const response = await loanService.getById(loanId);
        if (response.error) {
          setError(response.error);
        } else if (response.data) {
          setLoan(response.data.loan);
        }
      } catch (err) {
        setError("Failed to fetch loan details");
      } finally {
        setLoading(false);
      }
    }

    async function fetchPayments() {
      try {
        const response = await fetch(`${apiUrl}/loans/${loanId}/payments`);
        const data = await response.json();
        if (response.ok) {
          setPayments(data.payments || []);
        }
      } catch (err) {
        console.error("Failed to fetch payments:", err);
      }
    }

    fetchLoan();
    fetchPayments();
  }, [loanId]);

  const downloadReceipt = () => {
    if (!selectedPayment) return;

    const receiptContent = `
═══════════════════════════════════════════════════════════════
          MICROFINANCE SYSTEM
          මයික්‍රෝෆයිනෑන්ස් පද්ධතිය
═══════════════════════════════════════════════════════════════
ගෙවීම් බිල්පත / PAYMENT RECEIPT
─────────────────────────────────────────────────────────────
බිල්පත් අංකය / Receipt No: ${selectedPayment.id}
දිනය / Date: ${selectedPayment.date}
─────────────────────────────────────────────────────────────
පාරිභෝගික විස්තර / CUSTOMER DETAILS
─────────────────────────────────────────────────────────────
නම / Name: Kamal Perera
අනන්‍ය අංකය / ID: CUS-00045
ණය අංකය / Loan ID: ${loanId}
දුරකථන / Phone: 077 123 4567
─────────────────────────────────────────────────────────────
ගෙවීම් විස්තර / PAYMENT DETAILS
─────────────────────────────────────────────────────────────
මුල් මුදල / Principal:           Rs. 1,800.00
සාමාන්‍ය පොලිය / Normal Interest:   Rs.  700.00
පසුගිය පොලිය / Arrears Interest:  Rs.    0.00
විද්‍යාල ගාස්තු / Penalty:          Rs.    0.00
ලේඛන ගාස්තු / Document Charges:  Rs.    0.00
─────────────────────────────────────────────────────────────
මුළු ගෙවීම / TOTAL PAID:            Rs. 2,500.00
─────────────────────────────────────────────────────────────
ගෙවීම් ක්‍රමය / Method: Cash
ගෙවීම් අන්තර්ගතය / Reference: TXN-${selectedPayment.id.replace('PAY-', '')}
─────────────────────────────────────────────────────────────
ණය සාරාංශය / LOAN SUMMARY
─────────────────────────────────────────────────────────────
මුල් ණය / Original:      Rs. 50,000
ගෙවා ඇති / Paid:         Rs. 25,000
ඉතිරි / Outstanding:     Rs. 25,000
ඊළඟ ගෙවීම / Next:        Rs.  2,500
─────────────────────────────────────────────────────────────
⚠️ පාරිභෝගික පිටපත / CUSTOMER COPY
කරුණාකර මෙම බිල්පත ආරක්ෂිතව තබන්න
─────────────────────────────────────────────────────────────
ගැටළු ඇත්නම් අප අමතන්න / Need help? Contact us:
📞 011 234 5678 | 📧 info@microfinance.lk
─────────────────────────────────────────────────────────────
ස්තුතියි! / Thank You!
═══════════════════════════════════════════════════════════════
`;

    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Receipt_${selectedPayment.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };



  return (
    <DashboardShell
      title={`Loan Details · ${loanId}`}
      subtitle="Personal Loan · Active (Read-Only)"
      roleLabel="Customer"
      homeHref="/customer"
      bottomNavItems={customerBottomNav}
      showBack
      breadcrumbs={[
        { label: "Customer Portal", href: "/customer" },
        { label: "My Loans", href: "/customer/loans" },
        { label: loanId },
      ]}
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
        {SECTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setActiveTab(sec)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
              activeTab === sec
                ? "bg-deep-green text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {sec}
          </button>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-xs space-y-6">
        <h3 className="text-base font-bold text-deep-green">{activeTab}</h3>
        {activeTab === "Loan Overview" && (
          <div className="space-y-6">
            {loading ? (
              <div className="py-8 text-center text-slate-500">Loading loan details...</div>
            ) : error ? (
              <div className="py-8 text-center text-rose-600">{error}</div>
            ) : loan ? (
              <>
                {/* Loan Summary Card */}
                <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 text-white rounded-2xl p-5 shadow-md">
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
                      <p className="text-slate-500">Remaining Balance</p>
                      <p className="font-bold text-slate-900 mt-1">Rs. {loan.remainingBalance.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <span className="text-amber-600">📄</span>
                      <div className="flex-1">
                        <p className="font-semibold text-amber-800">Document Charges</p>
                        <p className="text-xs text-amber-700">{loan.documentChargePercent}% - {loan.documentChargePaid ? "Paid" : "Pending"}</p>
                      </div>
                      <p className="font-bold text-amber-800">{loan.documentChargePercent}%</p>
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
                      <p className="font-bold text-slate-900 mt-1">{new Date(loan.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total Payable</p>
                      <p className="font-bold text-slate-900 mt-1">Rs. {loan.totalPayable.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                {/* Payment Status Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center">📅</span>
                    Payment Information
                  </h5>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-slate-500">Next Payment Due</p>
                      <p className="font-bold text-slate-900 mt-1">Rs. {loan.dailyInstallment.toLocaleString()}</p>
                      <p className="text-xs text-amber-600 font-semibold">Daily</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total Interest</p>
                      <p className="font-bold text-slate-900 mt-1">Rs. {(loan.totalPayable - loan.principalAmount).toLocaleString()}</p>
                      <p className="text-xs text-slate-500">Over {loan.durationDays} days</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total Principal Paid</p>
                      <p className="font-bold text-emerald-700 mt-1">Rs. {(loan.principalAmount - (loan.remainingBalance - (loan.totalPayable - loan.principalAmount))).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Status</p>
                      <p className="font-bold text-slate-900 mt-1 capitalize">{loan.status}</p>
                    </div>
                  </div>
                </div>

                {/* Important Dates Timeline */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">📈</span>
                    Loan Timeline
                  </h5>
                  <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
                    <div className="flex flex-col items-center min-w-[100px]">
                      <div className="w-3 h-3 rounded-full bg-emerald-500 mb-2"></div>
                      <p className="text-[10px] text-slate-500">Disbursement</p>
                      <p className="font-bold text-xs">{new Date(loan.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-slate-200"></div>
                    <div className="flex flex-col items-center min-w-[100px]">
                      <div className="w-3 h-3 rounded-full bg-slate-300 mb-2"></div>
                      <p className="text-[10px] text-slate-500">First Payment</p>
                      <p className="font-bold text-xs">-</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-slate-200"></div>
                    <div className="flex flex-col items-center min-w-[100px]">
                      <div className="w-4 h-4 rounded-full bg-slate-400 ring-4 ring-slate-100 mb-2"></div>
                      <p className="text-[10px] text-slate-700 font-semibold">Today</p>
                      <p className="font-bold text-xs">{new Date().toLocaleDateString()}</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-slate-200"></div>
                    <div className="flex flex-col items-center min-w-[100px]">
                      <div className="w-3 h-3 rounded-full bg-slate-300 mb-2"></div>
                      <p className="text-[10px] text-slate-500">Maturity</p>
                      <p className="font-bold text-xs">
                        {new Date(new Date(loan.createdAt).getTime() + loan.durationDays * 24 * 60 * 60 * 1000).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-primary-green text-slate-700 text-xs font-semibold flex items-center gap-2"
                  >
                    📞 Contact Support
                  </button>
                </div>
              </>
            ) : null}
          </div>
        )}
        {activeTab === "Payment History" && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 rounded-2xl p-4">
                <p className="text-xs text-emerald-700 font-medium">Total Payments</p>
                <p className="text-2xl font-extrabold text-emerald-800 mt-1">-</p>
              </div>
              <div className="bg-gradient-to-br from-sky-50 to-sky-100 border border-sky-200 rounded-2xl p-4">
                <p className="text-xs text-sky-700 font-medium">Total Paid</p>
                <p className="text-2xl font-extrabold text-sky-800 mt-1">-</p>
              </div>
              <div className="bg-gradient-to-br from-violet-50 to-violet-100 border border-violet-200 rounded-2xl p-4">
                <p className="text-xs text-violet-700 font-medium">Last Payment</p>
                <p className="text-lg font-extrabold text-violet-800 mt-1">-</p>
                <p className="text-xs text-violet-600">-</p>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-2xl p-4">
                <p className="text-xs text-amber-700 font-medium">Next Due</p>
                <p className="text-lg font-extrabold text-amber-800 mt-1">-</p>
                <p className="text-xs text-amber-600">-</p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  {["all", "7days", "30days", "3months"].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setDateFilter(filter)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        dateFilter === filter
                          ? "bg-primary-green text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {filter === "all" ? "All Time" : filter === "7days" ? "Last 7 Days" : filter === "30days" ? "Last 30 Days" : "Last 3 Months"}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by Payment ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-primary-green"
                  />
                </div>
              </div>
            </div>

            {/* Payment History Table */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="p-4 font-bold text-slate-700 uppercase tracking-wider">Date</th>
                      <th className="p-4 font-bold text-slate-700 uppercase tracking-wider">Payment ID</th>
                      <th className="p-4 font-bold text-slate-700 uppercase tracking-wider">Amount</th>
                      <th className="p-4 font-bold text-slate-700 uppercase tracking-wider">Status</th>
                      <th className="p-4 font-bold text-slate-700 uppercase tracking-wider">Reference</th>
                      <th className="p-4 font-bold text-slate-700 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.length > 0 ? payments.map((payment) => (
                      <React.Fragment key={payment.id}>
                        <tr
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                          onClick={() => setExpandedRow(expandedRow === payment.id ? null : payment.id)}
                        >
                          <td className="p-4 font-semibold text-slate-900">{payment.date}</td>
                          <td className="p-4 font-mono text-slate-600">{payment.id}</td>
                          <td className="p-4 font-bold text-emerald-700">Rs. {payment.amount.toLocaleString()}</td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              {payment.status}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-slate-500 text-xs">{payment.reference}</td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedRow(expandedRow === payment.id ? null : payment.id);
                              }}
                              className="text-slate-400 hover:text-primary-green transition-colors"
                            >
                              {expandedRow === payment.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </button>
                          </td>
                        </tr>
                        {expandedRow === payment.id && (
                          <tr className="bg-slate-50/50">
                            <td colSpan={6} className="p-4">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                                <div className="bg-white rounded-xl p-3 border border-slate-200">
                                  <p className="text-slate-500 mb-1">Collected By</p>
                                  <p className="font-semibold text-slate-900">{payment.collectedBy}</p>
                                </div>
                                <div className="bg-white rounded-xl p-3 border border-slate-200">
                                  <p className="text-slate-500 mb-1">Payment Method</p>
                                  <p className="font-semibold text-slate-900">{payment.method}</p>
                                </div>
                                <div className="bg-white rounded-xl p-3 border border-slate-200">
                                  <p className="text-slate-500 mb-1">Transaction Reference</p>
                                  <p className="font-mono font-semibold text-slate-900">{payment.reference}</p>
                                </div>
                              </div>
                              <div className="mt-3 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedPayment(payment);
                                    setShowReceiptModal(true);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-primary-green text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-deep-green transition-colors"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                  View Receipt
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedPayment(payment);
                                    setShowReceiptModal(true);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:border-primary-green transition-colors"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  Download
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    )) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">No payment history available</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="lg:hidden space-y-3">
              {payments.length > 0 ? payments.map((payment) => (
                <div key={payment.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-mono text-xs text-slate-500">{payment.id}</p>
                      <p className="font-semibold text-slate-900 mt-0.5">{payment.date}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      {payment.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Amount</p>
                    <p className="font-bold text-emerald-700 text-lg">Rs. {payment.amount.toLocaleString()}</p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPayment(payment);
                        setShowReceiptModal(true);
                      }}
                      className="flex-1 px-3 py-2 rounded-lg bg-primary-green text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPayment(payment);
                        setShowReceiptModal(true);
                      }}
                      className="flex-1 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              )) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm text-center text-slate-500">
                  No payment history available
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold flex items-center gap-2"
              >
                🖨️ Print History
              </button>
              <button
                type="button"
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-primary-green text-slate-700 text-xs font-semibold flex items-center gap-2"
              >
                📥 Download CSV
              </button>
            </div>
          </div>
        )}
        {activeTab !== "Loan Overview" && activeTab !== "Payment History" && (
          <p className="text-slate-600">
            Showing <strong>{activeTab}</strong> for <strong>{loanId}</strong> (Read-only customer view).
          </p>
        )}
      </section>

      {/* Payment Receipt Modal */}
      {showReceiptModal && selectedPayment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-950 to-emerald-800 text-white p-4 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">ගෙවීම් බිල්පත / Payment Receipt</h3>
                  <p className="text-xs text-emerald-200">{selectedPayment.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(false)}
                  className="text-white hover:text-emerald-200"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Receipt Content */}
            <div className="p-6 space-y-4 text-xs">
              {/* Company Header */}
              <div className="text-center border-b-2 border-emerald-600 pb-4">
                <h2 className="text-xl font-bold text-emerald-900">MICROFINANCE SYSTEM</h2>
                <p className="text-slate-600">මයික්‍රෝෆයිනෑන්ස් පද්ධතිය</p>
              </div>

              {/* Receipt Number & Date */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl">
                <div>
                  <p className="text-slate-500">බිල්පත් අංකය / Receipt No</p>
                  <p className="font-bold text-slate-900">{selectedPayment.id}</p>
                </div>
                <div>
                  <p className="text-slate-500">දිනය / Date</p>
                  <p className="font-bold text-slate-900">{selectedPayment.date}</p>
                </div>
              </div>

              {/* Customer Details */}
              <div className="bg-sky-50 p-3 rounded-xl border border-sky-200">
                <h4 className="font-bold text-sky-900 mb-2">පාරිභෝගික විස්තර / Customer Details</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-slate-500">නම / Name</p>
                    <p className="font-semibold">Kamal Perera</p>
                  </div>
                  <div>
                    <p className="text-slate-500">අනන්‍ය අංකය / ID</p>
                    <p className="font-semibold">CUS-00045</p>
                  </div>
                  <div>
                    <p className="text-slate-500">ණය අංකය / Loan ID</p>
                    <p className="font-semibold">{loanId}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">දුරකථන / Phone</p>
                    <p className="font-semibold">077 123 4567</p>
                  </div>
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="bg-white border-2 border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-3">ගෙවීම් විස්තර / Payment Details</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-600">මුල් මුදල / Principal</span>
                    <span className="font-semibold text-emerald-700">Rs. 1,800.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">සාමාන්‍ය පොලිය / Normal Interest</span>
                    <span className="font-semibold text-amber-700">Rs. 700.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">පසුගිය පොලිය / Arrears Interest</span>
                    <span className="font-semibold">Rs. 0.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">විද්‍යාල ගාස්තු / Penalty</span>
                    <span className="font-semibold">Rs. 0.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">ලේඛන ගාස්තු / Document Charges</span>
                    <span className="font-semibold text-violet-700">Rs. 0.00</span>
                  </div>
                  <div className="border-t-2 border-slate-300 pt-2 mt-2 flex justify-between">
                    <span className="font-bold text-slate-900">මුළු ගෙවීම / TOTAL PAID</span>
                    <span className="font-bold text-emerald-900 text-lg">Rs. {selectedPayment.amount.toLocaleString()}.00</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-slate-500">ගෙවීම් ක්‍රමය / Method</p>
                    <p className="font-semibold">{selectedPayment.method}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">ගෙවීම් අන්තර්ගතය / Reference</p>
                    <p className="font-semibold font-mono">{selectedPayment.reference}</p>
                  </div>
                </div>
              </div>

              {/* Loan Summary */}
              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                <h4 className="font-bold text-emerald-900 mb-2">ණය සාරාංශය / Loan Summary</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-slate-600">මුල් ණය / Original</p>
                    <p className="font-semibold">Rs. 50,000</p>
                  </div>
                  <div>
                    <p className="text-slate-600">ගෙවා ඇති / Paid</p>
                    <p className="font-semibold text-emerald-700">Rs. 25,000</p>
                  </div>
                  <div>
                    <p className="text-slate-600">ඉතිරි / Outstanding</p>
                    <p className="font-semibold text-rose-600">Rs. 25,000</p>
                  </div>
                  <div>
                    <p className="text-slate-600">ඊළඟ ගෙවීම / Next</p>
                    <p className="font-semibold">Rs. 2,500</p>
                  </div>
                </div>
              </div>

              {/* Customer Copy Notice */}
              <div className="bg-slate-100 p-3 rounded-xl text-center">
                <p className="font-bold text-slate-700">⚠️ පාරිභෝගික පිටපත / CUSTOMER COPY</p>
                <p className="text-slate-600 mt-1">කරුණාකර මෙම බිල්පත ආරක්ෂිතව තබන්න</p>
                <p className="text-slate-500 text-[10px] mt-1">Please keep this receipt for your records</p>
              </div>

              {/* Contact Info */}
              <div className="text-center text-slate-600 space-y-1">
                <p>ගැටළු ඇත්නම් අප අමතන්න / Need help? Contact us:</p>
                <p className="font-semibold">📞 011 234 5678 | 📧 info@microfinance.lk</p>
                <p className="font-bold text-emerald-700 mt-2">ස්තුතියි! / Thank You!</p>
              </div>
            </div>

            {/* Modal Footer - Action Buttons */}
            <div className="bg-slate-50 p-4 rounded-b-2xl border-t border-slate-200">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Print / මුද්‍රණය
                </button>
                <button
                  type="button"
                  onClick={downloadReceipt}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-primary-green text-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function CustomerLoanDetailsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <CustomerLoanDetailsPageContent />
    </Suspense>
  );
}
