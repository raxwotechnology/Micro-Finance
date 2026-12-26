"use client";

import React from "react";
import { Download, Printer } from "lucide-react";
import { jsPDF } from "jspdf";
import { toast } from "sonner";

export interface ReceiptData {
  receiptNo: string;
  customerName: string;
  customerId: string;
  customerPhone: string;
  docNo: string;
  payDate: string;
  collectedBy: string;
  capitalPaid: number;
  interestPaid: number;
  diPaid: number;
  docCharge: number;
  todayPaid: number;
  loanAmount: number;
  totalPayable?: number;
  nextInstallment?: number;
  installmentsLabel?: string;
  forwardBalance: number;
  paymentMethod?: string;
  totalArrearsBefore?: number;
  totalDueToday?: number;
  remainingArrears?: number;
  isPartialArrears?: boolean;
}

function getReceiptComputed(receipt: ReceiptData) {
  const installmentPaid = Math.max(
    0,
    Math.round((receipt.todayPaid - receipt.docCharge - receipt.diPaid) * 100) / 100
  );
  const totalLoan =
    receipt.totalPayable && receipt.totalPayable > 0
      ? receipt.totalPayable
      : receipt.loanAmount;
  const totalPaidSoFar = Math.max(
    0,
    Math.round((totalLoan - receipt.forwardBalance) * 100) / 100
  );
  return { installmentPaid, totalLoan, totalPaidSoFar };
}

export async function downloadReceiptPdf(
  receipt: ReceiptData,
  printFormat: "thermal" | "a4" = "thermal"
) {
  const isThermal = printFormat === "thermal";
  const doc = isThermal
    ? new jsPDF({ unit: "mm", format: [80, 185] })
    : new jsPDF({ unit: "mm", format: "a4" });

  const { installmentPaid, totalLoan, totalPaidSoFar } = getReceiptComputed(receipt);
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = isThermal ? 4.5 : 18;
  const contentWidth = pageWidth - marginX * 2;
  let y = isThermal ? 8 : 18;

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = "/images/logo.jpg";
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
      setTimeout(resolve, 1000);
    });
    if (img.complete && img.naturalWidth > 0) {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      let logoData: string | HTMLImageElement = img;
      if (ctx) {
        ctx.filter = "grayscale(100%) contrast(115%)";
        ctx.drawImage(img, 0, 0);
        logoData = canvas.toDataURL("image/jpeg", 0.9);
      }
      const logoSize = isThermal ? 12 : 16;
      doc.addImage(logoData, "JPEG", (pageWidth - logoSize) / 2, y, logoSize, logoSize);
      y += logoSize + (isThermal ? 3 : 4);
    }
  } catch {
    // Continue without logo if image loading fails
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isThermal ? 16 : 20);
  doc.text("LAEL Investment", pageWidth / 2, y, { align: "center" });
  y += isThermal ? 6 : 7.5;
  doc.setFontSize(isThermal ? 11.5 : 13.5);
  doc.setFont("helvetica", "bold");
  doc.text("PAYMENT RECEIPT", pageWidth / 2, y, { align: "center" });
  y += isThermal ? 4.5 : 6;
  doc.setLineWidth(0.4);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += isThermal ? 6 : 8;

  const addRow = (label: string, value: string, bold = false, large = false) => {
    const baseSize = isThermal ? 11 : 13;
    const size = large ? (isThermal ? 12.5 : 14.5) : baseSize;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.text(label, marginX, y);
    doc.setFont("helvetica", "bold");
    doc.text(value, pageWidth - marginX, y, { align: "right", maxWidth: contentWidth * 0.62 });
    y += isThermal ? (large ? 6.8 : 6.2) : (large ? 8.2 : 7.6);
  };

  addRow("Receipt No:", receipt.receiptNo, true);
  addRow("Date:", receipt.payDate);
  addRow("Collector:", receipt.collectedBy || "Field Officer", true);
  addRow("Customer:", receipt.customerName);
  addRow("Loan No:", `${receipt.docNo} (${receipt.customerPhone})`);
  y += 1.5;
  doc.line(marginX, y, pageWidth - marginX, y);
  y += isThermal ? 5 : 6.5;

  if (receipt.totalDueToday && receipt.totalDueToday > 0) {
    addRow("Due Today:", `Rs. ${receipt.totalDueToday.toFixed(2)}`);
  }
  addRow("Installment:", `Rs. ${installmentPaid.toFixed(2)}`);
  if (receipt.diPaid > 0) {
    addRow("Late Interest (DI):", `Rs. ${receipt.diPaid.toFixed(2)}`);
  }
  if (receipt.docCharge > 0) {
    addRow("Doc Charge (1st Day):", `Rs. ${receipt.docCharge.toFixed(2)}`);
  }
  y += 1;
  doc.line(marginX, y, pageWidth - marginX, y);
  y += isThermal ? 5 : 6.5;
  addRow(
    receipt.isPartialArrears ? "PAID TODAY (Partial):" : "PAID TODAY:",
    `Rs. ${receipt.todayPaid.toFixed(2)}`,
    true,
    true
  );
  if (receipt.remainingArrears && receipt.remainingArrears > 0) {
    addRow("Due Balance:", `Rs. ${receipt.remainingArrears.toFixed(2)}`, true);
  }
  y += 1.5;
  doc.line(marginX, y, pageWidth - marginX, y);
  y += isThermal ? 5.5 : 7;

  const loanLabel = receipt.installmentsLabel
    ? `Rs. ${totalLoan.toLocaleString()} (${receipt.installmentsLabel})`
    : `Rs. ${totalLoan.toLocaleString()}`;
  addRow("Total Loan:", loanLabel);
  addRow("Total Paid:", `Rs. ${totalPaidSoFar.toLocaleString()}`);
  addRow("Loan Balance:", `Rs. ${receipt.forwardBalance.toLocaleString()}`, true, true);
  y += isThermal ? 3 : 5.5;
  doc.line(marginX, y, pageWidth - marginX, y);
  y += isThermal ? 5.5 : 7;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isThermal ? 9.5 : 11);
  doc.text("Help: 0719040639 | WhatsApp: 0713031236", pageWidth / 2, y, { align: "center" });
  y += isThermal ? 5 : 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isThermal ? 10.5 : 12);
  doc.text("Thank You!", pageWidth / 2, y, { align: "center" });

  doc.save(`Receipt_${receipt.receiptNo}_${printFormat}.pdf`);
  toast.success(`Downloaded Receipt_${receipt.receiptNo}_${printFormat}.pdf`);
}

