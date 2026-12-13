"use client";

import React, { useState } from "react";

interface Props {
  onSuccess: () => void;
}

const BUSINESS_TYPES = [
  "Grocery Shop",
  "Textile Shop",
  "Restaurant",
  "Hardware Shop",
  "Salon",
  "Mobile Shop",
  "Food Shop",
  "Other",
];

const PROVINCES = [
  "Western",
  "Central",
  "Southern",
  "North Western",
  "Sabaragamuwa",
  "Uva",
  "North Central",
  "Eastern",
  "Northern",
];

export function CustomerRegistrationWizard({ onSuccess }: Props) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [createdCustomerId, setCreatedCustomerId] = useState("");

  const [form, setForm] = useState({
    // Step 1: Personal
    fullName: "",
    nameWithInitials: "",
    nic: "",
    dateOfBirth: "",
    gender: "Male",
    maritalStatus: "Married",
    phone: "",
    whatsappNumber: "",
    email: "",
    nationality: "Sri Lankan",
    occupation: "",
    registrationDate: new Date().toISOString().split("T")[0],

    // Step 2: Address & Contact
    address: "",
    district: "",
    province: "Western",
    postalCode: "",
    secondaryPhone: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyRelationship: "",

    // Step 3: Business
    businessName: "",
    businessType: "Grocery Shop",
    businessAddress: "",
    businessPhone: "",
    businessOwner: "",
    businessStartDate: "",
    dailyIncome: "",
    businessStatus: "Active",
    shopVerificationDate: new Date().toISOString().split("T")[0],
    shopVerifiedBy: "",

    // Step 4: Financial & Guarantor
    monthlyIncome: "",
    otherIncome: "",
    monthlyExpenses: "",
    guarantorFullName: "",
    guarantorNic: "",
    guarantorPhone: "",
    guarantorAddress: "",
    guarantorRelationship: "",

    // Step 5: Assignment & Documents
    collectionOfficer: "",
    assignedDate: new Date().toISOString().split("T")[0],
    locationArea: "",
    adminRemarks: "",
    nicFrontUrl: "",
    nicBackUrl: "",
    shopPhotoUrl: "",
    shopWithCustomerUrl: "",
    signatureUrl: "",
    otherDocUrl: "",
  });

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function isValidNIC(nic: string) {
    const trimmed = nic.trim();
    return /^[0-9]{9}[vVxX]$/.test(trimmed) || /^[0-9]{12}$/.test(trimmed);
  }

  function handleNext() {
    setError("");
    if (step === 1) {
      if (!form.fullName || !form.nic || !form.phone) {
        setError("Full Name, NIC Number, and Mobile Number are required.");
        return;
      }
      if (!isValidNIC(form.nic)) {
        setError("Invalid Sri Lankan NIC format (e.g. 951234567V or 199512345678).");
        return;
      }
    }
    if (step === 2 && !form.address) {
      setError("Residential Address is required.");
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          guarantor: {
            fullName: form.guarantorFullName,
            nic: form.guarantorNic,
            phone: form.guarantorPhone,
            address: form.guarantorAddress,
            relationship: form.guarantorRelationship,
          },
          documents: {
            nicFrontUrl: form.nicFrontUrl,
            nicBackUrl: form.nicBackUrl,
            shopPhotoUrl: form.shopPhotoUrl,
            shopWithCustomerUrl: form.shopWithCustomerUrl,
            signatureUrl: form.signatureUrl,
            otherDocUrl: form.otherDocUrl,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to register customer.");
        return;
      }
      setCreatedCustomerId(data.customer.customerId);
    } catch {
      setError("Network error while saving customer.");
    } finally {
      setSaving(false);
    }
  }

  const netCapacity =
    (Number(form.monthlyIncome) || 0) +
    (Number(form.otherIncome) || 0) -
    (Number(form.monthlyExpenses) || 0);

  if (createdCustomerId) {
    return (
      <div className="bg-white border border-emerald-200 rounded-2xl p-6 max-w-2xl space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-light-green text-deep-green flex items-center justify-center text-2xl font-bold">
          ✓
        </div>
        <h3 className="text-xl font-extrabold text-deep-green">
          Registration Complete!
        </h3>
        <p className="text-sm text-slate-600">
          Customer <strong>{form.fullName}</strong> has been registered with
          unique ID:{" "}
          <span className="font-mono font-bold text-deep-green">
            {createdCustomerId}
          </span>
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-light-green text-deep-green text-sm font-semibold"
          >
            🖨️ Print Registration Summary
          </button>
          <button
            type="button"
            onClick={onSuccess}
            className="px-4 py-2 rounded-xl bg-primary-green text-white text-sm font-semibold"
          >
            View All Customers
          </button>
        </div>
      </div>
    );
  }

  const stepTitles = [
    "1. Personal Info",
    "2. Address & Contact",
    "3. Business / Shop",
    "4. Financial Capacity",
    "5. Assignment & Docs",
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 max-w-4xl"
    >
      {/* Stepper */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-100">
        {stepTitles.map((title, idx) => {
          const num = idx + 1;
          return (
            <button
              key={title}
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
              {title}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* STEP 1: Personal Information */}
      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            disabled
            value="Auto-Generated (CUST-XXXX)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500"
          />
          <input
            required
            placeholder="Full Name *"
            value={form.fullName}
            onChange={(e) => updateField("fullName", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Name with Initials"
            value={form.nameWithInitials}
            onChange={(e) => updateField("nameWithInitials", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            placeholder="NIC Number * (e.g. 951234567V)"
            value={form.nic}
            onChange={(e) => updateField("nic", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">
              Date of Birth
            </label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => updateField("dateOfBirth", e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <select
            value={form.gender}
            onChange={(e) => updateField("gender", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <select
            value={form.maritalStatus}
            onChange={(e) => updateField("maritalStatus", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="Single">Single</option>
            <option value="Married">Married</option>
            <option value="Other">Other</option>
          </select>
          <input
            required
            placeholder="Mobile Number *"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="WhatsApp Number"
            value={form.whatsappNumber}
            onChange={(e) => updateField("whatsappNumber", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Occupation"
            value={form.occupation}
            onChange={(e) => updateField("occupation", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">
              Registration Date
            </label>
            <input
              type="date"
              value={form.registrationDate}
              onChange={(e) => updateField("registrationDate", e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
      )}

      {/* STEP 2: Residential Address & Contact */}
      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            required
            placeholder="Residential Address *"
            value={form.address}
            onChange={(e) => updateField("address", e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="District"
            value={form.district}
            onChange={(e) => updateField("district", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.province}
            onChange={(e) => updateField("province", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p} Province
              </option>
            ))}
          </select>
          <input
            placeholder="Postal Code"
            value={form.postalCode}
            onChange={(e) => updateField("postalCode", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Secondary Contact Number"
            value={form.secondaryPhone}
            onChange={(e) => updateField("secondaryPhone", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Emergency Contact Name"
            value={form.emergencyContactName}
            onChange={(e) =>
              updateField("emergencyContactName", e.target.value)
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Emergency Contact Number"
            value={form.emergencyContactPhone}
            onChange={(e) =>
              updateField("emergencyContactPhone", e.target.value)
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Relationship"
            value={form.emergencyRelationship}
            onChange={(e) =>
              updateField("emergencyRelationship", e.target.value)
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      )}

      {/* STEP 3: Business / Shop Information */}
      {step === 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            placeholder="Business / Shop Name"
            value={form.businessName}
            onChange={(e) => updateField("businessName", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.businessType}
            onChange={(e) => updateField("businessType", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {BUSINESS_TYPES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <input
            placeholder="Business Address"
            value={form.businessAddress}
            onChange={(e) => updateField("businessAddress", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Business Phone"
            value={form.businessPhone}
            onChange={(e) => updateField("businessPhone", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Business Owner"
            value={form.businessOwner}
            onChange={(e) => updateField("businessOwner", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="number"
            placeholder="Daily Income (Rs.)"
            value={form.dailyIncome}
            onChange={(e) => updateField("dailyIncome", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Shop Front Photo URL (Cloudinary)"
            value={form.shopPhotoUrl}
            onChange={(e) => updateField("shopPhotoUrl", e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Verified By (Employee Name)"
            value={form.shopVerifiedBy}
            onChange={(e) => updateField("shopVerifiedBy", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      )}

      {/* STEP 4: Financial & Personal Verification */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="number"
              placeholder="Monthly Income (Rs.)"
              value={form.monthlyIncome}
              onChange={(e) => updateField("monthlyIncome", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              placeholder="Other Income (Rs.)"
              value={form.otherIncome}
              onChange={(e) => updateField("otherIncome", e.target.value)}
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
          <div className="p-4 rounded-2xl bg-light-green border border-emerald-200 flex items-center justify-between">
            <span className="text-sm font-semibold text-deep-green">
              Estimated Net Repayment Capacity
            </span>
            <span className="text-lg font-extrabold text-deep-green">
              Rs. {netCapacity.toLocaleString()} / month
            </span>
          </div>

          <h4 className="text-sm font-bold text-slate-800 pt-2">
            Guarantor Details
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              placeholder="Guarantor Full Name"
              value={form.guarantorFullName}
              onChange={(e) => updateField("guarantorFullName", e.target.value)}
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
              placeholder="Relationship to Customer"
              value={form.guarantorRelationship}
              onChange={(e) =>
                updateField("guarantorRelationship", e.target.value)
              }
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
      )}

      {/* STEP 5: Assignment, Documents & Review */}
      {step === 5 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              placeholder="Collection Officer"
              value={form.collectionOfficer}
              onChange={(e) => updateField("collectionOfficer", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Assigned Area"
              value={form.locationArea}
              onChange={(e) => updateField("locationArea", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="NIC Front URL"
              value={form.nicFrontUrl}
              onChange={(e) => updateField("nicFrontUrl", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="NIC Back URL"
              value={form.nicBackUrl}
              onChange={(e) => updateField("nicBackUrl", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Shop With Customer Photo URL"
              value={form.shopWithCustomerUrl}
              onChange={(e) =>
                updateField("shopWithCustomerUrl", e.target.value)
              }
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Signature URL"
              value={form.signatureUrl}
              onChange={(e) => updateField("signatureUrl", e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <textarea
            placeholder="Admin Remarks"
            value={form.adminRemarks}
            onChange={(e) => updateField("adminRemarks", e.target.value)}
            rows={2}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 disabled:opacity-40"
        >
          ← Previous
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-5 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white text-sm font-semibold"
          >
            Next Step →
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? "Saving..." : "Confirm & Save Customer"}
          </button>
        )}
      </div>
    </form>
  );
}
