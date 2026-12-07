"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Printer,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "home" },
  { label: "Customers", href: "/employee/customers", icon: "users" },
  { label: "Loans", href: "/employee/loans", icon: "loans" },
  { label: "Collect", href: "/employee/collections", icon: "collections" },
];

type CollectTab =
  | "New Collection"
  | "Today's Collections"
  | "Collection History"
  | "Payment Receipts"
  | "Pending Collections";

const TABS: CollectTab[] = [
  "New Collection",
  "Today's Collections",
  "Collection History",
  "Payment Receipts",
  "Pending Collections",
];

interface LoanOption {
  id: string;
  docNo: string;
  customerName: string;
  customerId: string;
  customerPhone: string;
  loanAmount: number;
  paidInstallments: number;
  totalInstallments: number;
  forwardBalance: number;
  capitalPerDay: number;
  interestPerDay: number;
  diPerDay: number;
  isFirstPayment: boolean;
  documentChargePercent: number;
}

const LOAN_OPTIONS: LoanOption[] = [
  {
    id: "LN-927",
    docNo: "927",
    customerName: "Kotigampola",
    customerId: "CUS-00041",
    customerPhone: "94771234567",
    loanAmount: 30000,
    paidInstallments: 2,
    totalInstallments: 60,
    forwardBalance: 29000,
    capitalPerDay: 416.67,
    interestPerDay: 83.33,
    diPerDay: 0,
    isFirstPayment: false,
    documentChargePercent: 2,
  },
  {
    id: "LN-00045",
    docNo: "045",
    customerName: "Kamal Perera",
    customerId: "CUS-00045",
    customerPhone: "94719876543",
    loanAmount: 50000,
    paidInstallments: 0,
    totalInstallments: 60,
    forwardBalance: 50000,
    capitalPerDay: 700,
    interestPerDay: 133.33,
    diPerDay: 0,
    isFirstPayment: true,
    documentChargePercent: 2,
  },
  {
    id: "LN-002",
    docNo: "002",
    customerName: "Customer B",
    customerId: "CUS-00047",
    customerPhone: "94765554321",
    loanAmount: 25000,
    paidInstallments: 14,
    totalInstallments: 50,
    forwardBalance: 18000,
    capitalPerDay: 400,
    interestPerDay: 100,
    diPerDay: 25,
    isFirstPayment: false,
    documentChargePercent: 2,
  },
];

const UPCOMING_DATES = [
  "2026-12-06",
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-12",
  "2026-12-13",
  "2026-12-14",
  "2026-12-15",
];

const todaysRows = [
  {
    paymentId: "PAY-000145",
    customer: "Kamal Perera",
    loanId: "LN-00045",
    amount: "Rs. 2,500",
    method: "Cash",
    time: "10:15 AM",
    receipt: "REC-000145",
    status: "Paid",
  },
  {
    paymentId: "PAY-000144",
    customer: "Customer B",
    loanId: "LN-002",
    amount: "Rs. 3,000",
    method: "Cash",
    time: "09:30 AM",
    receipt: "REC-000144",
    status: "Paid",
  },
  {
    paymentId: "PAY-000143",
    customer: "Customer C",
    loanId: "LN-003",
    amount: "Rs. 1,500",
    method: "Cash",
    time: "08:45 AM",
    receipt: "REC-000143",
    status: "Paid",
  },
];

const pendingRows: {
  customer: string;
  loanId: string;
  due: string;
  status: string;
  tone: BadgeTone;
}[] = [
  { customer: "Customer A", loanId: "LN-001", due: "Rs. 2,000", status: "Pending", tone: "amber" },
  { customer: "Customer B", loanId: "LN-002", due: "Rs. 1,500", status: "Overdue", tone: "rose" },
  { customer: "Customer C", loanId: "LN-003", due: "Rs. 3,000", status: "Partial", tone: "sky" },
];

