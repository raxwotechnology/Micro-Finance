"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";

const loanBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Loan Hub", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Applications", href: "/admin/loans/applications", icon: "📝" },
  { label: "Active Loans", href: "/admin/loans", icon: "📊" },
];

export default function LoanApplicationsPage() {
  const router = useRouter();
  const [slide, setSlide] = useState<1 | 2>(1);
  const [submitted, setSubmitted] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [createdLoanId, setCreatedLoanId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [customerForm, setCustomerForm] = useState({
    fullName: "",
    nic: "",
    phone: "",
    address: "",
    occupation: "",
    monthlyIncome: "",
  });

  const [loanForm, setLoanForm] = useState({
    requestedAmount: "",
    loanDuration: "60",
    repaymentFrequency: "Daily",
    interestRate: "10",
    documentChargePercent: "1",
    gracePeriodDays: "3",
    lateInterestRate: "2",
    lateInterestCalculationType: "daily",
    lateInterestCalculationBase: "overdue_installment",
    compoundingMethod: "simple",
    loanPurpose: "",
    professionalNotes: "",
  });

  const [guarantorForm, setGuarantorForm] = useState({
    fullName: "",
    nic: "",
    phone: "",
    address: "",
    occupation: "",
    relationship: "",
  });

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    fetch(`${apiUrl}/customers`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {});
    fetch(`${apiUrl}/interest-settings`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        const s = d.settings || d;
        if (s) {
          setLoanForm((prev) => ({
            ...prev,
            documentChargePercent:
              s.documentChargeEnabled === false
                ? "0"
                : s.documentChargePercent !== undefined
                  ? String(s.documentChargePercent)
                  : prev.documentChargePercent,
            gracePeriodDays:
              s.gracePeriodDays !== undefined ? String(s.gracePeriodDays) : prev.gracePeriodDays,
            lateInterestRate:
              s.lateInterestRate !== undefined ? String(s.lateInterestRate) : prev.lateInterestRate,
            lateInterestCalculationType:
              s.lateInterestCalculationType || prev.lateInterestCalculationType,
            lateInterestCalculationBase:
              s.lateInterestCalculationBase || prev.lateInterestCalculationBase,
            compoundingMethod: s.compoundingMethod || prev.compoundingMethod,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const filteredCustomers = customers.filter((c) =>
    c.customerId?.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.fullName?.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.nic?.toLowerCase().includes(customerSearch.toLowerCase())
  );

  // Calculate loan details dynamically
  const calculateLoanDetails = () => {
    const principal = Number(loanForm.requestedAmount) || 0;
    const duration = Number(loanForm.loanDuration) || 60;
    const monthlyRate = Number(loanForm.interestRate) || 0;
    const docChargePercent = Number(loanForm.documentChargePercent) || 0;
    
    // Interest = Loan Amount × (Interest Rate / 100) × (Duration / 30)
    const durationInMonths = duration / 30;
    const totalInterest = Math.round(principal * (monthlyRate / 100) * durationInMonths * 100) / 100;
    const totalPayable = Math.round((principal + totalInterest) * 100) / 100;
    const dailyInstallment = Math.round((totalPayable / duration) * 100) / 100;
    const docChargeAmount = Math.round(((principal * docChargePercent) / 100) * 100) / 100;
    
    return { totalInterest, totalPayable, dailyInstallment, docChargeAmount };
  };

  const loanDetails = calculateLoanDetails();

  function handleCustomerSelect(customer: any) {
    setSelectedCustomer(customer);
    setCustomerSearch(customer.customerId);
    setShowCustomerDropdown(false);

    // Auto-fill customer information fields
    setCustomerForm({
      fullName: customer.fullName || "",
      nic: customer.nic || "",
      phone: customer.phone || "",
      address: customer.address || "",
      occupation: customer.occupation || customer.businessName || "",
      monthlyIncome: customer.monthlyIncome ? String(customer.monthlyIncome) : "",
    });
  }

  function SearchableCustomerDropdown() {
    return (
      <div className="relative">
        <input
          type="text"
          required
          placeholder="Search Customer ID or Name..."
          value={customerSearch || ""}
          onChange={(e) => {
            setCustomerSearch(e.target.value);
            setShowCustomerDropdown(true);
          }}
          onFocus={() => setShowCustomerDropdown(true)}
          onBlur={() => setTimeout(() => setShowCustomerDropdown(false), 200)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200"
        />
        {showCustomerDropdown && filteredCustomers.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
            {filteredCustomers.map((c) => (
              <div
                key={c._id}
                onClick={() => handleCustomerSelect(c)}
                className="px-3 py-2 hover:bg-slate-50 cursor-pointer text-xs border-b border-slate-100 last:border-b-0"
              >
                <div className="font-semibold text-deep-green">{c.customerId}</div>
                <div className="text-slate-600">{c.fullName}</div>
                <div className="text-slate-400 text-[10px]">{c.nic}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (!selectedCustomer?._id) {
        setError("Please select a customer");
        setSubmitting(false);
        return;
      }
      const res = await fetch(`${apiUrl}/loans`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          customerId: selectedCustomer._id,
          principalAmount: Number(loanForm.requestedAmount),
          notes: `${loanForm.loanPurpose} | ${loanForm.professionalNotes}`,
          durationDays: Number(loanForm.loanDuration),
          monthlyInterestRate: Number(loanForm.interestRate),
          documentChargePercent: Number(loanForm.documentChargePercent),
          gracePeriodDays: Number(loanForm.gracePeriodDays),
          lateInterestRate: Number(loanForm.lateInterestRate),
          lateInterestCalculationType: loanForm.lateInterestCalculationType,
          lateInterestCalculationBase: loanForm.lateInterestCalculationBase,
          compoundingMethod: loanForm.compoundingMethod,
          repaymentFrequency: loanForm.repaymentFrequency,
          guarantorName: guarantorForm.fullName || undefined,
          guarantorNic: guarantorForm.nic || undefined,
          guarantorPhone: guarantorForm.phone || undefined,
          guarantorAddress: guarantorForm.address || undefined,
          guarantorRelationship: guarantorForm.relationship || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit application");
        return;
      }

      setCreatedLoanId(data.loan.loanId);
      setSubmitted(true);
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell
      title="Loan Applications"
      subtitle="Create and process new loan applications"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={loanBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management", href: "/admin/modules/loan-management" },
        { label: "Loan Applications" },
      ]}
    >
      {submitted ? (
        <div className="bg-white border border-emerald-200 rounded-3xl p-8 text-center shadow-xs max-w-xl mx-auto">
          <div className="text-4xl mb-3">✅</div>
          <h2 className="text-xl font-extrabold text-deep-green">
            Loan Application Submitted!
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Loan <strong>{createdLoanId}</strong> has been created and is pending disbursement.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/admin/loans?status=pending"
              className="px-4 py-2 rounded-xl bg-primary-green text-white text-sm font-semibold"
            >
              Go to Pending Loans
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setSlide(1);
                setSelectedCustomer(null);
                setCustomerSearch("");
                setCreatedLoanId("");
                setCustomerForm({
                  fullName: "",
                  nic: "",
                  phone: "",
                  address: "",
                  occupation: "",
                  monthlyIncome: "",
                });
                setLoanForm((prev) => ({
                  ...prev,
                  requestedAmount: "",
                  loanDuration: "60",
                  repaymentFrequency: "Daily",
                  interestRate: "10",
                  loanPurpose: "",
                  professionalNotes: "",
                }));
                setGuarantorForm({
                  fullName: "",
                  nic: "",
                  phone: "",
                  address: "",
                  occupation: "",
                  relationship: "",
                });
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold"
            >
              New Application
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Slide Switcher */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSlide(1)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                slide === 1
                  ? "bg-deep-green text-white"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              Slide 01 · Customer & Loan Details
            </button>
            <button
              type="button"
              onClick={() => setSlide(2)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                slide === 2
                  ? "bg-deep-green text-white"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              Slide 02 · Guarantor & Verification
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            {slide === 1 ? (
              <>
                {/* Customer Information */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-base font-bold text-deep-green mb-4">
                    Customer Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Application ID</label>
                      <input type="text" value="APP-2026-0321" readOnly className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-bold" />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Customer ID *</label>
                      <SearchableCustomerDropdown />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Nimal Perera"
                        value={customerForm.fullName || ""}
                        onChange={(e) => setCustomerForm({ ...customerForm, fullName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">NIC Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="198812345678"
                        value={customerForm.nic || ""}
                        onChange={(e) => setCustomerForm({ ...customerForm, nic: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Contact Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="0771234567"
                        value={customerForm.phone || ""}
                        onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Address</label>
                      <input
                        type="text"
                        placeholder="No. 12, Galle Road"
                        value={customerForm.address || ""}
                        onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Occupation</label>
                      <input
                        type="text"
                        placeholder="Shop Owner"
                        value={customerForm.occupation || ""}
                        onChange={(e) => setCustomerForm({ ...customerForm, occupation: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Monthly Income (Rs.)</label>
                      <input
                        type="number"
                        placeholder="85000"
                        value={customerForm.monthlyIncome || ""}
                        onChange={(e) => setCustomerForm({ ...customerForm, monthlyIncome: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                </section>

                {/* Loan Information */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-base font-bold text-deep-green mb-4">
                    Loan Information & Attachments
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Requested Amount (Rs.)</label>
                      <input
                        type="number"
                        required
                        value={loanForm.requestedAmount || ""}
                        onChange={(e) => setLoanForm({ ...loanForm, requestedAmount: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Loan Duration</label>
                      <select
                        value={loanForm.loanDuration || "60"}
                        onChange={(e) => setLoanForm({ ...loanForm, loanDuration: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="30">30 Days</option>
                        <option value="45">45 Days</option>
                        <option value="60">60 Days</option>
                        <option value="90">90 Days</option>
                        <option value="120">120 Days</option>
                        <option value="180">180 Days</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Repayment Frequency</label>
                      <select
                        value={loanForm.repaymentFrequency || "Daily"}
                        onChange={(e) => setLoanForm({ ...loanForm, repaymentFrequency: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="Daily">Daily</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Interest Rate (% per month)</label>
                      <input
                        type="number"
                        value={loanForm.interestRate || ""}
                        onChange={(e) => setLoanForm({ ...loanForm, interestRate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Document Charge (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={loanForm.documentChargePercent}
                        onChange={(e) => setLoanForm({ ...loanForm, documentChargePercent: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">Added on 1st collection day</p>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Loan Purpose</label>
                      <input
                        type="text"
                        value={loanForm.loanPurpose || ""}
                        onChange={(e) => setLoanForm({ ...loanForm, loanPurpose: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-600 mb-1">Professional Notes</label>
                      <input
                        type="text"
                        value={loanForm.professionalNotes || ""}
                        onChange={(e) => setLoanForm({ ...loanForm, professionalNotes: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                </section>

                {/* Grace Period & Late Payment Interest Settings (Per Loan) */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center text-sm">⏰</span>
                      Grace Period Settings
                    </h3>
                    <div className="max-w-xs text-xs">
                      <label className="block font-semibold text-slate-600 mb-1">Grace Period (Days)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={loanForm.gracePeriodDays}
                        onChange={(e) => setLoanForm({ ...loanForm, gracePeriodDays: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">Late interest starts after this period expires</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-4">
                    <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center text-sm">📈</span>
                      Late Payment Interest Settings
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Late Interest Rate (%)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={loanForm.lateInterestRate}
                          onChange={(e) => setLoanForm({ ...loanForm, lateInterestRate: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Calculation Period</label>
                        <select
                          value={loanForm.lateInterestCalculationType}
                          onChange={(e) => setLoanForm({ ...loanForm, lateInterestCalculationType: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                          <option value="one_time">One-time</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Calculation Basis</label>
                        <select
                          value={loanForm.lateInterestCalculationBase}
                          onChange={(e) => setLoanForm({ ...loanForm, lateInterestCalculationBase: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="overdue_installment">Overdue Installment Amount</option>
                          <option value="outstanding_balance">Outstanding Balance</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Compounding Method</label>
                        <select
                          value={loanForm.compoundingMethod}
                          onChange={(e) => setLoanForm({ ...loanForm, compoundingMethod: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="simple">Simple Interest</option>
                          <option value="compound">Compound Interest</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Calculation Preview */}
                {loanForm.requestedAmount && (
                  <section className="bg-light-green/60 border border-emerald-200 rounded-2xl p-4 text-xs">
                    <h4 className="font-bold text-deep-green mb-3">Loan Calculation Preview</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <p className="text-slate-600">Principal Amount</p>
                        <p className="font-bold text-slate-900">Rs. {Number(loanForm.requestedAmount).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Interest Rate</p>
                        <p className="font-bold text-slate-900">{loanForm.interestRate}% / month</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Duration</p>
                        <p className="font-bold text-slate-900">{loanForm.loanDuration} Days</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Total Interest</p>
                        <p className="font-bold text-amber-600">Rs. {loanDetails.totalInterest.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Total Repayable</p>
                        <p className="font-bold text-deep-green">Rs. {loanDetails.totalPayable.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Document Charge ({loanForm.documentChargePercent || 0}% · Day 1)</p>
                        <p className="font-bold text-slate-900">Rs. {loanDetails.docChargeAmount.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Daily Installment</p>
                        <p className="font-bold text-primary-green">Rs. {loanDetails.dailyInstallment.toLocaleString()}</p>
                      </div>
                    </div>
                  </section>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSlide(2)}
                    className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
                  >
                    Next: Guarantor & Verification →
                  </button>
                </div>
              </>
            ) : (
              <>
                <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                  <h3 className="text-base font-bold text-deep-green mb-4">
                    Slide 02 – Guarantor & Verification
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Guarantor Full Name *</label>
                      <input
                        type="text"
                        required
                        value={guarantorForm.fullName || ""}
                        onChange={(e) => setGuarantorForm({ ...guarantorForm, fullName: e.target.value })}
                        placeholder="Saman Kumara"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Guarantor NIC *</label>
                      <input
                        type="text"
                        required
                        value={guarantorForm.nic || ""}
                        onChange={(e) => setGuarantorForm({ ...guarantorForm, nic: e.target.value })}
                        placeholder="198745612300"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Contact Number *</label>
                      <input
                        type="tel"
                        required
                        value={guarantorForm.phone || ""}
                        onChange={(e) => setGuarantorForm({ ...guarantorForm, phone: e.target.value })}
                        placeholder="0714456677"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Address</label>
                      <input
                        type="text"
                        value={guarantorForm.address || ""}
                        onChange={(e) => setGuarantorForm({ ...guarantorForm, address: e.target.value })}
                        placeholder="Dehiwala"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Occupation</label>
                      <input
                        type="text"
                        value={guarantorForm.occupation || ""}
                        onChange={(e) => setGuarantorForm({ ...guarantorForm, occupation: e.target.value })}
                        placeholder="Merchant"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Relationship</label>
                      <input
                        type="text"
                        value={guarantorForm.relationship || ""}
                        onChange={(e) => setGuarantorForm({ ...guarantorForm, relationship: e.target.value })}
                        placeholder="Business Partner"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                </section>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setSlide(1)}
                    className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    ← Back to Slide 01
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {submitting ? "Creating Loan..." : "Create & Approve Loan"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
