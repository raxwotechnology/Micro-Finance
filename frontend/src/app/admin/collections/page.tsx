"use client";

import React, { useMemo, useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, FileSpreadsheet, Printer, Receipt, Search, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { downloadCsv } from "@/lib/exportCsv";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const collectionBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "home" },
  { label: "Collections Hub", href: "/admin/modules/daily-collections", icon: "collections" },
  { label: "Today", href: "/admin/collections", icon: "list" },
  { label: "Schedule", href: "/admin/collections/schedule", icon: "calendar" },
  { label: "Handovers", href: "/admin/cash", icon: "handshake" },
];

type PaymentStatus = "Paid" | "Partial" | "Pending";

interface CollectionRow {
  paymentId: string;
  customerId: string;
  customerName: string;
  nic: string;
  loanId: string;
  employee: string;
  dueAmount: number;
  paidAmount: number;
  paymentTime: string;
  paymentDate: string;
  method: "Cash" | "Bank Transfer";
  status: PaymentStatus;
}

const statusTone: Record<PaymentStatus, BadgeTone> = {
  Paid: "emerald",
  Partial: "amber",
  Pending: "rose",
};

function TodaysCollectionsPageContent() {
  const searchParams = useSearchParams();
  const view = searchParams.get("view");

  const [customerQuery, setCustomerQuery] = useState("");
  const [loanQuery, setLoanQuery] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [methodFilter, setMethodFilter] = useState("All");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedReceipt, setSelectedReceipt] = useState<CollectionRow | null>(null);

  // Payment History View State
  const [historyCustomerQuery, setHistoryCustomerQuery] = useState("");
  const [searchedCustomer, setSearchedCustomer] = useState<any>(null);
  const [customerLoans, setCustomerLoans] = useState<any[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<any>(null);
  const [loanPaymentHistory, setLoanPaymentHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [customerSuggestions, setCustomerSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    fetchCollections();
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API_URL}/employees`);
      const data = await response.json();
      if (data.employees) {
        setEmployees(data.employees);
      }
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  };

  const mapCollectionToRow = (c: any): CollectionRow => {
    const collectedAt = c.collectedAt ? new Date(c.collectedAt) : null;
    const statusRaw = String(c.status || "paid").toLowerCase();
    const status: PaymentStatus =
      statusRaw === "partial"
        ? "Partial"
        : statusRaw === "paid"
          ? "Paid"
          : "Pending";

    const methodRaw = String(c.paymentMethod || "cash").toLowerCase();
    const method: "Cash" | "Bank Transfer" =
      methodRaw === "bank_transfer" || methodRaw === "online"
        ? "Bank Transfer"
        : "Cash";

    const dueAmount =
      Number(c.expectedPayment) ||
      Number(c.loanId?.dailyInstallment) ||
      Number(c.amountPaid) ||
      0;

    return {
      paymentId: c.receiptNumber || c._id || "-",
      customerId: c.customerId?.customerId || c.customerId?._id || "-",
      customerName: c.customerId?.fullName || "Unknown",
      nic: c.customerId?.nic || "-",
      loanId: c.loanId?.loanId || "-",
      employee: c.employeeId?.name || "Unassigned",
      dueAmount,
      paidAmount: Number(c.totalReceived ?? c.amountPaid ?? 0),
      paymentTime: collectedAt
        ? collectedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
        : "-",
      paymentDate: collectedAt ? collectedAt.toISOString().split("T")[0] : "-",
      method,
      status,
    };
  };

  const fetchCollections = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/collections`);
      const data = await response.json();
      if (data.collections) {
        setCollections(data.collections.map(mapCollectionToRow));
      }
    } catch (error) {
      console.error("Failed to fetch collections:", error);
      toast.error("Failed to load collections");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return collections.filter((row) => {
      if (
        customerQuery &&
        !row.customerName.toLowerCase().includes(customerQuery.toLowerCase()) &&
        !row.nic.toLowerCase().includes(customerQuery.toLowerCase())
      ) {
        return false;
      }
      if (loanQuery && !row.loanId.toLowerCase().includes(loanQuery.toLowerCase())) {
        return false;
      }
      if (employeeFilter !== "All" && row.employee !== employeeFilter) {
        return false;
      }
      if (statusFilter !== "All" && row.status !== statusFilter) {
        return false;
      }
      if (methodFilter !== "All" && row.method !== methodFilter) {
        return false;
      }
      if (selectedDate && row.paymentDate !== selectedDate) {
        return false;
      }
      return true;
    });
  }, [collections, customerQuery, loanQuery, employeeFilter, statusFilter, methodFilter, selectedDate]);

  // Payment History Functions
  const searchCustomer = async () => {
    if (!historyCustomerQuery.trim()) return;
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/customers?q=${encodeURIComponent(historyCustomerQuery)}`);
      const data = await response.json();
      if (data.customers && data.customers.length > 0) {
        setSearchedCustomer(data.customers[0]);
        await fetchCustomerLoans(data.customers[0]._id);
      } else {
        toast.error("Customer not found");
        setSearchedCustomer(null);
        setCustomerLoans([]);
      }
    } catch (error) {
      toast.error("Failed to search customer");
    } finally {
      setIsLoading(false);
    }
  };

  const selectLoan = async (loan: any) => {
    setSelectedLoan(loan);
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/collections?loanId=${loan._id}`);
      const data = await response.json();
      setLoanPaymentHistory(data.collections || []);
    } catch (error) {
      toast.error("Failed to fetch payment history");
    } finally {
      setIsLoading(false);
    }
  };

  const resetHistorySearch = () => {
    setHistoryCustomerQuery("");
    setSearchedCustomer(null);
    setCustomerLoans([]);
    setSelectedLoan(null);
    setLoanPaymentHistory([]);
    setCustomerSuggestions([]);
    setShowSuggestions(false);
  };

  const fetchCustomerSuggestions = async (query: string) => {
    if (!query.trim()) {
      setCustomerSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/customers?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      setCustomerSuggestions(data.customers || []);
      setShowSuggestions(true);
    } catch (error) {
      setCustomerSuggestions([]);
    }
  };

  const handleCustomerInputChange = (value: string) => {
    setHistoryCustomerQuery(value);
    if (value.trim()) {
      fetchCustomerSuggestions(value);
    } else {
      setCustomerSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (customer: any) => {
    setHistoryCustomerQuery(customer.fullName);
    setSearchedCustomer(customer);
    setShowSuggestions(false);
    setCustomerSuggestions([]);
    // Fetch customer loans
    fetchCustomerLoans(customer._id);
  };

  const fetchCustomerLoans = async (customerId: string) => {
    setIsLoading(true);
    try {
      const loansResponse = await fetch(`${API_URL}/loans?customerId=${customerId}`);
      const loansData = await loansResponse.json();
      setCustomerLoans(loansData.loans || []);
      setSelectedLoan(null);
      setLoanPaymentHistory([]);
    } catch (error) {
      toast.error("Failed to fetch customer loans");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrintReceipt = () => {
    const printContent = document.getElementById("receipt-content");
    if (printContent) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Payment Receipt - ${selectedReceipt?.paymentId}</title>
              <style>
                body { font-family: 'Arial', sans-serif; padding: 0; margin: 0; max-width: 400px; margin: 0 auto; }
                .bg-gradient-to-r { background: linear-gradient(to right, #059669, #047857); }
                .text-white { color: white; }
                .p-6 { padding: 24px; }
                .text-2xl { font-size: 24px; }
                .font-bold { font-weight: bold; }
                .tracking-wide { letter-spacing: 0.05em; }
                .text-emerald-100 { color: #d1fae5; }
                .text-sm { font-size: 14px; }
                .mt-1 { margin-top: 4px; }
                .mt-3 { margin-top: 12px; }
                .inline-block { display: inline-block; }
                .bg-white\\/20 { background: rgba(255,255,255,0.2); }
                .px-4 { padding-left: 16px; padding-right: 16px; }
                .py-1 { padding-top: 4px; padding-bottom: 4px; }
                .rounded-full { border-radius: 9999px; }
                .text-xs { font-size: 12px; }
                .font-semibold { font-weight: 600; }
                .p-0 { padding: 0; }
                .space-y-4 > * + * { margin-top: 16px; }
                .flex { display: flex; }
                .justify-between { justify-content: space-between; }
                .items-center { align-items: center; }
                .text-slate-500 { color: #64748b; }
                .border-b { border-bottom: 1px solid; }
                .border-dashed { border-style: dashed; }
                .border-slate-200 { border-color: #e2e8f0; }
                .pb-3 { padding-bottom: 12px; }
                .bg-slate-50 { background: #f8fafc; }
                .rounded-lg { border-radius: 8px; }
                .p-4 { padding: 16px; }
                .text-slate-400 { color: #94a3b8; }
                .uppercase { text-transform: uppercase; }
                .tracking-wider { letter-spacing: 0.1em; }
                .mb-2 { margin-bottom: 8px; }
                .text-sm { font-size: 14px; }
                .text-slate-800 { color: #1e293b; }
                .mt-1 { margin-top: 4px; }
                .border-2 { border-width: 2px; }
                .border-emerald-200 { border-color: #a7f3d0; }
                .bg-emerald-50\\/50 { background: rgba(236, 253, 245, 0.5); }
                .items-baseline { align-items: baseline; }
                .mb-2 { margin-bottom: 8px; }
                .text-2xl { font-size: 24px; }
                .text-emerald-600 { color: #059669; }
                .pt-2 { padding-top: 8px; }
                .border-t { border-top: 1px solid; }
                .text-center { text-align: center; }
                .italic { font-style: italic; }
                .grid { display: grid; }
                .grid-cols-2 { grid-template-columns: repeat(2, 1fr); }
                .gap-4 { gap: 16px; }
                .pt-4 { padding-top: 16px; }
                .mt-4 { margin-top: 16px; }
                .h-12 { height: 48px; }
                .border-slate-300 { border-color: #cbd5e1; }
                .mb-1 { margin-bottom: 4px; }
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
              <title>Payment Receipt - ${selectedReceipt?.paymentId}</title>
              <style>
                body { font-family: 'Arial', sans-serif; padding: 0; margin: 0; max-width: 400px; margin: 0 auto; }
                .bg-gradient-to-r { background: linear-gradient(to right, #059669, #047857); }
                .text-white { color: white; }
                .p-6 { padding: 24px; }
                .text-2xl { font-size: 24px; }
                .font-bold { font-weight: bold; }
                .tracking-wide { letter-spacing: 0.05em; }
                .text-emerald-100 { color: #d1fae5; }
                .text-sm { font-size: 14px; }
                .mt-1 { margin-top: 4px; }
                .mt-3 { margin-top: 12px; }
                .inline-block { display: inline-block; }
                .bg-white\\/20 { background: rgba(255,255,255,0.2); }
                .px-4 { padding-left: 16px; padding-right: 16px; }
                .py-1 { padding-top: 4px; padding-bottom: 4px; }
                .rounded-full { border-radius: 9999px; }
                .text-xs { font-size: 12px; }
                .font-semibold { font-weight: 600; }
                .p-0 { padding: 0; }
                .space-y-4 > * + * { margin-top: 16px; }
                .flex { display: flex; }
                .justify-between { justify-content: space-between; }
                .items-center { align-items: center; }
                .text-slate-500 { color: #64748b; }
                .border-b { border-bottom: 1px solid; }
                .border-dashed { border-style: dashed; }
                .border-slate-200 { border-color: #e2e8f0; }
                .pb-3 { padding-bottom: 12px; }
                .bg-slate-50 { background: #f8fafc; }
                .rounded-lg { border-radius: 8px; }
                .p-4 { padding: 16px; }
                .text-slate-400 { color: #94a3b8; }
                .uppercase { text-transform: uppercase; }
                .tracking-wider { letter-spacing: 0.1em; }
                .mb-2 { margin-bottom: 8px; }
                .text-sm { font-size: 14px; }
                .text-slate-800 { color: #1e293b; }
                .mt-1 { margin-top: 4px; }
                .border-2 { border-width: 2px; }
                .border-emerald-200 { border-color: #a7f3d0; }
                .bg-emerald-50\\/50 { background: rgba(236, 253, 245, 0.5); }
                .items-baseline { align-items: baseline; }
                .mb-2 { margin-bottom: 8px; }
                .text-2xl { font-size: 24px; }
                .text-emerald-600 { color: #059669; }
                .pt-2 { padding-top: 8px; }
                .border-t { border-top: 1px solid; }
                .text-center { text-align: center; }
                .italic { font-style: italic; }
                .grid { display: grid; }
                .grid-cols-2 { grid-template-columns: repeat(2, 1fr); }
                .gap-4 { gap: 16px; }
                .pt-4 { padding-top: 16px; }
                .mt-4 { margin-top: 16px; }
                .h-12 { height: 48px; }
                .border-slate-300 { border-color: #cbd5e1; }
                .mb-1 { margin-bottom: 4px; }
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

  return (
    <DashboardShell
      title={view === "history" ? "Payment History" : "Today's Collections"}
      subtitle={view === "history" ? "Search customer and view complete payment history" : "Monitor today's payments, receipts & collector activity"}
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={collectionBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Daily Collections", href: "/admin/modules/daily-collections" },
        { label: view === "history" ? "Payment History" : "Today's Collections" },
      ]}
    >
      {/* Payment History View */}
      {view === "history" && (
        <>
          {/* Customer Search */}
          {!searchedCustomer && (
            <section className="bg-white border border-slate-200/80 rounded-2xl p-6 mb-5 shadow-2xs">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Search Customer</h2>
              <div className="flex gap-3 relative">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    type="text"
                    value={historyCustomerQuery}
                    onChange={(e) => handleCustomerInputChange(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && searchCustomer()}
                    onFocus={() => historyCustomerQuery && setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    placeholder="Enter Customer Name, NIC, or Phone..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                  {/* Suggestions Dropdown */}
                  {showSuggestions && customerSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 max-h-60 overflow-y-auto">
                      {customerSuggestions.map((customer) => (
                        <div
                          key={customer._id}
                          onClick={() => selectSuggestion(customer)}
                          className="px-4 py-3 hover:bg-emerald-50 cursor-pointer border-b border-slate-100 last:border-b-0"
                        >
                          <p className="font-semibold text-slate-900">{customer.fullName}</p>
                          <p className="text-xs text-slate-500">
                            {customer.customerId} | {customer.nic} | {customer.phone}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  onClick={searchCustomer}
                  disabled={isLoading}
                  className="px-6"
                >
                  {isLoading ? "Searching..." : "Search"}
                </Button>
              </div>
            </section>
          )}

          {/* Customer Found - Show Loans */}
          {searchedCustomer && !selectedLoan && (
            <section className="bg-white border border-slate-200/80 rounded-2xl p-6 mb-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{searchedCustomer.fullName}</h2>
                  <p className="text-sm text-slate-500">ID: {searchedCustomer.customerId} | NIC: {searchedCustomer.nic}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                  onClick={resetHistorySearch}
                >
                  Back to Search
                </Button>
              </div>

              {customerLoans.length === 0 ? (
                <p className="text-slate-500 text-sm">No loans found for this customer.</p>
              ) : (
                <>
                  <h3 className="text-sm font-bold text-slate-700 mb-3">
                    Select a Loan to View Payment History
                  </h3>
                  <div className="space-y-3">
                    {customerLoans.map((loan) => (
                      <div
                        key={loan._id}
                        onClick={() => selectLoan(loan)}
                        className="border border-slate-200 rounded-xl p-4 hover:border-emerald-500 hover:bg-emerald-50/50 cursor-pointer transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{loan.loanId}</p>
                            <p className="text-xs text-slate-500 mt-1">
                              Principal: Rs. {loan.principalAmount?.toLocaleString()} | 
                              Status: <span className={`font-semibold ${
                                loan.status === "active" ? "text-emerald-600" :
                                loan.status === "completed" ? "text-blue-600" :
                                "text-slate-600"
                              }`}>{loan.status}</span>
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-emerald-700">
                              Rs. {loan.remainingBalance?.toLocaleString() || 0}
                            </p>
                            <p className="text-xs text-slate-500">Remaining</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {/* Loan Selected - Show Payment History */}
          {selectedLoan && (
            <section className="mb-5">
              {/* Loan Summary */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 mb-4 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<ArrowLeft className="w-4 h-4" />}
                      onClick={() => {
                        setSelectedLoan(null);
                        setLoanPaymentHistory([]);
                      }}
                      className="mb-2"
                    >
                      Back to Loans
                    </Button>
                    <h2 className="text-lg font-bold text-slate-900">{selectedLoan.loanId}</h2>
                    <p className="text-sm text-slate-500">
                      Customer: {searchedCustomer?.fullName} | 
                      Daily Installment: Rs. {selectedLoan.dailyInstallment?.toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500">Total Payable</p>
                    <p className="text-lg font-bold text-slate-900">Rs. {selectedLoan.totalPayable?.toLocaleString()}</p>
                    <p className="text-xs text-slate-500 mt-1">Remaining: Rs. {selectedLoan.remainingBalance?.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Payment History Table */}
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-4">Receipt #</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Amount Paid</th>
                        <th className="py-3.5 px-4">Doc Charge</th>
                        <th className="py-3.5 px-4">Total Received</th>
                        <th className="py-3.5 px-4">Method</th>
                        <th className="py-3.5 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {loanPaymentHistory.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-500">
                            No payment history found for this loan.
                          </td>
                        </tr>
                      ) : (
                        loanPaymentHistory.map((payment) => (
                          <tr key={payment._id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-emerald-700 tabular-nums">
                              {payment.receiptNumber}
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">
                              {new Date(payment.collectedAt).toLocaleDateString()}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900 tabular-nums">
                              Rs. {payment.amountPaid?.toLocaleString() || 0}
                            </td>
                            <td className="py-3.5 px-4 text-slate-500 tabular-nums">
                              Rs. {payment.documentChargeAmount?.toLocaleString() || 0}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-emerald-700 tabular-nums">
                              Rs. {payment.totalReceived?.toLocaleString() || 0}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 capitalize">
                              {payment.paymentMethod}
                            </td>
                            <td className="py-3.5 px-4">
                              <Badge tone={
                                payment.status === "paid" ? "emerald" :
                                payment.status === "partial" ? "amber" :
                                "rose"
                              }>
                                {payment.status}
                              </Badge>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* Today's Collections View */}
      {view !== "history" && (
        <>
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          Collection Records{" "}
          <span className="text-sm font-semibold text-slate-400 tabular-nums">
            ({filtered.length})
          </span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            onClick={() => {
              downloadCsv(
                "todays-collections.csv",
                ["Payment ID", "Customer", "NIC", "Loan ID", "Employee", "Date", "Due Amount", "Paid Amount", "Time", "Method", "Status"],
                filtered.map((r) => [
                  r.paymentId,
                  r.customerName,
                  r.nic,
                  r.loanId,
                  r.employee,
                  r.paymentDate,
                  r.dueAmount,
                  r.paidAmount,
                  r.paymentTime,
                  r.method,
                  r.status,
                ])
              );
              toast.success("Downloaded todays-collections.csv");
            }}
          >
            Export Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-3.5 h-3.5 text-slate-500" />}
            onClick={() => window.print()}
          >
            Export PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-5 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
            placeholder="Customer Name or NIC..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        />
        <input
          type="text"
          value={loanQuery}
          onChange={(e) => setLoanQuery(e.target.value)}
          placeholder="Loan ID (e.g. LN1001)..."
          className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        />
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        >
          <option value="All">Employee: All</option>
          {employees.map((emp) => (
            <option key={emp._id} value={emp.name || emp.fullName}>
              {emp.name || emp.fullName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        >
          <option value="All">Status: All</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
        </select>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        >
          <option value="All">Method: All</option>
          <option value="Cash">Cash</option>
          <option value="Bank Transfer">Bank Transfer</option>
        </select>
      </section>

      {/* Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Payment ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Loan ID</th>
                <th className="py-3.5 px-4">Employee</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Due Amount</th>
                <th className="py-3.5 px-4">Paid Amount</th>
                <th className="py-3.5 px-4">Time</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {/* Loading and empty states */}
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">Loading collections...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">No collection records found</td>
                </tr>
              ) : filtered.map((row) => (
                <tr key={row.paymentId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-emerald-700 tabular-nums">
                    {row.paymentId}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    <Link href={`/admin/customers/${row.customerId}`} className="hover:text-emerald-700 hover:underline">
                      {row.customerName}
                    </Link>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 tabular-nums">{row.loanId}</td>
                  <td className="py-3.5 px-4 text-slate-700">{row.employee}</td>
                  <td className="py-3.5 px-4 text-slate-500 tabular-nums">{row.paymentDate}</td>
                  <td className="py-3.5 px-4 tabular-nums">Rs. {row.dueAmount.toLocaleString()}</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 tabular-nums">
                    Rs. {row.paidAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 tabular-nums">{row.paymentTime}</td>
                  <td className="py-3.5 px-4">
                    <Badge tone={statusTone[row.status]}>{row.status}</Badge>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {row.status === 'Paid' && (
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="soft"
                          size="xs"
                          leftIcon={<Receipt className="w-3.5 h-3.5" />}
                          onClick={() => setSelectedReceipt(row)}
                        >
                          Receipt
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          leftIcon={<Printer className="w-3.5 h-3.5" />}
                          onClick={() => window.print()}
                        >
                          Print
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div id="receipt-content" className="p-0">
              {/* Company Header */}
              <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white p-6 text-center rounded-t-2xl">
                <h1 className="text-2xl font-bold tracking-wide">MICROFINANCE</h1>
                <p className="text-emerald-100 text-sm mt-1">Daily Collection Receipt</p>
                <div className="mt-3 inline-block bg-white/20 px-4 py-1 rounded-full">
                  <p className="text-xs font-semibold">{selectedReceipt.paymentId}</p>
                </div>
              </div>

              {/* Receipt Body */}
              <div className="p-6 space-y-4">
                {/* Date & Time */}
                <div className="flex justify-between items-center text-xs text-slate-500 border-b border-dashed border-slate-200 pb-3">
                  <span>Date: {selectedReceipt.paymentDate}</span>
                  <span>Time: {selectedReceipt.paymentTime}</span>
                </div>

                {/* Customer Info */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Customer Information</h3>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">{selectedReceipt.customerName}</p>
                    <p className="text-xs text-slate-500">ID: {selectedReceipt.customerId} | NIC: {selectedReceipt.nic}</p>
                  </div>
                </div>

                {/* Loan Info */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Loan Information</h3>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Loan ID</span>
                    <span className="font-semibold text-slate-800">{selectedReceipt.loanId}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-slate-600">Method</span>
                    <span className="font-semibold text-slate-800">{selectedReceipt.method}</span>
                  </div>
                </div>

                {/* Collector Info */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Collected By</h3>
                  <p className="text-sm font-semibold text-slate-800">{selectedReceipt.employee}</p>
                </div>

                {/* Payment Details */}
                <div className="border-2 border-emerald-200 rounded-lg p-4 bg-emerald-50/50">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-xs text-slate-500">Due Amount</span>
                    <span className="text-sm text-slate-600">Rs. {selectedReceipt.dueAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-xs text-slate-500">Paid Amount</span>
                    <span className="text-2xl font-bold text-emerald-600">Rs. {selectedReceipt.paidAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-emerald-200">
                    <span className="text-xs text-slate-500">Status</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      selectedReceipt.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' :
                      selectedReceipt.status === 'Partial' ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      {selectedReceipt.status}
                    </span>
                  </div>
                </div>

                {/* Amount in Words */}
                <div className="text-center text-xs text-slate-500 italic">
                  Amount in words: {selectedReceipt.paidAmount} Sri Lankan Rupees Only
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-4 pt-4 mt-4 border-t border-slate-200">
                  <div className="text-center">
                    <div className="h-12 border-b border-slate-300 mb-1"></div>
                    <p className="text-xs text-slate-500">Customer Signature</p>
                  </div>
                  <div className="text-center">
                    <div className="h-12 border-b border-slate-300 mb-1"></div>
                    <p className="text-xs text-slate-500">Collector Signature</p>
                  </div>
                </div>

                {/* Footer */}
                <div className="text-center pt-4 mt-4 border-t border-slate-200">
                  <p className="text-xs text-slate-400">This is a computer-generated receipt</p>
                  <p className="text-xs text-slate-400 mt-1">Microfinance Management System</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-4 border-t border-slate-200 flex gap-3 bg-slate-50 rounded-b-2xl">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>🖨️</span>
                Print
              </button>
              <button
                onClick={handleDownloadPDF}
                className="flex-1 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>📥</span>
                Download PDF
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>✓</span>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </DashboardShell>
  );
}

export default function TodaysCollectionsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <TodaysCollectionsPageContent />
    </Suspense>
  );
}
