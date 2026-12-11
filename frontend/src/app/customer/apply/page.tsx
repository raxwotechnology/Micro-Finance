"use client";

import React, { useMemo, useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/customer", icon: "🏠" },
  { label: "My Loans", href: "/customer/loans", icon: "💳" },
  { label: "Payments", href: "/customer/payments", icon: "📄" },
];

type AppView =
  | "Overview"
  | "New Application"
  | "My Applications"
  | "Pending Applications"
  | "Approved Applications"
  | "Rejected Applications"
  | "Application Documents";

const STEP_TITLES = [
  "Loan Details",
  "Personal Information",
  "Employment & Income",
  "Guarantor Details",
  "Document Uploads",
  "Review & Submit",
];

export default function CustomerLoanApplicationsPage() {
  const [view, setView] = useState<AppView>("Overview");
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [applications, setApplications] = useState<any[]>([]);

  const filteredApps = useMemo(() => {
    if (view === "Pending Applications") return applications.filter((a) => a.category === "Pending");
    if (view === "Approved Applications") return applications.filter((a) => a.category === "Approved");
    if (view === "Rejected Applications") return applications.filter((a) => a.category === "Rejected");
    return applications;
  }, [view, applications]);

  const summary = useMemo(() => {
    return {
      total: applications.length,
      pending: applications.filter((a) => a.category === "Pending").length,
      approved: applications.filter((a) => a.category === "Approved").length,
      rejected: applications.filter((a) => a.category === "Rejected").length,
    };
  }, [applications]);

  return (
    <DashboardShell
      title="Loan Applications"
      subtitle="Manage your loan requests & track approval progress"
      roleLabel="Customer"
      homeHref="/customer"
      bottomNavItems={customerBottomNav}
      showBack
      breadcrumbs={[
        { label: "Customer Portal", href: "/customer" },
        { label: "Loan Applications" },
      ]}
    >
      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total Applications", value: summary.total, accent: "bg-sky-50 text-sky-700" },
          { label: "Pending Applications", value: summary.pending, accent: "bg-amber-50 text-amber-700" },
          { label: "Approved", value: summary.approved, accent: "bg-emerald-50 text-primary-green" },
          { label: "Rejected", value: summary.rejected, accent: "bg-rose-50 text-rose-700" },
        ].map((c) => (
          <div key={c.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className={`text-xl font-extrabold mt-1 inline-block px-2 py-0.5 rounded-lg ${c.accent}`}>{c.value}</p>
          </div>
        ))}
      </section>

      {/* Sub-Navigation Buttons */}
      <div className="flex flex-wrap gap-2 mb-6">
        {(
          [
            "Overview",
            "New Application",
            "My Applications",
            "Pending Applications",
            "Approved Applications",
            "Rejected Applications",
            "Application Documents",
          ] as const
        ).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setView(tab);
              setSubmitted(false);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              view === tab
                ? "bg-deep-green text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:border-primary-green"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview */}
      {view === "Overview" && (
        <div className="space-y-6">
          <div className="bg-white border border-emerald-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-deep-green">Apply for a New Loan</h2>
              <p className="text-xs text-slate-600 mt-1">
                Submit a new loan request with your personal details and supporting documents.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setView("New Application");
                setStep(1);
              }}
              className="px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold shrink-0"
            >
              Start New Application →
            </button>
          </div>

          {/* Application Tracking Workflow */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Application Progress · APP-00045
            </h3>
            <div className="space-y-3">
              {[
                { title: "Application Submitted", status: "Completed", desc: "Customer submitted the application.", badge: "bg-emerald-50 text-emerald-700" },
                { title: "Employee Verification", status: "Completed", desc: "Employee checks personal details and documents.", badge: "bg-emerald-50 text-emerald-700" },
                { title: "Admin Review", status: "In Progress", desc: "Admin evaluates the application and eligibility.", badge: "bg-amber-50 text-amber-700" },
                { title: "Loan Decision", status: "Pending", desc: "Approved or rejected with an appropriate reason.", badge: "bg-slate-100 text-slate-600" },
                { title: "Loan Disbursement", status: "Pending", desc: "Approved funds are disbursed after required checks.", badge: "bg-slate-100 text-slate-600" },
              ].map((item) => (
                <div key={item.title} className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div>
                    <p className="font-bold text-slate-900">{item.title}</p>
                    <p className="text-slate-500">{item.desc}</p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${item.badge}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6-Step New Loan Application */}
      {view === "New Application" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl text-xs">
          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <div className="text-4xl">✅</div>
              <h3 className="text-lg font-extrabold text-deep-green">Application Submitted!</h3>
              <p className="text-slate-600">
                Your application <strong>APP-00046</strong> has been submitted for Employee Verification & Admin Approval.
              </p>
              <button
                type="button"
                onClick={() => setView("My Applications")}
                className="px-5 py-2 rounded-xl bg-primary-green text-white font-semibold"
              >
                Track My Applications
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (step < 6) {
                  setStep(step + 1);
                } else {
                  setSubmitted(true);
                }
              }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-primary-green">
                    Step {step} of 6
                  </p>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {STEP_TITLES[step - 1]}
                  </h3>
                </div>
              </div>

              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Loan Product</label>
                    <select className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option>Personal Loan</option>
                      <option>Small Business Loan</option>
                      <option>Emergency Loan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Requested Loan Amount (LKR) *</label>
                    <input type="number" required defaultValue={50000} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Preferred Loan Duration</label>
                    <select className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option>30 Days</option>
                      <option>60 Days</option>
                      <option>90 Days</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Repayment Frequency</label>
                    <select className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option>Daily</option>
                      <option>Weekly</option>
                      <option>Monthly</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Loan Purpose</label>
                    <input type="text" placeholder="Business inventory / personal need" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
                    <input type="text" required placeholder="As per NIC" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">NIC Number *</label>
                    <input type="text" required placeholder="12-digit NIC" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Date of Birth *</label>
                    <input type="date" required className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Gender *</label>
                    <select required className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option value="">Select</option>
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                    <input type="tel" required placeholder="07xxxxxxxx" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Email Address</label>
                    <input type="email" placeholder="email@example.com" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Permanent Address *</label>
                    <textarea required rows={2} placeholder="No, Street, City" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Employment Type *</label>
                    <select required className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option value="">Select</option>
                      <option>Self-Employed</option>
                      <option>Business Owner</option>
                      <option>Salaried</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Business Name *</label>
                    <input type="text" required placeholder="Your business name" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Business Address *</label>
                    <input type="text" required placeholder="Shop location" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Business Duration *</label>
                    <select required className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option value="">Select</option>
                      <option>Less than 1 year</option>
                      <option>1-2 years</option>
                      <option>2-5 years</option>
                      <option>5+ years</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Monthly Income (LKR) *</label>
                    <input type="number" required placeholder="Estimated monthly income" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Other Income Sources</label>
                    <input type="text" placeholder="Optional" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Guarantor Name *</label>
                    <input type="text" required placeholder="Full name" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Guarantor NIC *</label>
                    <input type="text" required placeholder="12-digit NIC" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Relationship *</label>
                    <select required className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                      <option value="">Select</option>
                      <option>Spouse</option>
                      <option>Parent</option>
                      <option>Sibling</option>
                      <option>Friend</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                    <input type="tel" required placeholder="07xxxxxxxx" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Guarantor Address *</label>
                    <textarea required rows={2} placeholder="Residential address" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <p className="text-slate-600">Upload the following documents to complete your application:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { id: "nicFront", label: "NIC Front Copy", required: true },
                      { id: "nicBack", label: "NIC Back Copy", required: true },
                      { id: "shopPhoto", label: "Shop Photograph", required: true },
                      { id: "incomeProof", label: "Income Proof", required: false },
                    ].map((doc) => (
                      <div key={doc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-slate-700 text-xs">📄 {doc.label}</span>
                          {doc.required && <span className="text-[10px] font-bold text-rose-600">Required</span>}
                        </div>
                        <label className="block">
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-green file:text-white hover:file:bg-deep-green cursor-pointer"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-deep-green">
                  Ready to submit your loan application for verification and Admin approval.
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() => setStep(step - 1)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold disabled:opacity-40"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold"
                >
                  {step === 6 ? "Submit Application" : "Continue →"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* My Applications / Filtered Lists */}
      {(view === "My Applications" ||
        view === "Pending Applications" ||
        view === "Approved Applications" ||
        view === "Rejected Applications") && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Application ID</th>
                  <th className="py-3 px-4">Applied Date</th>
                  <th className="py-3 px-4">Loan Type</th>
                  <th className="py-3 px-4">Requested Amount</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApps.length > 0 ? filteredApps.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-bold text-deep-green">{a.id}</td>
                    <td className="py-3 px-4">{a.date}</td>
                    <td className="py-3 px-4 font-semibold">{a.type}</td>
                    <td className="py-3 px-4 font-bold">{a.amount}</td>
                    <td className="py-3 px-4">{a.duration}</td>
                    <td className="py-3 px-4 font-semibold">{a.status}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setView("Overview")}
                        className="text-primary-green font-semibold hover:underline"
                      >
                        Track Status
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">No applications found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Application Documents */}
      {view === "Application Documents" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-xs space-y-4">
          <h3 className="text-base font-bold text-deep-green">Application Documents</h3>
          <p className="text-slate-600">Upload required documents for your loan application. Files should be in PDF, JPG, or PNG format.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { id: "nicFront", label: "NIC Front Copy", required: true },
              { id: "nicBack", label: "NIC Back Copy", required: true },
              { id: "shopPhoto", label: "Shop Photograph", required: true },
              { id: "incomeProof", label: "Income Proof", required: false },
              { id: "guarantorNic", label: "Guarantor NIC", required: false },
              { id: "other", label: "Other Documents", required: false },
            ].map((doc) => (
              <div key={doc.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-700">📄 {doc.label}</span>
                  {doc.required && <span className="text-[10px] font-bold text-rose-600">Required</span>}
                </div>
                <label className="block mt-2">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-green file:text-white hover:file:bg-deep-green cursor-pointer"
                  />
                </label>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-slate-200">
            <button
              type="button"
              className="px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
            >
              Save Documents
            </button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
