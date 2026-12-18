"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Receipt, X } from "lucide-react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { PaymentReceiptView, type ReceiptData } from "@/components/PaymentReceiptView";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Collect", href: "/employee/collections", icon: "💵" },
  { label: "Cash", href: "/employee/cash", icon: "🤝" },
];

function EmployeeCustomerProfileContent() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptData | null>(null);
  const [printFormat, setPrintFormat] = useState<"thermal" | "a4">("thermal");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    async function fetchCustomer() {
      if (!customerId) return;
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/customers/${customerId}`);
        const result = await response.json();

        if (response.ok) {
          setData(result);
        } else {
          setError(result.error || "Failed to fetch customer data");
        }
      } catch (err) {
        console.error("Error fetching customer:", err);
        setError("Failed to fetch customer data");
      } finally {
        setLoading(false);
      }
    }
    fetchCustomer();
  }, [customerId]);

  if (loading) {
    return (
      <DashboardShell
        title="Loading..."
        subtitle="Fetching customer information"
        roleLabel="Employee"
        homeHref="/employee"
        bottomNavItems={employeeBottomNav}
        showBack
        breadcrumbs={[
          { label: "Employee Dashboard", href: "/employee" },
          { label: "My Customers", href: "/employee/customers" },
          { label: customerId || "..." },
        ]}
      >
        <div className="text-center py-8 text-slate-500">Loading...</div>
      </DashboardShell>
    );
  }

  if (error || !data?.customer) {
    return (
      <DashboardShell
        title="Error"
        subtitle="Could not load customer data"
        roleLabel="Employee"
        homeHref="/employee"
        bottomNavItems={employeeBottomNav}
        showBack
        breadcrumbs={[
          { label: "Employee Dashboard", href: "/employee" },
          { label: "My Customers", href: "/employee/customers" },
          { label: customerId || "..." },
        ]}
      >
        <div className="text-center py-8 text-rose-600">{error || "Customer not found"}</div>
      </DashboardShell>
    );
  }

  const customer = data.customer;
  const loans = data.loans || [];
  const collections = data.collections || [];
  const summary = data.summary || {};

  const customerName = customer.fullName || "Unknown";
  const customerPhone = customer.phone || "Unknown";
  const customerNIC = customer.nic || "Unknown";
  const customerAddress = customer.address || "Unknown";

  const activeLoans = loans.filter((l: any) => l.status === "active");
  const completedLoans = loans.filter((l: any) => l.status === "completed");

  return (
    <DashboardShell
      title={`${customerName} · ${customer.customerId}`}
      subtitle={`${customerPhone} · ${customer.isActive ? "Active" : "Inactive"} Customer`}
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "My Customers", href: "/employee/customers" },
        { label: customer.customerId },
      ]}
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Active Loans</p>
          <p className="text-xl font-extrabold text-deep-green mt-1">{summary.activeLoans || 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Outstanding Balance</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">Rs. {(summary.outstandingBalance || 0).toLocaleString()}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Repaid</p>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">Rs. {(summary.totalPaid || 0).toLocaleString()}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Next Payment</p>
          <p className="text-xl font-extrabold text-primary-green mt-1">Rs. {(summary.lastPaymentAmount || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Grid Layout - All Sections Visible */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {/* Personal Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            👤 Personal Details
          </h3>
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-slate-500">Customer ID</dt><dd className="font-semibold">{customer.customerId}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Full Name</dt><dd className="font-semibold">{customerName}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">NIC Number</dt><dd className="font-semibold">{customerNIC}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Date of Birth</dt><dd className="font-semibold">{customer.dateOfBirth ? new Date(customer.dateOfBirth).toISOString().split('T')[0] : "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Gender</dt><dd className="font-semibold">{customer.gender || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Marital Status</dt><dd className="font-semibold">{customer.maritalStatus || "-"}</dd></div>
          </dl>
        </section>

        {/* Contact & Address */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            📍 Contact & Address
          </h3>
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-slate-500">Mobile</dt><dd className="font-semibold">{customerPhone}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">WhatsApp</dt><dd className="font-semibold">{customer.whatsapp || customerPhone}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd className="font-semibold">{customer.email || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Address</dt><dd className="font-semibold text-right">{customerAddress}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">City</dt><dd className="font-semibold">{customer.city || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">District</dt><dd className="font-semibold">{customer.district || "-"}</dd></div>
          </dl>
        </section>

        {/* Employment / Business Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            💼 Employment / Business
          </h3>
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-slate-500">Employment Type</dt><dd className="font-semibold">{customer.employmentType || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Business Name</dt><dd className="font-semibold">{customer.businessName || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Business Type</dt><dd className="font-semibold">{customer.businessType || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Monthly Income</dt><dd className="font-semibold">Rs. {(customer.monthlyIncome || 0).toLocaleString()}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Years in Business</dt><dd className="font-semibold">{customer.yearsInBusiness || "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Business Address</dt><dd className="font-semibold text-right">{customer.businessAddress || "-"}</dd></div>
          </dl>
        </section>

        {/* Customer Documents */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            📄 Customer Documents
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">🆔</p>
              <p className="font-semibold text-slate-700">NIC Front</p>
              <p className="text-[10px] text-emerald-600">{customer.nicFront ? "✓ Uploaded" : "Pending"}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">🆔</p>
              <p className="font-semibold text-slate-700">NIC Back</p>
              <p className="text-[10px] text-emerald-600">{customer.nicBack ? "✓ Uploaded" : "Pending"}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">✍️</p>
              <p className="font-semibold text-slate-700">Signature</p>
              <p className="text-[10px] text-emerald-600">{customer.signature ? "✓ Uploaded" : "Pending"}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">📷</p>
              <p className="font-semibold text-slate-700">Photo</p>
              <p className="text-[10px] text-emerald-600">{customer.photo ? "✓ Uploaded" : "Pending"}</p>
            </div>
          </div>
        </section>

        {/* Active Loans */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            💰 Active Loans
          </h3>
          <div className="space-y-3">
            {activeLoans.length === 0 ? (
              <p className="text-slate-500 text-center py-4">No active loans</p>
            ) : (
              activeLoans.map((loan: any) => (
                <div key={loan._id} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-bold text-slate-900">{loan.loanId}</p>
                      <p className="text-slate-600">{loan.loanProductId?.name || "Loan"}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold capitalize">{loan.status}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div><span className="text-slate-500">Principal:</span> <span className="font-semibold">Rs. {(loan.principalAmount || 0).toLocaleString()}</span></div>
                    <div><span className="text-slate-500">Balance:</span> <span className="font-semibold">Rs. {(loan.remainingBalance || 0).toLocaleString()}</span></div>
                    <div><span className="text-slate-500">Repaid:</span> <span className="font-semibold">Rs. {((loan.principalAmount || 0) - (loan.remainingBalance || 0)).toLocaleString()}</span></div>
                    <div><span className="text-slate-500">EMI:</span> <span className="font-semibold">Rs. {(loan.dailyInstallment || 0).toLocaleString()}</span></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Payment History */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs md:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-deep-green flex items-center gap-2">
              💳 Payment History
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {collections.length} Payment{collections.length === 1 ? "" : "s"}
            </span>
          </div>
          {collections.length === 0 ? (
            <p className="text-slate-500 text-center py-4">No payment history</p>
          ) : (
            <div className="overflow-x-auto border border-slate-100 rounded-xl max-h-80 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                  <tr className="text-slate-600 font-bold">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Receipt No</th>
                    <th className="py-2.5 px-3">Loan ID</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-right">Bill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {collections.map((collection: any) => {
                    const loan = collection.loanId;
                    const loanPrincipal = Number(loan?.principalAmount || loan?.approvedAmount || 0);
                    const dailyRate = Number(loan?.dailyInterestRate || 0);
                    const dailyInst = Number(loan?.dailyInstallment || 0);
                    const interestPerDay = Math.round(loanPrincipal * (dailyRate / 100) * 100) / 100;
                    const capitalPerDay = Math.max(0, Math.round((dailyInst - interestPerDay) * 100) / 100);
                    const capitalRatio = dailyInst > 0 ? capitalPerDay / dailyInst : 1;
                    const instPaid = Number(
                      collection.principalPaid ||
                        Math.max(0, (collection.amountPaid || 0) - (collection.lateInterestPaid || 0))
                    );
                    const capitalPaid = Math.round(instPaid * capitalRatio * 100) / 100;
                    const normalInterestPaid = Math.max(
                      0,
                      Math.round((instPaid - capitalPaid) * 100) / 100
                    );
                    const payDate = collection.collectedAt
                      ? new Date(collection.collectedAt).toISOString().split("T")[0]
                      : "-";

                    return (
                      <tr key={collection._id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-medium text-slate-800 tabular-nums">
                          {payDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">
                          {collection.receiptNumber}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {loan?.loanId || "-"}
                        </td>
                        <td className="py-2.5 px-3 capitalize text-slate-600">
                          {collection.paymentMethod || "Cash"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">
                          Rs. {(collection.totalReceived || collection.amountPaid || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedReceipt({
                                receiptNo: collection.receiptNumber,
                                customerName,
                                customerId: customer.customerId || "-",
                                customerPhone,
                                docNo: String(loan?.loanId || "-").replace("LN-", ""),
                                payDate,
                                collectedBy: collection.employeeId?.name || "Field Officer",
                                capitalPaid,
                                interestPaid: normalInterestPaid,
                                diPaid: Number(collection.lateInterestPaid || 0),
                                docCharge: Number(collection.documentChargeAmount || 0),
                                todayPaid: Number(collection.totalReceived ?? collection.amountPaid ?? 0),
                                loanAmount: loanPrincipal,
                                totalPayable: Number(loan?.totalPayable || loanPrincipal),
                                forwardBalance: Number(loan?.remainingBalance || 0),
                                paymentMethod: collection.paymentMethod || "Cash",
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-semibold"
                          >
                            <Receipt className="w-3 h-3" />
                            Bill
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Receipt Modal (Shared Black & White Bill) */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Payment Receipt</h3>
                <p className="text-xs text-slate-500 font-mono">{selectedReceipt.receiptNo}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <PaymentReceiptView
              receipt={selectedReceipt}
              printFormat={printFormat}
              onPrintFormatChange={setPrintFormat}
            />
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function EmployeeCustomerProfilePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading customer profile...</div>}>
      <EmployeeCustomerProfileContent />
    </Suspense>
  );
}