export default function EmployeeCollectPaymentPage() {
  const [activeTab, setActiveTab] = useState<CollectTab>("New Collection");
  const [selectedLoanId, setSelectedLoanId] = useState(LOAN_OPTIONS[0].id);
  const [payDate, setPayDate] = useState("2026-12-06");
  const [showMoreDates, setShowMoreDates] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>(["2026-12-06"]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedReceipt, setSavedReceipt] = useState<{
    receiptNo: string;
    customerName: string;
    customerId: string;
    customerPhone: string;
    docNo: string;
    payDate: string;
    capitalPaid: number;
    interestPaid: number;
    diPaid: number;
    todayPaid: number;
    docCharge: number;
    loanAmount: number;
    installmentsLabel: string;
    forwardBalance: number;
  } | null>(null);

  const selectedLoan = useMemo(
    () => LOAN_OPTIONS.find((l) => l.id === selectedLoanId) || LOAN_OPTIONS[0],
    [selectedLoanId]
  );

  const visibleDates = showMoreDates ? UPCOMING_DATES : UPCOMING_DATES.slice(0, 1);

  const toggleDate = (date: string) => {
    setSelectedDates((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
  };

  const toggleAllVisible = () => {
    const allSelected = visibleDates.every((d) => selectedDates.includes(d));
    if (allSelected) {
      setSelectedDates([]);
    } else {
      setSelectedDates(visibleDates);
    }
  };

  const totals = useMemo(() => {
    const count = selectedDates.length;
    const totalCapital =
      Math.round(selectedLoan.capitalPerDay * count * 100) / 100;
    const totalInterest =
      Math.round(selectedLoan.interestPerDay * count * 100) / 100;
    const totalDI = Math.round(selectedLoan.diPerDay * count * 100) / 100;
    const basePayment =
      Math.round((totalCapital + totalInterest + totalDI) * 100) / 100;
    const docCharge =
      selectedLoan.isFirstPayment && count > 0
        ? Math.round(
            ((basePayment * selectedLoan.documentChargePercent) / 100) * 100
          ) / 100
        : 0;
    const totalPayment = Math.round((basePayment + docCharge) * 100) / 100;

    return {
      count,
      totalCapital,
      totalInterest,
      totalDI,
      docCharge,
      totalPayment,
    };
  }, [selectedDates, selectedLoan]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (totals.count === 0) {
      toast.error("Please select at least one installment date.");
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const newPaidCount =
        selectedLoan.paidInstallments + selectedDates.length;
      const newBalance = Math.max(
        0,
        Math.round((selectedLoan.forwardBalance - totals.totalPayment) * 100) /
          100
      );
      setSavedReceipt({
        receiptNo: `RCP-${String(Math.floor(100000 + Math.random() * 900000))}`,
        customerName: selectedLoan.customerName,
        customerId: selectedLoan.customerId,
        customerPhone: selectedLoan.customerPhone,
        docNo: selectedLoan.docNo,
        payDate,
        capitalPaid: totals.totalCapital,
        interestPaid: totals.totalInterest,
        diPaid: totals.totalDI,
        todayPaid: totals.totalPayment,
        docCharge: totals.docCharge,
        loanAmount: selectedLoan.loanAmount,
        installmentsLabel: `${newPaidCount}/${selectedLoan.totalInstallments}`,
        forwardBalance: newBalance,
      });
      setSaving(false);
      toast.success("Payment saved successfully!");
    }, 350);
  };

  const shareOnWhatsApp = () => {
    if (!savedReceipt) return;
    const text = [
      `*MICROFINANCE (PVT) LTD*`,
      `Reg No: PV-XXXXXX | Tel: 011-234-5678`,
      `*OFFICIAL PAYMENT RECEIPT*`,
      `--------------------------------`,
      `Receipt No: ${savedReceipt.receiptNo}`,
      `Date: ${savedReceipt.payDate}`,
      `Customer: ${savedReceipt.customerName} (${savedReceipt.customerId})`,
      `Loan / Doc No: ${savedReceipt.docNo}`,
      `--------------------------------`,
      `Capital: Rs. ${savedReceipt.capitalPaid.toFixed(2)}`,
      `Interest: Rs. ${savedReceipt.interestPaid.toFixed(2)}`,
      `Default Interest (DI): Rs. ${savedReceipt.diPaid.toFixed(2)}`,
      savedReceipt.docCharge > 0
        ? `Doc Charge (1st Day): Rs. ${savedReceipt.docCharge.toFixed(2)}`
        : null,
      `*TOTAL PAID TODAY: Rs. ${savedReceipt.todayPaid.toFixed(2)}*`,
      `--------------------------------`,
      `Loan Amount: Rs. ${savedReceipt.loanAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      `Installments: ${savedReceipt.installmentsLabel}`,
      `*Forward Balance: Rs. ${savedReceipt.forwardBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}*`,
      `--------------------------------`,
      `Thank you for your payment!`,
    ]
      .filter(Boolean)
      .join("\n");
    window.open(
      `https://wa.me/${savedReceipt.customerPhone}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const downloadPdfBill = () => {
    if (!savedReceipt) return;
    const doc = new jsPDF({ unit: "mm", format: [80, 175] });
    let y = 10;
    const left = 6;
    const right = 74;

    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    doc.text("MICROFINANCE (PVT) LTD", 40, y, { align: "center" });
    y += 4.5;
    doc.setFont("courier", "normal");
    doc.setFontSize(7.5);
    doc.text("Reg No: PV-XXXXXX | Tel: 011-234-5678", 40, y, { align: "center" });
    y += 4;
    doc.text("No. 12, Main Street, Colombo 03", 40, y, { align: "center" });
    y += 4;
    doc.text("----------------------------------------", 40, y, { align: "center" });
    y += 4.5;
    doc.setFont("courier", "bold");
    doc.setFontSize(9);
    doc.text("OFFICIAL PAYMENT RECEIPT", 40, y, { align: "center" });
    y += 4.5;
    doc.setFont("courier", "normal");
    doc.setFontSize(7.5);
    doc.text("----------------------------------------", 40, y, { align: "center" });
    y += 5;

    const row = (label: string, val: string, bold = false) => {
      doc.setFont("courier", bold ? "bold" : "normal");
      doc.setFontSize(8);
      doc.text(label, left, y);
      doc.text(val, right, y, { align: "right" });
      y += 4.5;
    };

    row("Receipt No:", savedReceipt.receiptNo, true);
    row("Date:", savedReceipt.payDate);
    row("Customer:", savedReceipt.customerName, true);
    row("Customer ID:", savedReceipt.customerId);
    row("Loan / Doc No:", savedReceipt.docNo, true);

    doc.setFont("courier", "normal");
    doc.text("----------------------------------------", 40, y, { align: "center" });
    y += 4.5;
    doc.setFont("courier", "bold");
    doc.text("PAYMENT BREAKDOWN", left, y);
    y += 4.5;

    row("Capital", `Rs. ${savedReceipt.capitalPaid.toFixed(2)}`);
    row("Interest", `Rs. ${savedReceipt.interestPaid.toFixed(2)}`);
    row("Default Interest (DI)", `Rs. ${savedReceipt.diPaid.toFixed(2)}`);
    if (savedReceipt.docCharge > 0) {
      row("Doc Charge (1st Day)", `Rs. ${savedReceipt.docCharge.toFixed(2)}`);
    }

    doc.setFont("courier", "normal");
    doc.text("----------------------------------------", 40, y, { align: "center" });
    y += 4.5;
    row("TOTAL PAID TODAY", `Rs. ${savedReceipt.todayPaid.toFixed(2)}`, true);
    row("Payment Method", "Cash");

    doc.setFont("courier", "normal");
    doc.text("----------------------------------------", 40, y, { align: "center" });
    y += 4.5;
    doc.setFont("courier", "bold");
    doc.text("LOAN SUMMARY", left, y);
    y += 4.5;

    row(
      "Loan Amount",
      `Rs. ${savedReceipt.loanAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`
    );
    row("Installments Paid", savedReceipt.installmentsLabel);
    row(
      "Forward Balance",
      `Rs. ${savedReceipt.forwardBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      true
    );

    doc.setFont("courier", "normal");
    doc.text("----------------------------------------", 40, y, { align: "center" });
    y += 4.5;
    doc.setFontSize(7);
    doc.text("This is a system-generated official receipt.", 40, y, {
      align: "center",
    });
    y += 8;
    doc.text("Officer: ________    Customer: ________", 40, y, {
      align: "center",
    });

    doc.save(`receipt-${savedReceipt.receiptNo}.pdf`);
    toast.success(`Downloaded receipt-${savedReceipt.receiptNo}.pdf`);
  };

  const openOfficialBill = (mode: "print" | "pdf") => {
    if (!savedReceipt) return;
    const win = window.open("", "_blank", "width=420,height=720");
    if (!win) {
      toast.error("Please allow popups to print/download the PDF bill.");
      return;
    }
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${savedReceipt.receiptNo}</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0; padding: 16px; color: #0f172a; font-size: 12px; }
    .bill { max-width: 340px; margin: 0 auto; border: 1px dashed #cbd5e1; padding: 16px; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .hr { border-top: 1px dashed #94a3b8; margin: 10px 0; }
    .row { display: flex; justify-content: space-between; margin: 4px 0; }
    .total { font-size: 14px; font-weight: 800; }
    .muted { color: #475569; font-size: 11px; }
    @media print { body { padding: 0; } .bill { border: none; max-width: 100%; } }
  </style>
</head>
<body>
  <div class="bill">
    <div class="center">
      <div class="bold" style="font-size:15px;">MICROFINANCE (PVT) LTD</div>
      <div class="muted">Reg No: PV-XXXXXX | Hotline: 011-234-5678</div>
      <div class="muted">No. 12, Main Street, Colombo 03</div>
    </div>
    <div class="hr"></div>
    <div class="center bold">OFFICIAL PAYMENT RECEIPT</div>
    <div class="center muted">නිල ගෙවීම් රිසිට්පත (ලදුපත)</div>
    <div class="hr"></div>
    <div class="row"><span>Receipt No:</span><span class="bold">${savedReceipt.receiptNo}</span></div>
    <div class="row"><span>Date:</span><span>${savedReceipt.payDate}</span></div>
    <div class="row"><span>Customer:</span><span class="bold">${savedReceipt.customerName}</span></div>
    <div class="row"><span>Customer ID:</span><span>${savedReceipt.customerId}</span></div>
    <div class="row"><span>Loan / Doc No:</span><span class="bold">${savedReceipt.docNo}</span></div>
    <div class="hr"></div>
    <div class="bold" style="margin-bottom:4px;">PAYMENT BREAKDOWN</div>
    <div class="row"><span>Capital (මූලධනය)</span><span>Rs. ${savedReceipt.capitalPaid.toFixed(2)}</span></div>
    <div class="row"><span>Interest (පොලිය)</span><span>Rs. ${savedReceipt.interestPaid.toFixed(2)}</span></div>
    <div class="row"><span>Default Interest (දඩ පොලී)</span><span>Rs. ${savedReceipt.diPaid.toFixed(2)}</span></div>
    ${savedReceipt.docCharge > 0 ? `<div class="row"><span>Doc Charge (1st Day)</span><span>Rs. ${savedReceipt.docCharge.toFixed(2)}</span></div>` : ""}
    <div class="hr"></div>
    <div class="row total"><span>TOTAL PAID TODAY</span><span>Rs. ${savedReceipt.todayPaid.toFixed(2)}</span></div>
    <div class="row"><span>Payment Method</span><span>Cash</span></div>
    <div class="hr"></div>
    <div class="bold" style="margin-bottom:4px;">LOAN SUMMARY</div>
    <div class="row"><span>Loan Amount</span><span>Rs. ${savedReceipt.loanAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span></div>
    <div class="row"><span>Installments Paid</span><span>${savedReceipt.installmentsLabel}</span></div>
    <div class="row bold"><span>Forward Balance</span><span>Rs. ${savedReceipt.forwardBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span></div>
    <div class="hr"></div>
    <div class="center muted">This is a system-generated official receipt.</div>
    <div class="center muted">මෙය පරිගණකයෙන් නිකුත් කළ නිල රිසිට්පතකි.</div>
    <div class="row muted" style="margin-top:18px;"><span>Officer: ________</span><span>Customer: ________</span></div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
    if (mode === "pdf") {
      toast.info("Select 'Save as PDF' in the print dialog to download.");
    }
  };

  return (
    <DashboardShell
      title="Collect Payment"
      subtitle="Daily collections, multi-installment entry & receipts"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "Collect Payment" },
      ]}
    >
      {/* Top Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {TABS.map((tab) => (
          <Button
            key={tab}
            variant={activeTab === tab ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </Button>
        ))}
      </div>

      {/* 1. New Collection (Bilingual Multi-Installment Flow + Paid Details) */}
      {activeTab === "New Collection" && (
        <div className="max-w-2xl mx-auto">
          {savedReceipt ? (
            /* Paid Details Receipt Screen */
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Paid Details
                  </h2>
                  <p className="text-xs text-slate-500">
                    Payment receipt & updated loan balance
                  </p>
                </div>
                <Badge tone="emerald">Saved</Badge>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Successfully saved.</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download className="w-3.5 h-3.5 text-emerald-600" />}
                  onClick={downloadPdfBill}
                >
                  Download PDF
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Printer className="w-3.5 h-3.5 text-slate-600" />}
                  onClick={() => openOfficialBill("print")}
                >
                  Print Bill
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  leftIcon={<MessageCircle className="w-3.5 h-3.5" />}
                  onClick={shareOnWhatsApp}
                >
                  WhatsApp
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setSavedReceipt(null);
                    setSelectedDates(["2026-12-06"]);
                    setNotes("");
                  }}
                >
                  New Payment
                </Button>
              </div>

              <div className="rounded-2xl border border-slate-200/80 overflow-hidden text-xs">
                <div className="bg-emerald-50/90 border-b border-emerald-200/60 px-4 py-3 space-y-1">
                  <p className="font-bold text-emerald-950">
                    Payment by : {savedReceipt.customerName}
                  </p>
                  <p className="font-semibold text-emerald-800 tabular-nums">
                    Loan Number : {savedReceipt.docNo}
                  </p>
                </div>
                <div className="divide-y divide-slate-100 bg-white">
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-slate-500">Date</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {savedReceipt.payDate}
                    </span>
                  </div>
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-slate-500">Today Paid</span>
                    <span className="font-extrabold text-emerald-700 tabular-nums">
                      Rs. {savedReceipt.todayPaid.toFixed(2)}
                    </span>
                  </div>
                  {savedReceipt.docCharge > 0 && (
                    <div className="flex justify-between px-4 py-3">
                      <span className="text-slate-500">
                        Document Charge (1st Day)
                      </span>
                      <span className="font-semibold text-amber-700 tabular-nums">
                        Rs. {savedReceipt.docCharge.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-slate-500">Loan Amount</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      Rs.{" "}
                      {savedReceipt.loanAmount.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-slate-500">Total Installments</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {savedReceipt.installmentsLabel}
                    </span>
                  </div>
                  <div className="flex justify-between px-4 py-3 bg-slate-50/70">
                    <span className="font-semibold text-slate-700">
                      Forward Balance
                    </span>
                    <span className="font-extrabold text-slate-900 tabular-nums">
                      Rs.{" "}
                      {savedReceipt.forwardBalance.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* New Payment Form */
            <form
              onSubmit={handleSave}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  New Payment
                </h2>
                <Badge tone="amber">
                  <Clock className="w-3 h-3" />
                  7:00 AM – 7:00 PM
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Document No / ණය අංකය
                  </label>
                  <select
                    value={selectedLoanId}
                    onChange={(e) => {
                      setSelectedLoanId(e.target.value);
                      setSelectedDates(["2026-12-06"]);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    {LOAN_OPTIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.docNo} · {l.customerName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Pay Date / ගෙවීම් දිනය
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Installment Checkboxes Table */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                        <th className="py-2.5 px-3 w-10">
                          <input
                            type="checkbox"
                            checked={
                              visibleDates.length > 0 &&
                              visibleDates.every((d) =>
                                selectedDates.includes(d)
                              )
                            }
                            onChange={toggleAllVisible}
                            aria-label="Select all visible installments"
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                        </th>
                        <th className="py-2.5 px-2">Date</th>
                        <th className="py-2.5 px-2 text-right">Capital</th>
                        <th className="py-2.5 px-2 text-right">Interest</th>
                        <th className="py-2.5 px-2 text-right">Total</th>
                        <th className="py-2.5 px-3 text-right">DI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleDates.map((date) => {
                        const checked = selectedDates.includes(date);
                        const rowTotal =
                          selectedLoan.capitalPerDay +
                          selectedLoan.interestPerDay;
                        return (
                          <tr
                            key={date}
                            onClick={() => toggleDate(date)}
                            className={`cursor-pointer transition-colors ${
                              checked
                                ? "bg-emerald-50/50"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <td
                              className="py-2.5 px-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDate(date)}
                                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                            </td>
                            <td className="py-2.5 px-2 font-semibold text-slate-800 tabular-nums">
                              {date}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-700 tabular-nums">
                              {selectedLoan.capitalPerDay.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-700 tabular-nums">
                              {selectedLoan.interestPerDay.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-slate-900 tabular-nums">
                              {rowTotal.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums">
                              {selectedLoan.diPerDay.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="p-2.5 bg-slate-50/70 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowMoreDates((v) => !v)}
                    rightIcon={
                      showMoreDates ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {showMoreDates ? "Show Less" : "Add More"}
                  </Button>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Total Capital
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {totals.totalCapital.toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Total Interest
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {totals.totalInterest.toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Total DI / දඩ පොලී
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {totals.totalDI.toFixed(2)}
                  </span>
                </div>
                {selectedLoan.isFirstPayment && (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80">
                    <span className="text-[11px] font-semibold text-amber-800 block">
                      Doc Charge (1st Day / පළමු දිනය)
                    </span>
                    <span className="text-sm font-bold text-amber-900 tabular-nums">
                      {totals.docCharge.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="sm:col-span-2 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex items-center justify-between">
                  <span className="font-bold text-emerald-900">
                    Total Payment
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                    Rs. {totals.totalPayment.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional collection note..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={saving}
                  leftIcon={<Save className="w-4 h-4" />}
                  className="w-full sm:w-auto"
                >
                  Save / සුරකින්න
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 2. Today's Collections */}
      {activeTab === "Today's Collections" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Payment ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Loan</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {todaysRows.map((r) => (
                <tr key={r.paymentId} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-bold text-emerald-700 tabular-nums">
                    {r.paymentId}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {r.customer}
                  </td>
                  <td className="py-3 px-4 tabular-nums">{r.loanId}</td>
                  <td className="py-3 px-4 font-bold text-emerald-700 tabular-nums">
                    {r.amount}
                  </td>
                  <td className="py-3 px-4 text-slate-500 tabular-nums">
                    {r.time}
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone="emerald">{r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Collection History */}
      {activeTab === "Collection History" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Recent Collection History
          </h3>
          {todaysRows.map((r) => (
            <div
              key={r.paymentId}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {r.customer} · {r.loanId}
                </p>
                <p className="text-slate-500 tabular-nums">
                  {r.paymentId} · {r.time}
                </p>
              </div>
              <span className="font-bold text-emerald-700 tabular-nums">
                {r.amount}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 4. Payment Receipts */}
      {activeTab === "Payment Receipts" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Payment Receipts
          </h3>
          {todaysRows.map((r) => (
            <div
              key={r.receipt}
              className="p-3.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-emerald-600" />
                <div>
                  <p className="font-bold text-slate-900 tabular-nums">
                    {r.receipt}
                  </p>
                  <p className="text-slate-500">
                    {r.customer} · {r.amount}
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="xs"
                leftIcon={<Printer className="w-3.5 h-3.5" />}
                onClick={() => window.print()}
              >
                Print
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* 5. Pending Collections */}
      {activeTab === "Pending Collections" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Pending & Overdue Dues
          </h3>
          {pendingRows.map((p) => (
            <div
              key={p.loanId}
              className="p-3.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {p.customer} · {p.loanId}
                </p>
                <p className="text-slate-500 tabular-nums">Due: {p.due}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={p.tone}>{p.status}</Badge>
                <Button
                  variant="soft"
                  size="xs"
                  onClick={() => setActiveTab("New Collection")}
                >
                  Collect
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
