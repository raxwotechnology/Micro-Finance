"use client";

import React, { useState, Suspense, useEffect } from "react";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Receipt, Download, ChevronDown, ChevronUp, Search, Calendar, X, Printer } from "lucide-react";
import { loanService, Loan } from "@/lib/services/loanService";
import { PaymentReceiptView, type ReceiptData } from "@/components/PaymentReceiptView";
import jsPDF from "jspdf";
import { loanPrincipal, round2, splitCapitalAndInterest } from "@/lib/loanMath";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/customer", icon: "🏠" },
  { label: "My Loans", href: "/customer/loans", icon: "💳" },
  { label: "Payments", href: "/customer/payments", icon: "📄" },
];

function CustomerLoanDetailsPageContent() {
  const params = useParams<{ id: string }>();
  const loanId = params.id || "LN-00045";
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [printFormat, setPrintFormat] = useState<"thermal" | "a4">("thermal");
  const [loan, setLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payments, setPayments] = useState<any[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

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

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    let y = 15;

    // Header
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(5, 150, 105);
    pdf.text('LAEL Investment', pageWidth / 2, y, { align: 'center' });
    y += 6;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 116, 139);
    pdf.text('මයික්‍රෝෆයිනෑන්ස් පද්ධතිය', pageWidth / 2, y, { align: 'center' });
    y += 5;
    pdf.text('Bandarawela, Sri Lanka', pageWidth / 2, y, { align: 'center' });
    y += 4;
    pdf.text('Tel: 0719040639 | WhatsApp: 0713031236', pageWidth / 2, y, { align: 'center' });
    y += 10;

    // Line separator
    pdf.setDrawColor(5, 150, 105);
    pdf.setLineWidth(0.5);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;

    // Receipt Title
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('PAYMENT RECEIPT / ගෙවීම් බිල්පත', pageWidth / 2, y, { align: 'center' });
    y += 10;

    // Receipt Number & Date
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 116, 139);
    pdf.text('Receipt No / බිල්පත් අංකය', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment.receiptNumber || selectedPayment.id, 70, y);
    y += 6;
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 116, 139);
    pdf.text('Date / දිනය', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment.date, 70, y);
    y += 10;

    // Customer Details
    pdf.setFillColor(248, 250, 252);
    pdf.rect(20, y, pageWidth - 40, 25, 'F');
    y += 6;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('CUSTOMER DETAILS / පාරිභෝගික විස්තර', 25, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(25, y, pageWidth - 25, y);
    y += 6;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Name / නම', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(loan?.customerId?.fullName || "Customer", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('ID / අනන්‍ය අංකය', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(loan?.customerId?.customerId || "-", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Loan ID / ණය අංකය', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(loanId, 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Phone / දුරකථන', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(loan?.customerId?.phone || "-", 70, y);
    y += 12;

    // Payment Details
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('PAYMENT DETAILS / ගෙවීම් විස්තර', 20, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Principal / මුල් මුදල', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedPayment.principal || 0).toFixed(2)}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Normal Interest / සාමාන්‍ය පොලිය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedPayment.interest || 0).toFixed(2)}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Arrears Interest / පසුගිය පොලිය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Rs. 0.00', pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Penalty / විද්‍යාල ගාස්තු', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Rs. 0.00', pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Document Charges / ලේඛන ගාස්තු', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedPayment.documentChargeAmount || 0).toFixed(2)}`, pageWidth - 20, y, { align: 'right' });
    y += 8;

    // Total
    pdf.setFillColor(236, 253, 245);
    pdf.setDrawColor(167, 243, 208);
    pdf.setLineWidth(0.5);
    pdf.rect(20, y, pageWidth - 40, 10, 'FD');
    y += 6;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('TOTAL PAID / මුළු ගෙවීම', 25, y);
    pdf.setFontSize(12);
    pdf.setTextColor(4, 120, 87);
    pdf.text(`Rs. ${(selectedPayment.amount || 0).toFixed(2)}`, pageWidth - 25, y, { align: 'right' });
    y += 12;

    // Payment Method
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Payment Method / ගෙවීම් ක්‍රමය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment.method || "Cash", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Reference / ගෙවීම් අන්තර්ගතය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment.reference || "-", 70, y);
    y += 12;

    // Loan Summary
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('LOAN SUMMARY / ණය සාරාංශය', 20, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Original / මුල් ණය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${loanPrincipal(loan).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Paid / ගෙවා ඇති', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${round2((loan?.totalPayable ?? 0) - (loan?.remainingBalance ?? 0)).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Outstanding / ඉතිරි', 20, y);
    pdf.setTextColor(220, 38, 38);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${loan?.remainingBalance?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Next / ඊළඟ ගෙවීම', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${loan?.dailyInstallment?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 15;

    // Footer
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('⚠️ CUSTOMER COPY / පාරිභෝගික පිටපත', pageWidth / 2, y, { align: 'center' });
    y += 4;
    pdf.text('Please keep this receipt for your records / කරුණාකර මෙම බිල්පත ආරක්ෂිතව තබන්න', pageWidth / 2, y, { align: 'center' });
    y += 6;
    pdf.text('Need help? Contact us: 0719040639 | WhatsApp: 0713031236', pageWidth / 2, y, { align: 'center' });
    y += 4;
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(4, 120, 87);
    pdf.text('Thank You! / ස්තුතියි!', pageWidth / 2, y, { align: 'center' });

    pdf.save(`Receipt_${selectedPayment.receiptNumber || selectedPayment.id}.pdf`);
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
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-xs space-y-6">
        <h3 className="text-base font-bold text-deep-green">Loan Overview</h3>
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
                    <span>Rs. {round2(loan.totalPayable - loan.remainingBalance).toLocaleString()} paid</span>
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
                      <p className="font-bold text-slate-900 mt-1">Rs. {loanPrincipal(loan).toLocaleString()}</p>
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
                      <p className="font-bold text-slate-900 mt-1">Rs. {(loan.totalInterestAmount ?? 0).toLocaleString()}</p>
                      <p className="text-xs text-slate-500">Over {loan.durationDays} days</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total Principal Paid</p>
                      <p className="font-bold text-emerald-700 mt-1">Rs. {splitCapitalAndInterest(loan, loan.totalPayable - loan.remainingBalance).capital.toLocaleString()}</p>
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
                      <p className="font-bold text-xs">
                        {new Date(new Date(loan.createdAt).getTime() + 24 * 60 * 60 * 1000).toLocaleDateString()}
                      </p>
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
                        {new Date(new Date((loan as any).disbursementDate || loan.createdAt).getTime() + loan.durationDays * 24 * 60 * 60 * 1000).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Simple Payment History inside Loan Overview */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">🧾</span>
                      Payment History
                    </h5>
                    <span className="text-xs font-semibold text-slate-500">
                      {payments.length} Payment{payments.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  {payments.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No payments recorded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3">Receipt No</th>
                            <th className="py-2.5 px-3 text-right">Amount</th>
                            <th className="py-2.5 px-3">Method</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Bill</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {payments.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3 font-medium text-slate-800 tabular-nums">
                                {p.date}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-600">
                                {p.receiptNumber || p.id}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">
                                Rs. {Number(p.amount || 0).toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3 capitalize text-slate-600">
                                {p.paymentMethod || p.method || "Cash"}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {p.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedPayment(p);
                                    setShowReceiptModal(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-semibold"
                                >
                                  <Receipt className="w-3 h-3" />
                                  Bill
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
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
      </section>

      {/* Payment Receipt Modal (Shared Black & White Bill) */}
      {showReceiptModal && selectedPayment && loan && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Payment Receipt</h3>
                <p className="text-xs text-slate-500 font-mono">{selectedPayment.receiptNumber || selectedPayment.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <PaymentReceiptView
              receipt={{
                receiptNo: selectedPayment.receiptNumber || selectedPayment.id,
                customerName: loan?.customerId?.fullName || "Customer",
                customerId: loan?.customerId?.customerId || "-",
                customerPhone: loan?.customerId?.phone || "-",
                docNo: String(loan.loanId || loanId).replace("LN-", ""),
                payDate: selectedPayment.date || "-",
                collectedBy: selectedPayment.collectedBy || "Field Officer",
                capitalPaid: Number(selectedPayment.capitalPaid ?? selectedPayment.principal ?? 0),
                interestPaid: Number(selectedPayment.normalInterestPaid ?? selectedPayment.interest ?? 0),
                diPaid: Number(selectedPayment.lateInterestPaid ?? 0),
                docCharge: Number(selectedPayment.documentChargeAmount ?? 0),
                todayPaid: Number(selectedPayment.totalReceived ?? selectedPayment.amount ?? 0),
                loanAmount: loanPrincipal(loan),
                totalPayable: Number(loan.totalPayable || loanPrincipal(loan)),
                forwardBalance: Number(loan.remainingBalance || 0),
                paymentMethod: selectedPayment.paymentMethod || selectedPayment.method || "Cash",
              } satisfies ReceiptData}
              printFormat={printFormat}
              onPrintFormatChange={setPrintFormat}
            />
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
