"use client";

import React, { useState, useEffect, Suspense, useRef } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { toSLDate } from "@/lib/dates";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/modules/finance-management", icon: "bank" },
  { label: "Settings", href: "/admin/modules/system-management", icon: "settings" },
];

function DisbursementPageContent() {
  const dropdownRef = useRef<any>(null);
  const [selectedLoan, setSelectedLoan] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [disbursementDate, setDisbursementDate] = useState("");
  const [disbursing, setDisbursing] = useState(false);
  const [disbursementAmount, setDisbursementAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [disbursedLoan, setDisbursedLoan] = useState<any>(null);
  const [pendingLoans, setPendingLoans] = useState<any[]>([]);
  const [loadingLoans, setLoadingLoans] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank">("cash");
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedBankAccount, setSelectedBankAccount] = useState("");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  // Fetch pending loans on mount
  useEffect(() => {
    setDisbursementDate(toSLDate());
    async function fetchPendingLoans() {
      setLoadingLoans(true);
      try {
        const response = await fetch(`${apiUrl}/loans?status=approved,pending`, {
          headers: getAuthHeaders(),
        });
        const data = await response.json();
        if (response.ok && data.loans) {
          const formattedLoans = data.loans.map((loan: any) => ({
            id: loan._id,
            loanId: loan.loanId,
            customer: loan.customerId?.fullName || "Unknown",
            amount: loan.approvedAmount || loan.principalAmount,
            status: loan.status,
          }));
          // Approved loans first: they are the ones waiting to be paid out
          formattedLoans.sort(
            (a: any, b: any) =>
              Number(b.status === "approved") - Number(a.status === "approved")
          );
          setPendingLoans(formattedLoans);
          const wanted = new URLSearchParams(window.location.search).get("loanId");
          const match = formattedLoans.find((l: any) => l.id === wanted);
          if (match) {
            setSelectedLoan(match.id);
            setDisbursementAmount(String(match.amount));
            setSearchTerm(`${match.loanId} - ${match.customer}`);
          }
        }
      } catch (error) {
        console.error("Failed to fetch pending loans:", error);
      } finally {
        setLoadingLoans(false);
      }
    }
    fetchPendingLoans();
    fetch(`${apiUrl}/bank-accounts`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => setBankAccounts((d.accounts || d.bankAccounts || []).filter((a: any) => a.status === "active")))
      .catch(() => {});
  }, []);

  // Generate receipt number on load
  useEffect(() => {
    const today = new Date();
    const dateStr = toSLDate(today).replace(/-/g, "");
    const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
    setReceiptNumber(`DISB-${dateStr}-${randomStr}`);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle loan selection
  const handleLoanChange = (loanId: string) => {
    setSelectedLoan(loanId);
    const loan = pendingLoans.find(l => l.id === loanId);
    if (loan) {
      setDisbursementAmount(loan.amount.toString());
      setSearchTerm(`${loan.loanId} - ${loan.customer}`);
    }
    setShowDropdown(false);
  };

  // Filter loans based on search term and pending status
  const filteredLoans = pendingLoans.filter(loan =>
    loan.loanId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.customer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDisbursement = async () => {
    // Validation
    if (!selectedLoan) {
      alert("Please select a loan");
      return;
    }
    if (!disbursementDate) {
      alert("Please select a disbursement date");
      return;
    }
    if (!disbursementAmount || parseFloat(disbursementAmount) <= 0) {
      alert("Please enter a valid disbursement amount");
      return;
    }

    if (paymentMethod === "bank" && !selectedBankAccount) {
      alert("Please select a bank account");
      return;
    }

    setDisbursing(true);
    try {
      // Call API for real data
      const response = await fetch(`${apiUrl}/loans/disburse`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          loanId: selectedLoan,
          disbursementDate,
          disbursementAmount: parseFloat(disbursementAmount),
          paymentMethod,
          bankAccountId: paymentMethod === "bank" ? selectedBankAccount : undefined,
          notes,
          receiptNumber,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const loan = pendingLoans.find(l => l.id === selectedLoan);
        setDisbursedLoan({ ...loan, ...data.loan });
        setShowReceipt(true);
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || "Failed to disburse loan. Please try again.");
      }
    } catch (err) {
      alert("Failed to disburse loan. Please try again.");
    } finally {
      setDisbursing(false);
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById("receipt-content");
    if (printContent) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Disbursement Receipt - ${receiptNumber}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #10b981; padding-bottom: 20px; margin-bottom: 20px; }
                .title { font-size: 24px; font-weight: bold; color: #10b981; }
                .receipt-number { font-size: 14px; color: #666; margin-top: 10px; }
                .section { margin-bottom: 20px; }
                .section-title { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 10px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
                .row { display: flex; justify-content: space-between; margin-bottom: 8px; }
                .label { color: #666; }
                .value { font-weight: bold; color: #333; }
                .amount { font-size: 20px; font-weight: bold; color: #10b981; }
                .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
                .success { background: #d1fae5; color: #065f46; padding: 10px; text-align: center; border-radius: 8px; margin-bottom: 20px; }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const handleDownloadPDF = () => {
    const printContent = document.getElementById("receipt-content");
    if (printContent) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Disbursement Receipt - ${receiptNumber}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #10b981; padding-bottom: 20px; margin-bottom: 20px; }
                .title { font-size: 24px; font-weight: bold; color: #10b981; }
                .receipt-number { font-size: 14px; color: #666; margin-top: 10px; }
                .section { margin-bottom: 20px; }
                .section-title { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 10px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
                .row { display: flex; justify-content: space-between; margin-bottom: 8px; }
                .label { color: #666; }
                .value { font-weight: bold; color: #333; }
                .amount { font-size: 20px; font-weight: bold; color: #10b981; }
                .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
                .success { background: #d1fae5; color: #065f46; padding: 10px; text-align: center; border-radius: 8px; margin-bottom: 20px; }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
        }, 250);
      }
    }
  };

  const handleCloseReceipt = () => {
    setShowReceipt(false);
    // Redirect to loans page with active tab selected
    window.location.href = "/admin/loans?status=active";
  };

  return (
    <DashboardShell
      title="Loan Disbursement"
      subtitle="Disburse pending loan to customer"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/loans" },
        { label: "Pending Loan Disbursement" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h5 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">💰</span>
          Pending Loan Disbursement
        </h5>
        <div className="space-y-4">
          {/* Receipt Number */}
          <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-600 font-medium">Receipt Number</p>
                <p className="text-sm font-bold text-emerald-800 mt-0.5">{receiptNumber}</p>
              </div>
              <span className="text-2xl">🧾</span>
            </div>
          </div>

          {/* Loan Selection */}
          <div className="relative" ref={dropdownRef}>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Select Loan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowDropdown(true);
                if (e.target.value === "") {
                  setSelectedLoan("");
                  setDisbursementAmount("");
                }
              }}
              onFocus={() => setShowDropdown(true)}
              placeholder="Search approved or pending loans by ID or customer name..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary-green focus:ring-2 focus:ring-light-green outline-none"
            />
            {showDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {loadingLoans ? (
                  <div className="px-3.5 py-4 text-sm text-slate-500 text-center">
                    Loading loans...
                  </div>
                ) : filteredLoans.length > 0 ? (
                  filteredLoans.map((loan) => (
                    <div
                      key={loan.id}
                      onClick={() => handleLoanChange(loan.id)}
                      className="px-3.5 py-2 hover:bg-slate-50 cursor-pointer text-sm border-b border-slate-100 last:border-b-0"
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-slate-900">{loan.loanId}</div>
                        <span
                          className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            loan.status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {loan.status === "approved" ? "Approved" : "Pending"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{loan.customer}</div>
                      <div className="text-xs text-primary-green font-semibold">Rs. {loan.amount.toLocaleString()}</div>
                    </div>
                  ))
                ) : (
                  <div className="px-3.5 py-4 text-sm text-slate-500 text-center">
                    No loans waiting for disbursement
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Disbursement Date */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Disbursement Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={disbursementDate}
              onChange={(e) => setDisbursementDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary-green focus:ring-2 focus:ring-light-green outline-none"
            />
          </div>

          {/* Disbursement Amount */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Disbursement Amount (LKR) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-medium">Rs.</span>
              <input
                type="number"
                value={disbursementAmount}
                onChange={(e) => setDisbursementAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary-green focus:ring-2 focus:ring-light-green outline-none"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Method <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`py-2 px-3.5 rounded-xl border text-sm font-medium transition-colors ${
                  paymentMethod === "cash"
                    ? "bg-primary-green text-white border-primary-green"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("bank")}
                className={`py-2 px-3.5 rounded-xl border text-sm font-medium transition-colors ${
                  paymentMethod === "bank"
                    ? "bg-primary-green text-white border-primary-green"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Bank Transfer
              </button>
            </div>
          </div>

          {paymentMethod === "bank" && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Bank Account <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedBankAccount}
                onChange={(e) => setSelectedBankAccount(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary-green focus:ring-2 focus:ring-light-green outline-none bg-white"
              >
                <option value="">-- Select Bank Account --</option>
                {bankAccounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountName} ({acc.accountNumber}) - Rs. {Number(acc.currentBalance || 0).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional notes..."
              rows={3}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary-green focus:ring-2 focus:ring-light-green outline-none resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleDisbursement}
              disabled={disbursing}
              className="flex-1 py-3 rounded-xl bg-primary-green hover:bg-deep-green text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {disbursing ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Disbursing...
                </>
              ) : (
                <>
                  <span>✅</span>
                  Disburse Loan
                </>
              )}
            </button>
            <Link
              href="/admin/loans"
              className="px-6 py-3 rounded-xl bg-white border border-slate-200 hover:border-primary-green hover:text-primary-green text-slate-700 text-sm font-semibold transition-colors"
            >
              Cancel
            </Link>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      {showReceipt && disbursedLoan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div id="receipt-content" className="p-6">
              {/* Header */}
              <div className="text-center border-b-2 border-emerald-500 pb-4 mb-4">
                <h2 className="text-2xl font-bold text-emerald-600">PENDING LOAN DISBURSEMENT RECEIPT</h2>
                <p className="text-sm text-slate-500 mt-2">Receipt Number: {receiptNumber}</p>
              </div>

              {/* Success Message */}
              <div className="bg-emerald-100 text-emerald-800 p-3 rounded-lg text-center mb-4">
                <p className="font-semibold">✅ Pending Loan Successfully Disbursed</p>
              </div>

              {/* Loan Details */}
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">Loan Details</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Loan ID:</span>
                    <span className="font-semibold text-slate-800">{disbursedLoan.loanId || disbursedLoan.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Customer Name:</span>
                    <span className="font-semibold text-slate-800">{disbursedLoan.customer}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Disbursement Date:</span>
                    <span className="font-semibold text-slate-800">{new Date(disbursementDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Amount */}
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">Disbursement Amount</h3>
                <div className="text-center py-3 bg-emerald-50 rounded-lg">
                  <p className="text-3xl font-bold text-emerald-600">Rs. {parseFloat(disbursementAmount).toLocaleString()}</p>
                  <p className="text-xs text-slate-500 mt-1">Sri Lankan Rupees</p>
                </div>
              </div>

              {/* Payment Method */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Method <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`py-2 px-3.5 rounded-xl border text-sm font-medium transition-colors ${
                  paymentMethod === "cash"
                    ? "bg-primary-green text-white border-primary-green"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("bank")}
                className={`py-2 px-3.5 rounded-xl border text-sm font-medium transition-colors ${
                  paymentMethod === "bank"
                    ? "bg-primary-green text-white border-primary-green"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Bank Transfer
              </button>
            </div>
          </div>

          {paymentMethod === "bank" && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Bank Account <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedBankAccount}
                onChange={(e) => setSelectedBankAccount(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary-green focus:ring-2 focus:ring-light-green outline-none bg-white"
              >
                <option value="">-- Select Bank Account --</option>
                {bankAccounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountName} ({acc.accountNumber}) - Rs. {Number(acc.currentBalance || 0).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Notes */}
              {notes && (
                <div className="mb-4">
                  <h3 className="text-base font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">Notes</h3>
                  <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">{notes}</p>
                </div>
              )}

              {/* Status */}
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">Status</h3>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 text-sm font-semibold bg-emerald-100 text-emerald-700 rounded-full">Active</span>
                  <span className="text-xs text-slate-500">(Loan status changed from Pending to Active)</span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center mt-6 pt-4 border-t border-slate-200">
                <p className="text-xs text-slate-500">Generated on {new Date().toLocaleString()}</p>
                <p className="text-xs text-slate-400 mt-1">Pending Loan Disbursement - LAEL Investment</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-4 border-t border-slate-200 flex gap-3">
              <button
                onClick={handlePrint}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>🖨️</span>
                Print
              </button>
              <button
                onClick={handleDownloadPDF}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>📥</span>
                Download PDF
              </button>
              <button
                onClick={handleCloseReceipt}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>✓</span>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function DisbursementPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <DisbursementPageContent />
    </Suspense>
  );
}
