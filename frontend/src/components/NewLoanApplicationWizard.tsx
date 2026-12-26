"use client";

import React, { useEffect, useState } from "react";
import { toSLDate } from "@/lib/dates";

interface Props {
  onSuccess: () => void;
  onCancel: () => void;
}

const LOAN_PURPOSES = [
  "Business Development",
  "Shop Expansion",
  "Personal Expenses",
  "Education",
  "Medical Expenses",
  "Emergency",
  "Other",
];

export function NewLoanApplicationWizard({ onSuccess, onCancel }: Props) {
  const [step, setStep] = useState(1);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [createdLoanId, setCreatedLoanId] = useState("");

  const [form, setForm] = useState({
    customerId: "",
    loanProductId: "",
    principalAmount: "",
    approvedAmount: "",
    loanPurpose: "Business Development",
    durationDays: "60",
    loanStartDate: toSLDate(),
    firstPaymentDate: toSLDate(),
    repaymentFrequency: "Daily",
    interestType: "Flat",
    monthlyInterestRate: "10",
    documentChargePercent: "1",
    gracePeriodDays: "3",
    lateInterestRate: "2",
    lateInterestCalculationType: "daily",
    lateInterestCalculationBase: "overdue_installment",
    compoundingMethod: "simple",
    assignedEmployeeId: "",
    collectionArea: "",

    monthlyIncome: "",
    monthlyExpenses: "",
    assessmentRemarks: "",

    guarantorName: "",
    guarantorNic: "",
    guarantorPhone: "",
    guarantorAddress: "",
    guarantorRelationship: "",
    guarantorSignatureUrl: "",

    nicFrontUrl: "",
    nicBackUrl: "",
    shopPhotoUrl: "",
    signatureUrl: "",
    otherDocUrl: "",
    notes: "",
  });

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    fetch(`${apiUrl}/customers`)
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {});
    fetch(`${apiUrl}/loan-products`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
    fetch(`${apiUrl}/employees`)
      .then((r) => r.json())
      .then((d) => setEmployees(d.employees || []))
      .catch(() => {});
    fetch(`${apiUrl}/interest-settings`)
      .then((r) => r.json())
      .then((d) => {
        const s = d.settings || d;
        if (s) {
          setForm((prev) => ({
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

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleCustomerSelect(cid: string) {
    const cust = customers.find((c) => c._id === cid) || null;
    setSelectedCustomer(cust);
    setForm((prev) => ({
      ...prev,
      customerId: cid,
      assignedEmployeeId: cust?.assignedEmployeeId?._id || prev.assignedEmployeeId,
      collectionArea: cust?.locationArea || prev.collectionArea,
      monthlyIncome: cust?.monthlyIncome ? String(cust.monthlyIncome) : prev.monthlyIncome,
      monthlyExpenses: cust?.monthlyExpenses ? String(cust.monthlyExpenses) : prev.monthlyExpenses,
      guarantorName: cust?.guarantor?.fullName || prev.guarantorName,
      guarantorNic: cust?.guarantor?.nic || prev.guarantorNic,
      guarantorPhone: cust?.guarantor?.phone || prev.guarantorPhone,
      guarantorAddress: cust?.guarantor?.address || prev.guarantorAddress,
      guarantorRelationship: cust?.guarantor?.relationship || prev.guarantorRelationship,
      // Pre-fill existing customer documents so they don't need to be re-uploaded
      nicFrontUrl: cust?.documents?.nicFrontUrl || "",
      nicBackUrl: cust?.documents?.nicBackUrl || "",
      shopPhotoUrl: cust?.documents?.shopWithCustomerUrl || cust?.documents?.shopPhotoUrl || "",
      signatureUrl: cust?.documents?.signatureUrl || "",
      otherDocUrl: cust?.documents?.otherDocUrl || "",
    }));
  }

  function handleProductSelect(pid: string) {
    const prod = products.find((p) => p._id === pid);
    setForm((prev) => ({
      ...prev,
      loanProductId: pid,
      durationDays: prod ? String(prod.durationDays) : prev.durationDays,
      monthlyInterestRate: prod ? String(Math.round(prod.dailyInterestRate * 30 * 100) / 100) : prev.monthlyInterestRate,
      documentChargePercent:
        prod && prod.documentChargePercent !== undefined
          ? String(prod.documentChargePercent)
          : prev.documentChargePercent,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/loans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: form.customerId,
          loanProductId: form.loanProductId,
          assignedEmployeeId: form.assignedEmployeeId || undefined,
          principalAmount: Number(form.approvedAmount || form.principalAmount),
          durationDays: Number(form.durationDays),
          monthlyInterestRate: Number(form.monthlyInterestRate),
          documentChargePercent: Number(form.documentChargePercent),
          gracePeriodDays: Number(form.gracePeriodDays),
          lateInterestRate: Number(form.lateInterestRate),
          lateInterestCalculationType: form.lateInterestCalculationType,
          lateInterestCalculationBase: form.lateInterestCalculationBase,
          compoundingMethod: form.compoundingMethod,
          guarantorName: form.guarantorName || undefined,
          guarantorNic: form.guarantorNic || undefined,
          guarantorPhone: form.guarantorPhone || undefined,
          guarantorAddress: form.guarantorAddress || undefined,
          guarantorRelationship: form.guarantorRelationship || undefined,
          notes: `${form.loanPurpose} | ${form.assessmentRemarks} | ${form.notes}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit application");
        return;
      }
      setCreatedLoanId(data.loan.loanId);
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  if (createdLoanId) {
    return (
      <div className="bg-white border border-emerald-200 rounded-2xl p-6 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-light-green text-deep-green flex items-center justify-center text-2xl font-bold">
          ✓
        </div>
        <h3 className="text-xl font-extrabold text-deep-green">
          Loan Application Submitted!
        </h3>
        <p className="text-sm text-slate-600">
          Application ID:{" "}
          <span className="font-mono font-bold text-deep-green">
            {createdLoanId}
          </span>
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-light-green text-deep-green text-xs font-semibold"
          >
            🖨️ Print Application
          </button>
          <button
            type="button"
            onClick={onSuccess}
            className="px-4 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
          >
            Back to Loans
          </button>
        </div>
      </div>
    );
  }

  const stepLabels = [
    "1. Customer",
    "2. Loan Info",
    "3. Assessment",
    "4. Guarantor",
    "5. Documents",
    "6. Review",
  ];

  const netCapacity =
    (Number(form.monthlyIncome) || 0) - (Number(form.monthlyExpenses) || 0);

  // Calculate loan details dynamically
  const calculateLoanDetails = () => {
    const principal = Number(form.principalAmount) || 0;
    const duration = Number(form.durationDays) || 60;
    const monthlyRate = Number(form.monthlyInterestRate) || 0;
    const docChargePercent = Number(form.documentChargePercent) || 0;
    
    // Interest = Loan Amount × (Interest Rate / 100) × (Duration / 30)
    const durationInMonths = duration / 30;
    const totalInterest = Math.round(principal * (monthlyRate / 100) * durationInMonths * 100) / 100;
    const totalPayable = Math.round((principal + totalInterest) * 100) / 100;
    const dailyInstallment = Math.round((totalPayable / duration) * 100) / 100;
    const docChargeAmount = Math.round(((principal * docChargePercent) / 100) * 100) / 100;
    
    return { totalInterest, totalPayable, dailyInstallment, docChargeAmount };
  };

  const loanDetails = calculateLoanDetails();

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 mb-6"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">
          New Loan Application
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-slate-500 hover:text-slate-800"
        >
          ✕ Close
        </button>
      </div>

      {/* Stepper */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-100">
        {stepLabels.map((lbl, idx) => {
          const num = idx + 1;
          return (
            <button
              key={lbl}
              type="button"
              onClick={() => setStep(num)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                step === num
                  ? "bg-primary-green text-white"
                  : step > num
                  ? "bg-light-green text-deep-green"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {lbl}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* STEP 1: Customer Selection + Auto Verification */}
      {step === 1 && (
        <div className="space-y-4">
          <select
            required
            value={form.customerId}
            onChange={(e) => handleCustomerSelect(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Select Customer *</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.customerId} — {c.fullName} ({c.nic})
              </option>
            ))}
          </select>

          {selectedCustomer && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-light-green/60 border border-emerald-200 text-xs">
              <div className="space-y-1">
                <p><strong>NIC:</strong> {selectedCustomer.nic}</p>
                <p><strong>Mobile:</strong> {selectedCustomer.phone}</p>
                <p><strong>Address:</strong> {selectedCustomer.address}</p>
                <p><strong>Business:</strong> {selectedCustomer.businessName || "-"}</p>
              </div>
              <div className="space-y-1">
                <p><strong>Account Status:</strong> {selectedCustomer.accountStatus}</p>
                <p><strong>Verification:</strong> {selectedCustomer.verificationStatus}</p>
                <p><strong>Assigned Employee:</strong> {selectedCustomer.assignedEmployeeId?.name || "Unassigned"}</p>
                <p><strong>Guarantor:</strong> {selectedCustomer.guarantor?.fullName ? "✅ Complete" : "⚠️ Missing"}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Loan Information */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <select
              required
              value={form.loanProductId}
              onChange={(e) => handleProductSelect(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Select Loan Product *</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.durationDays} Days · {p.dailyInterestRate}%/day)
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              placeholder="Requested Amount (Rs.) *"
              value={form.principalAmount}
              onChange={(e) => updateField("principalAmount", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              placeholder="Approved Amount (Rs.)"
              value={form.approvedAmount}
              onChange={(e) => updateField("approvedAmount", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={form.loanPurpose}
              onChange={(e) => updateField("loanPurpose", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {LOAN_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Duration (Days)"
              value={form.durationDays}
              onChange={(e) => updateField("durationDays", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              placeholder="Interest Rate (% per month)"
              value={form.monthlyInterestRate}
              onChange={(e) => updateField("monthlyInterestRate", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Document Charge (%)"
                value={form.documentChargePercent}
                onChange={(e) => updateField("documentChargePercent", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Document Charge (%) — added on 1st collection day
              </p>
            </div>
            <select
              value={form.assignedEmployeeId}
              onChange={(e) => updateField("assignedEmployeeId", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Assigned Employee</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>

          {/* Per-Loan Grace Period & Late Payment Interest Settings */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2">
                Grace Period Settings
              </h4>
              <div className="max-w-xs">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Grace Period (Days)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.gracePeriodDays}
                  onChange={(e) => updateField("gracePeriodDays", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Late interest starts after this period expires
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <h4 className="text-xs font-bold text-slate-800 mb-2">
                Late Payment Interest Settings
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Late Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.lateInterestRate}
                    onChange={(e) => updateField("lateInterestRate", e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Calculation Period
                  </label>
                  <select
                    value={form.lateInterestCalculationType}
                    onChange={(e) => updateField("lateInterestCalculationType", e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="one_time">One-time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Calculation Basis
                  </label>
                  <select
                    value={form.lateInterestCalculationBase}
                    onChange={(e) => updateField("lateInterestCalculationBase", e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="overdue_installment">Overdue Installment Amount</option>
                    <option value="outstanding_balance">Outstanding Balance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Compounding Method
                  </label>
                  <select
                    value={form.compoundingMethod}
                    onChange={(e) => updateField("compoundingMethod", e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="simple">Simple Interest</option>
                    <option value="compound">Compound Interest</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Calculation Preview */}
          {form.principalAmount && (
            <div className="p-4 rounded-2xl bg-light-green/60 border border-emerald-200 text-xs">
              <h4 className="font-bold text-deep-green mb-3">Loan Calculation Preview</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <p className="text-slate-600">Principal Amount</p>
                  <p className="font-bold text-slate-900">Rs. {Number(form.principalAmount).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-600">Interest Rate</p>
                  <p className="font-bold text-slate-900">{form.monthlyInterestRate}% / month</p>
                </div>
                <div>
                  <p className="text-slate-600">Duration</p>
                  <p className="font-bold text-slate-900">{form.durationDays} Days</p>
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
                  <p className="text-slate-600">Daily Installment</p>
                  <p className="font-bold text-primary-green">Rs. {loanDetails.dailyInstallment.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-600">Document Charge ({form.documentChargePercent || 0}% · Day 1)</p>
                  <p className="font-bold text-slate-900">Rs. {loanDetails.docChargeAmount.toLocaleString()}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: Loan Assessment */}
      {step === 3 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="number"
              placeholder="Monthly Income (Rs.)"
              value={form.monthlyIncome}
              onChange={(e) => updateField("monthlyIncome", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              placeholder="Monthly Expenses (Rs.)"
              value={form.monthlyExpenses}
              onChange={(e) => updateField("monthlyExpenses", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="p-3 rounded-xl bg-light-green text-deep-green text-xs font-bold flex justify-between">
            <span>Net Repayment Capacity:</span>
            <span>Rs. {netCapacity.toLocaleString()} / month</span>
          </div>
          <textarea
            placeholder="Assessment Remarks"
            value={form.assessmentRemarks}
            onChange={(e) => updateField("assessmentRemarks", e.target.value)}
            rows={2}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      )}

      {/* STEP 4: Guarantor Details */}
      {step === 4 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            placeholder="Guarantor Full Name"
            value={form.guarantorName}
            onChange={(e) => updateField("guarantorName", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Guarantor NIC"
            value={form.guarantorNic}
            onChange={(e) => updateField("guarantorNic", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Guarantor Mobile"
            value={form.guarantorPhone}
            onChange={(e) => updateField("guarantorPhone", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Guarantor Address"
            value={form.guarantorAddress}
            onChange={(e) => updateField("guarantorAddress", e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Relationship"
            value={form.guarantorRelationship}
            onChange={(e) => updateField("guarantorRelationship", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      )}

      {/* STEP 5: Documents (Pre-filled from Customer if already uploaded) */}
      {step === 5 && (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Documents already uploaded during customer registration are
            automatically attached below.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { label: "NIC Front", key: "nicFrontUrl" as const },
              { label: "NIC Back", key: "nicBackUrl" as const },
              { label: "Customer + Shop Photo", key: "shopPhotoUrl" as const },
              { label: "Signature", key: "signatureUrl" as const },
            ].map((doc) => (
              <div
                key={doc.key}
                className="p-3 rounded-xl border border-slate-200 space-y-1.5"
              >
                <div className="flex justify-between">
                  <span className="font-bold">{doc.label}</span>
                  {form[doc.key] ? (
                    <span className="text-primary-green font-semibold">
                      ✅ Already on file
                    </span>
                  ) : (
                    <span className="text-amber-600">Missing</span>
                  )}
                </div>
                <input
                  placeholder={`${doc.label} URL`}
                  value={form[doc.key]}
                  onChange={(e) => updateField(doc.key, e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            ))}
          </div>
          <textarea
            placeholder="Professional / Admin Special Notes"
            value={form.notes}
            onChange={(e) => updateField("notes", e.target.value)}
            rows={2}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      )}

      {/* STEP 6: Final Review & Submit */}
      {step === 6 && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
          <p><strong>Customer:</strong> {selectedCustomer?.fullName || "-"} ({selectedCustomer?.customerId || "-"})</p>
          <p><strong>Requested Amount:</strong> Rs. {Number(form.principalAmount || 0).toLocaleString()}</p>
          <p><strong>Purpose:</strong> {form.loanPurpose}</p>
          <p><strong>Duration:</strong> {form.durationDays} Days</p>
          <p><strong>Document Charge:</strong> {form.documentChargePercent}% (Rs. {loanDetails.docChargeAmount.toLocaleString()} on 1st collection day)</p>
          <p><strong>Grace Period:</strong> {form.gracePeriodDays} Days</p>
          <p><strong>Late Interest:</strong> {form.lateInterestRate}% ({form.lateInterestCalculationType}, {form.compoundingMethod})</p>
          <p><strong>Guarantor:</strong> {form.guarantorName || "-"}</p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 disabled:opacity-40"
        >
          ← Previous
        </button>
        {step < 6 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(6, s + 1))}
            className="px-5 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
          >
            Next Step →
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold disabled:opacity-60"
          >
            {saving ? "Submitting..." : "Submit for Approval"}
          </button>
        )}
      </div>
    </form>
  );
}
