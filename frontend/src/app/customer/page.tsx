"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Receipt, Download, Printer, X } from "lucide-react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getAuthHeaders } from "@/lib/api";
import jsPDF from "jspdf";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/customer", icon: "🏠" },
  { label: "My Loans", href: "/customer/loans", icon: "💳" },
  { label: "Payments", href: "/customer/payments", icon: "📄" },
];

const quickActions = [
  {
    title: "My Loans",
    desc: "View active & completed loans",
    href: "/customer/loans",
    icon: "loans",
    accent: "bg-sky-50 text-sky-700 border-sky-200/70",
  },
  {
    title: "Payment History",
    desc: "Past payments & receipts",
    href: "/customer/payments",
    icon: "file",
    accent: "bg-violet-50 text-violet-700 border-violet-200/70",
  },
];

export default function CustomerDashboardPage() {
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);

  useEffect(() => {
    async function fetchDashboardData() {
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
        const response = await fetch(`${apiUrl}/customer/dashboard?customerId=${customerId}`, {
          headers: getAuthHeaders(),
        });
        const data = await response.json();

        if (response.ok && data.stats) {
          setDashboardData(data.stats);
          setCustomer(data.stats.customer);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  const upcomingPayments = dashboardData?.upcomingPayments || [];
  const recentPayments = dashboardData?.paymentHistory || [];

  const downloadReceipt = () => {
    if (!selectedPayment) return;

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    let y = 15;

    // Header
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(5, 150, 105);
    pdf.text('N.E.R.C Investment', pageWidth / 2, y, { align: 'center' });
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
    pdf.text(selectedPayment?.loanId || "-", 70, y);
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
    pdf.text(`Rs. ${dashboardData?.totalBorrowed?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Paid / ගෙවා ඇති', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${dashboardData?.totalRepaid?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Outstanding / ඉතිරි', 20, y);
    pdf.setTextColor(220, 38, 38);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${dashboardData?.totalOutstanding?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Next / ඊළඟ ගෙවීම', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${dashboardData?.nextInstallment?.toLocaleString() || "0"}`, pageWidth - 20, y, { align: 'right' });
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
      title="Customer Portal"
      subtitle={
        dashboardData?.customer?.fullName
          ? `Welcome, ${dashboardData.customer.fullName}! · ${dashboardData.customer.customerId || ""}`
          : "Welcome to Customer Portal"
      }
      roleLabel="Customer"
      homeHref="/customer"
      bottomNavItems={customerBottomNav}
    >
      {/* Hero Balance Card */}
      <section className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 text-white p-6 mb-6 shadow-md shadow-emerald-950/15">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              CUSTOMER PORTAL
            </p>
            <h2 className="text-2xl font-extrabold mt-1 tracking-tight">
              Welcome, {customer?.fullName || "Customer"}!
            </h2>
            <p className="text-xs text-emerald-100/80 mt-2">
              TOTAL OUTSTANDING BALANCE
            </p>
            <p className="text-3xl font-extrabold mt-0.5 tabular-nums">
              {loading ? "Loading..." : `Rs. ${dashboardData?.totalOutstanding?.toLocaleString() || "0"}`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3">
              <p className="text-emerald-100/80">Active Loans</p>
              <p className="text-lg font-extrabold tabular-nums">{loading ? "-" : dashboardData?.activeLoans || "0"}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3">
              <p className="text-emerald-100/80">Next Installment</p>
              <p className="text-lg font-extrabold tabular-nums">{loading ? "-" : `Rs. ${dashboardData?.nextInstallment?.toLocaleString() || "0"}`}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3">
              <p className="text-emerald-100/80">Next Payment</p>
              <p className="text-lg font-extrabold tabular-nums">{loading ? "-" : dashboardData?.nextPaymentDate || "-"}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3">
              <p className="text-emerald-100/80">Total Repaid</p>
              <p className="text-lg font-extrabold tabular-nums">{loading ? "-" : `Rs. ${dashboardData?.totalRepaid?.toLocaleString() || "0"}`}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Action Buttons */}
      <section className="mb-8">
        <h3 className="text-base font-bold text-slate-900 mb-3 tracking-tight">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {quickActions.map((act) => (
            <Link
              key={act.title}
              href={act.href}
              className="group bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-150 flex items-center gap-3.5"
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${act.accent}`}
              >
                <AppIcon name={act.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  {act.title}
                </h4>
                <p className="text-xs text-slate-500 truncate">{act.desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* My Active Loan Summary */}
      <section
        id="active-loan"
        className="bg-white border border-slate-200/80 rounded-2xl p-5 mb-6 shadow-2xs text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Active Loan Summary
            </h3>
            <p className="text-slate-500">
              {loading ? "Loading loan information..." : dashboardData?.activeLoans > 0 ? `${dashboardData.activeLoans} Active Loan(s)` : "No active loans"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          <div>
            <span className="text-slate-500 block">Original Loan</span>
            <strong className="text-sm tabular-nums">{loading ? "-" : `Rs. ${dashboardData?.totalBorrowed?.toLocaleString() || "0"}`}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Outstanding</span>
            <strong className="text-sm tabular-nums">{loading ? "-" : `Rs. ${dashboardData?.totalOutstanding?.toLocaleString() || "0"}`}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Total Repaid</span>
            <strong className="text-sm tabular-nums">{loading ? "-" : `Rs. ${dashboardData?.totalRepaid?.toLocaleString() || "0"}`}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Frequency</span>
            <strong className="text-sm">{loading ? "-" : "Daily"}</strong>
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-1.5">
            <span className="font-semibold text-slate-700">
              Repayment Progress
            </span>
            <span className="font-bold text-emerald-700 tabular-nums">
              {loading ? "-" : dashboardData?.totalBorrowed > 0 ? `${Math.round((dashboardData.totalRepaid / dashboardData.totalBorrowed) * 100)}%` : "0%"}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
              style={{ width: loading ? "0%" : dashboardData?.totalBorrowed > 0 ? `${Math.min(100, (dashboardData.totalRepaid / dashboardData.totalBorrowed) * 100)}%` : "0%" }}
            />
          </div>
        </div>
      </section>

      {/* Upcoming Payments & Recent Payment History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div
          id="upcoming-payments"
          className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs"
        >
          <h3 className="text-base font-bold text-slate-900 mb-3">
            Upcoming Payments
          </h3>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2">#</th>
                <th className="py-2">Due Date</th>
                <th className="py-2">Amount</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {upcomingPayments.map((p: any) => (
                <tr key={p.no}>
                  <td className="py-2.5 font-bold tabular-nums">{p.no}</td>
                  <td className="py-2.5 tabular-nums">{p.dueDate}</td>
                  <td className="py-2.5 font-semibold tabular-nums">
                    {p.amount}
                  </td>
                  <td className="py-2.5 text-right">
                    <Badge tone="sky">{p.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          id="payment-history"
          className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs"
        >
          <h3 className="text-base font-bold text-slate-900 mb-3">
            Recent Payment History
          </h3>
          <div className="divide-y divide-slate-100">
            {recentPayments.map((p: any) => (
              <div
                key={p.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-slate-900 tabular-nums">{p.id}</p>
                  <p className="text-slate-500 tabular-nums">{p.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {p.amount}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPayment(p);
                      setShowReceiptModal(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-primary-green text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-deep-green transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Notifications & Profile */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Notifications & Reminders
          </h3>
          <p className="text-slate-600">
            No notifications at this time.
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            My Profile & Support
          </h3>
          <p className="text-slate-600">
            Need help? Contact MicroFinance Support:{" "}
            <strong className="tabular-nums">0719040639</strong>
          </p>
        </div>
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
                <h2 className="text-xl font-bold text-emerald-900">N.E.R.C Investment</h2>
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
                    <p className="font-semibold">{customer?.fullName || "Customer"}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">අනන්‍ය අංකය / ID</p>
                    <p className="font-semibold">{customer?.customerId || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">ණය අංකය / Loan ID</p>
                    <p className="font-semibold">{selectedPayment?.loanId || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">දුරකථන / Phone</p>
                    <p className="font-semibold">{customer?.phone || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="bg-white border-2 border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-3">ගෙවීම් විස්තර / Payment Details</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-600">මුල් මුදල / Principal</span>
                    <span className="font-semibold text-emerald-700">Rs. {(selectedPayment?.principal || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">සාමාන්‍ය පොලිය / Normal Interest</span>
                    <span className="font-semibold text-amber-700">Rs. {(selectedPayment?.interest || 0).toFixed(2)}</span>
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
                    <span className="font-semibold text-violet-700">Rs. {(selectedPayment?.documentChargeAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="border-t-2 border-slate-300 pt-2 mt-2 flex justify-between">
                    <span className="font-bold text-slate-900">මුළු ගෙවීම / TOTAL PAID</span>
                    <span className="font-bold text-emerald-900 text-lg">Rs. {(selectedPayment?.amount || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-slate-500">ගෙවීම් ක්‍රමය / Method</p>
                    <p className="font-semibold">{selectedPayment?.method || "Cash"}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">ගෙවීම් අන්තර්ගතය / Reference</p>
                    <p className="font-semibold font-mono">{selectedPayment?.reference || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Loan Summary */}
              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                <h4 className="font-bold text-emerald-900 mb-2">ණය සාරාංශය / Loan Summary</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-slate-600">මුල් ණය / Original</p>
                    <p className="font-semibold">Rs. {dashboardData?.totalBorrowed?.toLocaleString() || "0"}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">ගෙවා ඇති / Paid</p>
                    <p className="font-semibold text-emerald-700">Rs. {dashboardData?.totalRepaid?.toLocaleString() || "0"}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">ඉතිරි / Outstanding</p>
                    <p className="font-semibold text-rose-600">Rs. {dashboardData?.totalOutstanding?.toLocaleString() || "0"}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">ඊළඟ ගෙවීම / Next</p>
                    <p className="font-semibold">Rs. {dashboardData?.nextInstallment?.toLocaleString() || "0"}</p>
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
                <p className="font-semibold">📞 0719040639 | 📧 </p>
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
