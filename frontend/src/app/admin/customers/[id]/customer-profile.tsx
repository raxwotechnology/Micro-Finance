"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { X, ZoomIn, Download } from "lucide-react";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Customer Hub", href: "/admin/modules/customer-management", icon: "👥" },
  { label: "All Customers", href: "/admin/customers", icon: "📋" },
  { label: "Add Customer", href: "/admin/customers/new", icon: "➕" },
  { label: "Reports", href: "/admin/reports", icon: "📑" },
];

type UiStatus = "Active" | "Inactive" | "Suspended" | "Blacklisted";

const statusToApi: Record<UiStatus, string> = {
  Active: "active",
  Inactive: "inactive",
  Suspended: "restricted",
  Blacklisted: "blacklisted",
};

const apiToUiStatus = (value?: string): UiStatus => {
  const v = String(value || "active").toLowerCase();
  if (v === "inactive") return "Inactive";
  if (v === "restricted") return "Suspended";
  if (v === "blacklisted") return "Blacklisted";
  return "Active";
};

function toWhatsAppNumber(phone?: string) {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("94")) return digits;
  if (digits.startsWith("0")) return `94${digits.slice(1)}`;
  return digits;
}

export default function CustomerProfilePage({ customerId }: { customerId: string }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
  const [status, setStatus] = useState<UiStatus>("Active");
  const [assignedEmployee, setAssignedEmployee] = useState("Unassigned");
  const [assignedEmployeeId, setAssignedEmployeeId] = useState("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [blacklistReason, setBlacklistReason] = useState("");
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);
  const [payments, setPayments] = useState<
    {
      _id: string;
      receiptNumber: string;
      loanId?: { loanId?: string };
      amountPaid: number;
      documentChargeAmount?: number;
      totalReceived?: number;
      paymentMethod?: string;
      status: string;
      collectedAt?: string;
    }[]
  >([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [customerData, setCustomerData] = useState<any>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [imageModal, setImageModal] = useState<{ isOpen: boolean; imageUrl: string; title: string }>({
    isOpen: false,
    imageUrl: "",
    title: "",
  });
  const [financialSummary, setFinancialSummary] = useState({
    totalLoans: 0,
    activeLoans: 0,
    totalLoanAmount: 0,
    outstandingBalance: 0,
    lastPaymentDate: "-",
    lastPaymentAmount: 0,
    arrearsCount: 0,
    arrearsAmount: 0,
  });
  const [loans, setLoans] = useState<any[]>([]);

  useEffect(() => {
    setCustomerLoading(true);
    setPaymentsLoading(true);

    fetch(`${apiUrl}/customers/${customerId}`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((data) => {
        if (data.customer) {
          setCustomerData(data.customer);
          setStatus(apiToUiStatus(data.customer.accountStatus));
          if (data.customer.assignedEmployeeId?.name) {
            setAssignedEmployee(data.customer.assignedEmployeeId.name);
            setAssignedEmployeeId(data.customer.assignedEmployeeId._id || "");
          } else {
            setAssignedEmployee("Unassigned");
            setAssignedEmployeeId("");
          }
        }
        if (data.summary) {
          setFinancialSummary({
            totalLoans: data.summary.totalLoans || 0,
            activeLoans: data.summary.activeLoans || 0,
            totalLoanAmount: data.summary.totalLoanAmount || 0,
            outstandingBalance: data.summary.outstandingBalance || 0,
            lastPaymentDate: data.summary.lastPaymentDate || "-",
            lastPaymentAmount: data.summary.lastPaymentAmount || 0,
            arrearsCount: data.summary.arrearsCount || 0,
            arrearsAmount: data.summary.arrearsAmount || data.summary.totalArrears || 0,
          });
        }
        if (data.loans) {
          setLoans(data.loans);
        }
        // Use this customer's collections only — never fall back to other customers
        setPayments(Array.isArray(data.collections) ? data.collections : []);
      })
      .catch(() => {
        console.error("Failed to fetch customer data");
        toast.error("Failed to load customer profile");
        setPayments([]);
      })
      .finally(() => {
        setCustomerLoading(false);
        setPaymentsLoading(false);
      });

    fetch(`${apiUrl}/employees`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((data) => {
        if (data.employees) setEmployees(data.employees);
      })
      .catch(() => {});
  }, [customerId, apiUrl]);

  const whatsappHref = useMemo(() => {
    const number = toWhatsAppNumber(
      customerData?.whatsappNumber || customerData?.phone
    );
    if (!number) return "#";
    const name = encodeURIComponent(customerData?.fullName || "Customer");
    return `https://wa.me/${number}?text=Hello%20${name}%2C%20friendly%20reminder%20regarding%20your%20LAEL%20Investment%20installment.`;
  }, [customerData]);

  const saveStatus = async (nextStatus: UiStatus) => {
    if (!customerData?._id) {
      toast.error("Customer not loaded");
      return;
    }
    const previousStatus = status;
    setSavingStatus(true);
    setStatus(nextStatus);
    try {
      const response = await fetch(`${apiUrl}/customers`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          id: customerData._id,
          accountStatus: statusToApi[nextStatus],
          adminRemarks:
            nextStatus === "Blacklisted"
              ? blacklistReason || "Blacklisted by admin"
              : customerData.adminRemarks,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus(previousStatus);
        toast.error(data.error || "Failed to update status");
        return;
      }
      setCustomerData(data.customer);
      toast.success("Customer status updated");
    } catch (error) {
      console.error(error);
      setStatus(previousStatus);
      toast.error("Failed to update status");
    } finally {
      setSavingStatus(false);
    }
  };

  const saveAssignment = async () => {
    if (!customerData?._id) {
      toast.error("Customer not loaded");
      return;
    }
    setSavingAssign(true);
    try {
      const response = await fetch(`${apiUrl}/customers/assign`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          customerIds: [customerData._id],
          employeeId: assignedEmployeeId || null,
          remarks: "Assigned from customer profile",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Failed to assign employee");
        return;
      }
      const emp = employees.find((e) => e._id === assignedEmployeeId);
      setAssignedEmployee(emp?.name || "Unassigned");
      setShowAssignModal(false);
      toast.success("Employee assignment updated");
    } catch (error) {
      console.error(error);
      toast.error("Failed to assign employee");
    } finally {
      setSavingAssign(false);
    }
  };

  return (
    <DashboardShell
      title={`Customer Profile · ${customerId}`}
      subtitle="Detailed customer overview, loans, payments & verification"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={customerBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Customer Management", href: "/admin/modules/customer-management" },
        { label: "All Customers", href: "/admin/customers" },
        { label: customerId },
      ]}
    >
      {/* Profile Header & Action Buttons */}
      <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 mb-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-light-green text-deep-green flex items-center justify-center text-2xl font-extrabold shrink-0">
              {customerData?.fullName?.split(" ").map((n: string) => n[0]).join("").toUpperCase() || "NP"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">
                  {customerData?.fullName || "Loading..."}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    status === "Blacklisted"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : status === "Inactive" || status === "Suspended"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {customerData?.customerId || customerId} · NIC: {customerData?.nic || "-"} · Registered: {customerData?.registrationDate ? new Date(customerData.registrationDate).toLocaleDateString() : "-"} · Assigned: <strong>{assignedEmployee}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/customers/${customerId}/edit`}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              ✏️ Edit Customer
            </Link>
            <button
              type="button"
              onClick={() => setShowAssignModal(true)}
              className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-sky-700"
            >
              🧑‍💼 Assign Employee
            </button>
            <button
              type="button"
              onClick={() => setShowStatusModal((v) => !v)}
              className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800"
            >
              🔄 Change Status
            </button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                if (whatsappHref === "#") {
                  e.preventDefault();
                  toast.error("Customer phone number not available");
                }
              }}
              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700"
            >
              💬 WhatsApp Reminder
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
            >
              📥 Download Report
            </button>
          </div>
        </div>

        {showStatusModal && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">Set Status:</span>
            {(["Active", "Inactive", "Suspended", "Blacklisted"] as const).map((s) => (
              <button
                key={s}
                type="button"
                disabled={savingStatus}
                onClick={() => saveStatus(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border disabled:opacity-60 ${
                  status === s
                    ? "bg-deep-green text-white border-deep-green"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {s}
              </button>
            ))}
            {status === "Blacklisted" && (
              <input
                type="text"
                value={blacklistReason}
                onChange={(e) => setBlacklistReason(e.target.value)}
                placeholder="Enter blacklist reason (Admin approval)..."
                className="flex-1 min-w-48 px-3 py-1.5 rounded-lg border border-rose-300 text-xs"
              />
            )}
          </div>
        )}

        {showAssignModal && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">Assign Employee:</span>
            <select
              value={assignedEmployeeId}
              onChange={(e) => setAssignedEmployeeId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary-green"
            >
              <option value="">Unassigned</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={savingAssign}
              onClick={saveAssignment}
              className="px-3 py-1.5 rounded-lg bg-primary-green text-white text-xs font-semibold disabled:opacity-60"
            >
              {savingAssign ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setShowAssignModal(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        )}
      </section>

      {/* Tab Content */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        {/* Sub-Tab Content */}
          <div className="space-y-6 text-xs">
            {/* Financial Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200">
                <p className="text-[11px] font-semibold text-emerald-700 mb-1">Total Loans</p>
                <p className="text-2xl font-extrabold text-emerald-900">{financialSummary.totalLoans}</p>
                <p className="text-[10px] text-emerald-600 mt-1">{financialSummary.activeLoans} Active</p>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200">
                <p className="text-[11px] font-semibold text-blue-700 mb-1">Outstanding Balance</p>
                <p className="text-2xl font-extrabold text-blue-900">Rs. {(financialSummary.outstandingBalance || 0).toLocaleString()}</p>
                <p className="text-[10px] text-blue-600 mt-1">Total: Rs. {(financialSummary.totalLoanAmount || 0).toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200">
                <p className="text-[11px] font-semibold text-amber-700 mb-1">Last Payment</p>
                <p className="text-2xl font-extrabold text-amber-900">Rs. {(financialSummary.lastPaymentAmount || 0).toLocaleString()}</p>
                <p className="text-[10px] text-amber-600 mt-1">{financialSummary.lastPaymentDate || "-"}</p>
              </div>
              <div className={`p-4 rounded-xl bg-gradient-to-br ${financialSummary.arrearsCount > 0 ? 'from-rose-50 to-rose-100 border-rose-200' : 'from-slate-50 to-slate-100 border-slate-200'} border`}>
                <p className={`text-[11px] font-semibold ${financialSummary.arrearsCount > 0 ? 'text-rose-700' : 'text-slate-700'} mb-1`}>Arrears</p>
                <p className={`text-2xl font-extrabold ${financialSummary.arrearsCount > 0 ? 'text-rose-900' : 'text-slate-900'}`}>{financialSummary.arrearsCount}</p>
                <p className={`text-[10px] ${financialSummary.arrearsCount > 0 ? 'text-rose-600' : 'text-slate-600'} mt-1`}>
                  {financialSummary.arrearsAmount > 0 ? `Rs. ${financialSummary.arrearsAmount.toLocaleString()}` : 'No arrears'}
                </p>
              </div>
            </div>

            {/* Customer Details Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Personal & Contact Details */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                <h3 className="text-sm font-bold text-deep-green mb-4 flex items-center gap-2">
                  👤 Personal & Contact Details
                </h3>
                <dl className="space-y-3">
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Customer ID</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.customerId || customerId}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Full Name</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.fullName || "Loading..."}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">NIC Number</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.nic || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Date of Birth</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.dateOfBirth || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Mobile / WhatsApp</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.phone || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.email || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Alternative Contact</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.secondaryPhone || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Address</dt>
                    <dd className="font-semibold text-slate-900 text-right">{customerData?.address || "-"}</dd>
                  </div>
                </dl>
              </div>

              {/* Business & Assignment */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                <h3 className="text-sm font-bold text-deep-green mb-4 flex items-center gap-2">
                  💼 Business & Assignment
                </h3>
                <dl className="space-y-3">
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Business Name</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.businessName || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Business Type</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.businessType || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Business Address</dt>
                    <dd className="font-semibold text-slate-900">{customerData?.businessAddress || "-"}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Monthly Income</dt>
                    <dd className="font-semibold text-emerald-700">
                      {customerData?.monthlyIncome ? `Rs. ${customerData.monthlyIncome.toLocaleString()}` : "-"}
                    </dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Assigned Employee</dt>
                    <dd className="font-semibold text-slate-900">{assignedEmployee}</dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Registration Date</dt>
                    <dd className="font-semibold text-slate-900">
                      {customerData?.registrationDate
                        ? new Date(customerData.registrationDate).toLocaleDateString()
                        : "-"}
                    </dd>
                  </div>
                  <div className="flex justify-between items-start">
                    <dt className="text-slate-500">Account Status</dt>
                    <dd className="font-semibold capitalize">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                        status === "Inactive" ? "bg-slate-50 text-slate-700 border border-slate-200" :
                        status === "Suspended" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                        "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}>
                        {status}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Loans Section */}
            <div className="text-xs space-y-3">
              <h3 className="text-sm font-bold text-deep-green">📋 Current & Previous Loans</h3>
              {loans.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                  No loans found for this customer.
                </div>
              ) : (
                <div className="space-y-2">
                  {loans.map((loan) => (
                    <div key={loan._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">Loan #{loan.loanId} · {loan.loanProductId?.name || "Loan"}</p>
                        <p className="text-slate-500">Principal: Rs. {loan.principalAmount?.toLocaleString()} · Balance: Rs. {loan.remainingBalance?.toLocaleString()}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full border font-semibold capitalize ${
                        loan.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        loan.status === "completed" || loan.status === "settled" ? "bg-sky-50 text-sky-700 border-sky-200" :
                        loan.status === "pending" || loan.status === "approved" ? "bg-amber-50 text-amber-700 border-amber-200" :
                        loan.status === "overdue" ? "bg-rose-50 text-rose-700 border-rose-200" :
                        "bg-slate-50 text-slate-700 border-slate-200"
                      }`}>
                        {loan.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payments Section */}
            <div className="text-xs space-y-4">
              <h3 className="text-sm font-bold text-deep-green">💰 Payment History</h3>
              {paymentsLoading ? (
                <p className="py-6 text-center text-slate-500">Loading payment history...</p>
              ) : payments.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                  No payment records found for {customerId}.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Receipt</th>
                        <th className="py-2.5 px-3">Loan ID</th>
                        <th className="py-2.5 px-3">Amount Paid</th>
                        <th className="py-2.5 px-3">Doc Charge</th>
                        <th className="py-2.5 px-3">Total</th>
                        <th className="py-2.5 px-3">Method</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.slice(0, 5).map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-3 text-slate-600 tabular-nums">
                            {p.collectedAt
                              ? new Date(p.collectedAt).toLocaleDateString()
                              : "-"}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-deep-green tabular-nums">
                            {p.receiptNumber}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 tabular-nums">
                            {p.loanId?.loanId || "-"}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-emerald-700 tabular-nums">
                            Rs. {p.amountPaid.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 tabular-nums">
                            Rs. {(p.documentChargeAmount || 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 tabular-nums">
                            Rs. {(p.totalReceived ?? p.amountPaid).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 capitalize text-slate-600">
                            {p.paymentMethod || "cash"}
                          </td>
                          <td className="py-2.5 px-3 capitalize font-semibold text-emerald-700">
                            {p.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Arrears Section */}
            <div className="text-xs">
              <h3 className="text-sm font-bold text-deep-green mb-2">⚠️ Missed Payments & Interest</h3>
              <p className="text-slate-500">No overdue arrears currently recorded for {customerId}.</p>
            </div>

            {/* Guarantors Section */}
            <div className="text-xs">
              <h3 className="text-sm font-bold text-deep-green mb-2">👥 Guarantor Information</h3>
              {customerData?.guarantor ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Full Name</span>
                    <span className="font-semibold text-slate-900">{customerData.guarantor.fullName || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">NIC Number</span>
                    <span className="font-semibold text-slate-900">{customerData.guarantor.nic || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Phone</span>
                    <span className="font-semibold text-slate-900">{customerData.guarantor.phone || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Address</span>
                    <span className="font-semibold text-slate-900">{customerData.guarantor.address || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Relationship</span>
                    <span className="font-semibold text-slate-900">{customerData.guarantor.relationship || "-"}</span>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500">No guarantor information available.</p>
              )}
            </div>

            {/* Documents Section */}
            <div className="text-xs">
              <h3 className="text-sm font-bold text-deep-green mb-3">📄 NIC, Photos & Signatures</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: "nicFrontUrl", label: "NIC Front", icon: "🪪" },
                  { key: "nicBackUrl", label: "NIC Back", icon: "🪪" },
                  { key: "signatureUrl", label: "Customer Signature", icon: "✍️" },
                  { key: "shopPhotoUrl", label: "Business Photo", icon: "🏪" },
                ].map((doc) => {
                  const imageUrl = customerData?.documents?.[doc.key as keyof typeof customerData.documents];
                  const hasImage = imageUrl && imageUrl.length > 0;

                  return (
                    <div
                      key={doc.key}
                      className={`relative group rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                        hasImage
                          ? "border-slate-200 hover:border-primary-green hover:shadow-md"
                          : "border-dashed border-slate-300 bg-slate-50"
                      }`}
                      onClick={() => hasImage && setImageModal({ isOpen: true, imageUrl, title: doc.label })}
                    >
                      {hasImage ? (
                        <>
                          <div className="aspect-square bg-slate-100 flex items-center justify-center overflow-hidden">
                            <img
                              src={imageUrl}
                              alt={doc.label}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <ZoomIn className="w-5 h-5 text-white" />
                            <span className="text-white font-semibold text-xs">View</span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                            <p className="text-white font-semibold text-xs truncate">{doc.label}</p>
                          </div>
                        </>
                      ) : (
                        <div className="aspect-square flex flex-col items-center justify-center p-4 text-center">
                          <span className="text-3xl mb-2">{doc.icon}</span>
                          <p className="font-semibold text-slate-500 text-xs">{doc.label}</p>
                          <p className="text-[10px] text-slate-400 mt-1">Not uploaded</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Activity Section */}
            <div className="text-xs space-y-2">
              <h3 className="text-sm font-bold text-deep-green mb-2">📋 Customer Activity History</h3>
              <p className="text-slate-600">• 2026-01-12: Customer registered by Admin</p>
              <p className="text-slate-600">• 2026-01-15: Loan #LN1001 disbursed (Rs. 50,000)</p>
            </div>

            {/* Notes Section */}
            <div className="text-xs space-y-3">
              <h3 className="text-sm font-bold text-deep-green">📝 Admin & Employee Notes</h3>
              <textarea
                rows={3}
                placeholder="Add an internal note about this customer..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
          </div>
      </section>

      {/* Image Modal */}
      {imageModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setImageModal({ isOpen: false, imageUrl: "", title: "" })}>
          <div className="relative max-w-4xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setImageModal({ isOpen: false, imageUrl: "", title: "" })}
              className="absolute -top-12 right-0 text-white hover:text-white/80 transition-colors"
            >
              <X className="w-8 h-8" />
            </button>
            <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
              <div className="bg-slate-100 px-4 py-3 flex items-center justify-between border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">{imageModal.title}</h3>
                <a
                  href={imageModal.imageUrl}
                  download
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-green hover:bg-deep-green text-white text-xs font-semibold transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
              </div>
              <div className="p-4 flex items-center justify-center bg-slate-50">
                <img
                  src={imageModal.imageUrl}
                  alt={imageModal.title}
                  className="max-w-full max-h-[70vh] object-contain rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