export function printReceiptBill(
  receipt: ReceiptData,
  printFormat: "thermal" | "a4" = "thermal"
) {
  const isThermal = printFormat === "thermal";
  const win = window.open(
    "",
    "_blank",
    isThermal ? "width=360,height=640" : "width=850,height=900"
  );
  if (!win) {
    toast.error("Please allow popups to print the bill.");
    return;
  }

  const { installmentPaid, totalLoan, totalPaidSoFar } = getReceiptComputed(receipt);
  const logoUrl = `${window.location.origin}/images/logo.jpg`;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${receipt.receiptNo}</title>
  <style>
    @page {
      size: ${isThermal ? "80mm auto" : "A4"};
      margin: ${isThermal ? "4mm" : "15mm"};
    }
    * { box-sizing: border-box; }
    body {
      font-family: ${isThermal ? "system-ui, -apple-system, Arial, sans-serif" : "system-ui, -apple-system, sans-serif"};
      margin: 0 auto;
      padding: ${isThermal ? "4px" : "24px"};
      width: ${isThermal ? "72mm" : "100%"};
      max-width: ${isThermal ? "72mm" : "680px"};
      color: #000000;
      background: #ffffff;
      font-size: ${isThermal ? "15px" : "17px"};
      font-weight: 600;
      line-height: 1.55;
      -webkit-print-color-adjust: exact;
    }
    .header { text-align: center; border-bottom: 1.5px dashed #000000; padding-bottom: 8px; margin-bottom: 8px; }
    .logo { width: ${isThermal ? "52px" : "68px"}; height: ${isThermal ? "52px" : "68px"}; border-radius: 50%; object-fit: cover; margin: 0 auto 6px; display: block; border: 1.5px solid #000000; filter: grayscale(100%) contrast(125%); }
    .company { font-size: ${isThermal ? "20px" : "24px"}; font-weight: 900; margin: 0; color: #000000; }
    .title { font-size: ${isThermal ? "14.5px" : "16.5px"}; font-weight: 800; margin-top: 2px; letter-spacing: 0.6px; color: #000000; }
    .section { border-bottom: 1.5px dashed #000000; padding: 8px 0; }
    .row { display: flex; justify-content: space-between; gap: 8px; margin: 5px 0; }
    .row span:last-child { font-weight: 700; text-align: right; font-variant-numeric: tabular-nums; }
    .bold { font-weight: 800; }
    .total { font-size: ${isThermal ? "17.5px" : "20px"}; font-weight: 900; border-top: 1.5px solid #000000; padding-top: 7px; margin-top: 7px; }
    .footer { text-align: center; padding-top: 8px; font-size: ${isThermal ? "13px" : "14.5px"}; font-weight: 700; color: #000000; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <img src="${logoUrl}" alt="Logo" class="logo" />
    <p class="company">LAEL Investment</p>
    <p class="title">PAYMENT RECEIPT</p>
  </div>

  <div class="section">
    <div class="row"><span>Receipt No:</span><span class="bold">${receipt.receiptNo}</span></div>
    <div class="row"><span>Date:</span><span>${receipt.payDate}</span></div>
    <div class="row"><span>Collector:</span><span class="bold">${receipt.collectedBy || "Field Officer"}</span></div>
    <div class="row"><span>Customer:</span><span class="bold">${receipt.customerName}</span></div>
    <div class="row"><span>Loan No:</span><span class="bold">${receipt.docNo} (${receipt.customerPhone})</span></div>
  </div>

  <div class="section">
    ${receipt.totalDueToday && receipt.totalDueToday > 0 ? `<div class="row"><span>Due Today:</span><span>Rs. ${receipt.totalDueToday.toFixed(2)}</span></div>` : ""}
    <div class="row"><span>Installment:</span><span>Rs. ${installmentPaid.toFixed(2)}</span></div>
    ${receipt.diPaid > 0 ? `<div class="row"><span>Late Interest (DI):</span><span>Rs. ${receipt.diPaid.toFixed(2)}</span></div>` : ""}
    ${receipt.docCharge > 0 ? `<div class="row"><span>Doc Charge (1st Day):</span><span>Rs. ${receipt.docCharge.toFixed(2)}</span></div>` : ""}
    <div class="row total"><span>${receipt.isPartialArrears ? "PAID TODAY (Partial):" : "PAID TODAY:"}</span><span>Rs. ${receipt.todayPaid.toFixed(2)}</span></div>
    ${receipt.remainingArrears && receipt.remainingArrears > 0 ? `<div class="row bold"><span>Due Balance:</span><span>Rs. ${receipt.remainingArrears.toFixed(2)}</span></div>` : ""}
  </div>

  <div class="section">
    <div class="row"><span>Total Loan:</span><span>Rs. ${totalLoan.toLocaleString()}${receipt.installmentsLabel ? ` (${receipt.installmentsLabel})` : ""}</span></div>
    <div class="row"><span>Total Paid:</span><span>Rs. ${totalPaidSoFar.toLocaleString()}</span></div>
    <div class="row bold"><span>Loan Balance:</span><span>Rs. ${receipt.forwardBalance.toLocaleString()}</span></div>
  </div>

  <div class="footer">
    <div>Help: 0719040639 | WhatsApp: 0713031236</div>
    <div class="bold" style="margin-top:4px;">Thank You!</div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

interface PaymentReceiptViewProps {
  receipt: ReceiptData;
  printFormat: "thermal" | "a4";
  onPrintFormatChange: (fmt: "thermal" | "a4") => void;
  showActions?: boolean;
}

export function PaymentReceiptView({
  receipt,
  printFormat,
  onPrintFormatChange,
  showActions = true,
}: PaymentReceiptViewProps) {
  const { installmentPaid, totalLoan, totalPaidSoFar } = getReceiptComputed(receipt);

  return (
    <div className="space-y-4">
      {showActions && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-600">Paper:</span>
            <button
              type="button"
              onClick={() => onPrintFormatChange("thermal")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                printFormat === "thermal"
                  ? "bg-black text-white"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Thermal (80mm)
            </button>
            <button
              type="button"
              onClick={() => onPrintFormatChange("a4")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                printFormat === "a4"
                  ? "bg-black text-white"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              A4 Size
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadReceiptPdf(receipt, printFormat)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => printReceiptBill(receipt, printFormat)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Bill
            </button>
          </div>
        </div>
      )}

      {/* Simplified Black & White Payment Receipt / Bill */}
      <div className="rounded-2xl border-2 border-black bg-white text-black overflow-hidden text-[15px] font-medium shadow-xs max-w-md mx-auto">
        {/* Header */}
        <div className="bg-white border-b-2 border-dashed border-black px-5 py-4 text-center space-y-1">
          <div className="w-14 h-14 mx-auto rounded-full bg-white border border-black overflow-hidden">
            <img
              src="/images/logo.jpg"
              alt="LAEL Investment Logo"
              className="w-full h-full object-cover grayscale contrast-125"
            />
          </div>
          <h3 className="text-xl font-black text-black tracking-tight">
            LAEL Investment
          </h3>
          <p className="text-sm font-extrabold uppercase tracking-wider text-black">
            PAYMENT RECEIPT
          </p>
        </div>

        {/* Receipt & Customer */}
        <div className="px-5 py-3 border-b border-dashed border-black space-y-1.5">
          <div className="flex justify-between">
            <span className="text-neutral-600">Receipt No:</span>
            <span className="font-mono font-bold text-black">{receipt.receiptNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Date:</span>
            <span className="font-semibold text-black tabular-nums">{receipt.payDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Collector:</span>
            <span className="font-bold text-black">{receipt.collectedBy || "Field Officer"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Customer:</span>
            <span className="font-bold text-black">{receipt.customerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Loan No:</span>
            <span className="font-mono font-semibold text-black">
              {receipt.docNo} ({receipt.customerPhone})
            </span>
          </div>
        </div>

        {/* Section A: Today's Payment */}
        <div className="px-5 py-3 border-b border-dashed border-black space-y-1.5">
          {receipt.totalDueToday !== undefined && receipt.totalDueToday > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-700">Due Today</span>
              <span className="font-semibold text-black tabular-nums">
                Rs. {receipt.totalDueToday.toFixed(2)}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-neutral-700">Installment</span>
            <span className="font-semibold text-black tabular-nums">
              Rs. {installmentPaid.toFixed(2)}
            </span>
          </div>
          {receipt.diPaid > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-700">Late Interest (DI)</span>
              <span className="font-semibold text-black tabular-nums">
                Rs. {receipt.diPaid.toFixed(2)}
              </span>
            </div>
          )}
          {receipt.docCharge > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-700">Doc Charge (1st Day)</span>
              <span className="font-semibold text-black tabular-nums">
                Rs. {receipt.docCharge.toFixed(2)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-black">
            <span className="font-bold text-black">
              {receipt.isPartialArrears ? "PAID TODAY (Partial)" : "PAID TODAY"}
            </span>
            <span className="font-extrabold text-black text-lg tabular-nums">
              Rs. {receipt.todayPaid.toFixed(2)}
            </span>
          </div>
          {receipt.remainingArrears !== undefined && receipt.remainingArrears > 0 && (
            <div className="flex justify-between pt-1">
              <span className="font-bold text-black">Due Balance</span>
              <span className="font-bold text-black tabular-nums">
                Rs. {receipt.remainingArrears.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Section B: Overall Loan Summary */}
        <div className="px-5 py-3 border-b border-dashed border-black space-y-1.5">
          <div className="flex justify-between">
            <span className="text-neutral-700">Total Loan</span>
            <span className="font-semibold text-black tabular-nums">
              Rs. {totalLoan.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              {receipt.installmentsLabel ? ` (${receipt.installmentsLabel})` : ""}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-700">Total Paid</span>
            <span className="font-semibold text-black tabular-nums">
              Rs. {totalPaidSoFar.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold text-black">Loan Balance</span>
            <span className="font-extrabold text-black text-lg tabular-nums">
              Rs. {receipt.forwardBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 text-center text-xs text-neutral-700 space-y-0.5 bg-white">
          <p>Help: 0719040639 | WhatsApp: 0713031236</p>
          <p className="font-bold text-black">Thank You!</p>
        </div>
      </div>
    </div>
  );
}
