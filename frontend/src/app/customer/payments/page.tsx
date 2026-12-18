"use client";

import React, { useMemo, useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Receipt, Download, ChevronDown, ChevronUp, Search, X, Printer } from "lucide-react";
import { PaymentReceiptView, type ReceiptData } from "@/components/PaymentReceiptView";
import jsPDF from "jspdf";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/customer", icon: "🏠" },
  { label: "My Loans", href: "/customer/loans", icon: "💳" },
  { label: "Payments", href: "/customer/payments", icon: "📄" },
];

export default function CustomerPaymentHistoryPage() {
  const [dateFilter, setDateFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [printFormat, setPrintFormat] = useState<"thermal" | "a4">("thermal");
  const [loading, setLoading] = useState(true);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);

  useEffect(() => {
    async function fetchPaymentData() {
      setLoading(true);
      try {
        const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
        if (!userStr) {
          setLoading(false);
          return;
        }

        const user = JSON.parse(userStr);
        const customerId = user.customerId;

        if (!customerId) {
          setLoading(false);
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const response = await fetch(`${apiUrl}/customer/payments?customerId=${customerId}`);
        const data = await response.json();

        if (response.ok && data.stats) {
          setPaymentData(data.stats);
          // Also fetch customer details
          const customerResponse = await fetch(`${apiUrl}/customer/dashboard?customerId=${customerId}`);
          const customerData = await customerResponse.json();
          if (customerResponse.ok && customerData.stats) {
            setCustomer(customerData.stats.customer);
          }
        }
      } catch (error) {
        console.error("Error fetching payment data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPaymentData();
  }, []);

  const payments = paymentData?.paymentHistory || [];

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
    pdf.text(selectedPayment.id, 70, y);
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
    pdf.text(customer?.fullName || "Customer", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('ID / අනන්‍ය අංකය', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(customer?.customerId || "-", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Loan ID / ණය අංකය', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment.loanId || "-", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Phone / දුරකථන', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(customer?.phone || "-", 70, y);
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
    pdf.text(`Rs. ${(selectedPayment?.principal || 0).toFixed(2)}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Normal Interest / සාමාන්‍ය පොලිය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedPayment?.interest || 0).toFixed(2)}`, pageWidth - 20, y, { align: 'right' });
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
    pdf.text(`Rs. ${(selectedPayment?.documentChargeAmount || 0).toFixed(2)}`, pageWidth - 20, y, { align: 'right' });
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
    pdf.text(`Rs. ${(selectedPayment?.amount || 0).toFixed(2)}`, pageWidth - 25, y, { align: 'right' });
    y += 12;

    // Payment Method
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Payment Method / ගෙවීම් ක්‍රමය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment?.method || "Cash", 70, y);
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Reference / ගෙවීම් අන්තර්ගතය', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedPayment?.reference || "-", 70, y);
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
    pdf.text(`Rs. ${paymentData?.totalBorrowed?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Paid / ගෙවා ඇති', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${paymentData?.totalPaid?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Outstanding / ඉතිරි', 20, y);
    pdf.setTextColor(220, 38, 38);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(paymentData?.totalBorrowed - paymentData?.totalPaid || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Next / ඊළඟ ගෙවීම', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Rs. 0', pageWidth - 20, y, { align: 'right' });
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

    pdf.save(`Receipt_${selectedPayment.id}.pdf`);
  };

  return (
    <DashboardShell
      title="Payment History"
      subtitle="View all your loan payments, breakdowns & receipts"
      roleLabel="Customer"
      homeHref="/customer"
      bottomNavItems={customerBottomNav}
      showBack
      breadcrumbs={[
        { label: "Customer Portal", href: "/customer" },
        { label: "Payment History" },
      ]}
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 rounded-2xl p-4">
          <p className="text-xs text-emerald-700 font-medium">Total Payments</p>
          <p className="text-2xl font-extrabold text-emerald-800 mt-1">{loading ? "-" : paymentData?.totalPayments || "0"}</p>
        </div>
        <div className="bg-gradient-to-br from-sky-50 to-sky-100 border border-sky-200 rounded-2xl p-4">
          <p className="text-xs text-sky-700 font-medium">Total Paid</p>
          <p className="text-2xl font-extrabold text-sky-800 mt-1">{loading ? "-" : `Rs. ${paymentData?.totalPaid?.toLocaleString() || "0"}`}</p>
        </div>
        <div className="bg-gradient-to-br from-violet-50 to-violet-100 border border-violet-200 rounded-2xl p-4">
          <p className="text-xs text-violet-700 font-medium">Last Payment</p>
          <p className="text-lg font-extrabold text-violet-800 mt-1">{loading ? "-" : paymentData?.lastPayment ? `Rs. ${paymentData.lastPayment.amount.toLocaleString()}` : "-"}</p>
          <p className="text-xs text-violet-600">{loading ? "-" : paymentData?.lastPayment?.date || "-"}</p>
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
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No payment history found.
                  </td>
                </tr>
              ) : (
                payments.map((payment: any) => (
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card Layout */}
      <div className="lg:hidden space-y-3 mt-6">
        {payments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            No payment history found.
          </div>
        ) : (
          payments.map((payment: any) => (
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
          ))
        )}
      </div>

      {/* Payment Receipt Modal (Shared Black & White Bill) */}
      {showReceiptModal && selectedPayment && (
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
                customerName: selectedPayment.customerName || customer?.fullName || "Customer",
                customerId: selectedPayment.customerId || customer?.customerId || "-",
                customerPhone: selectedPayment.customerPhone || customer?.phone || "-",
                docNo: String(selectedPayment.loanId || "-").replace("LN-", ""),
                payDate: selectedPayment.date || "-",
                collectedBy: selectedPayment.collectedBy || "Field Officer",
                capitalPaid: Number(selectedPayment.capitalPaid ?? selectedPayment.principal ?? 0),
                interestPaid: Number(selectedPayment.normalInterestPaid ?? selectedPayment.interest ?? 0),
                diPaid: Number(selectedPayment.lateInterestPaid ?? 0),
                docCharge: Number(selectedPayment.documentChargeAmount ?? 0),
                todayPaid: Number(selectedPayment.totalReceived ?? selectedPayment.amount ?? 0),
                loanAmount: Number(selectedPayment.loanAmount ?? paymentData?.totalBorrowed ?? 0),
                totalPayable: Number(selectedPayment.totalPayable ?? selectedPayment.loanAmount ?? paymentData?.totalBorrowed ?? 0),
                forwardBalance: Number(selectedPayment.forwardBalance ?? 0),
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
