"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { toSLDate } from "@/lib/dates";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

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

const STEP_TITLES = ["Loan Details", "Guarantor Details", "Review & Submit"];

const EMPTY_FORM = {
  loanProductId: "",
  amount: "",
  durationDays: "60",
  purpose: "",
  guarantorName: "",
  guarantorNic: "",
  guarantorRelationship: "",
  guarantorPhone: "",
  guarantorAddress: "",
};

const STATUS_LABELS: Record<string, { label: string; category: string }> = {
  pending: { label: "Waiting for approval", category: "Pending" },
  approved: { label: "Approved, waiting for payout", category: "Approved" },
  active: { label: "Paid out (active loan)", category: "Approved" },
  overdue: { label: "Paid out (active loan)", category: "Approved" },
  completed: { label: "Completed", category: "Approved" },
  settled: { label: "Settled", category: "Approved" },
  rejected: { label: "Rejected", category: "Rejected" },
  cancelled: { label: "Cancelled", category: "Rejected" },
};

function progressSteps(status: string) {
  const isRejected = status === "rejected" || status === "cancelled";
  const isPaidOut = ["active", "overdue", "completed", "settled"].includes(status);
  const isApproved = status === "approved" || isPaidOut;
  return [
    { title: "Application Submitted", desc: "Your request was sent to the office.", state: "Completed" },
    {
      title: "Loan Decision",
      desc: "The office checks your details and decides.",
      state: isRejected ? "Rejected" : isApproved ? "Completed" : "In Progress",
    },
    {
      title: "Loan Disbursement",
      desc: "The approved amount is paid to you.",
      state: isPaidOut ? "Completed" : isApproved ? "In Progress" : "Pending",
    },
  ];
}

const STATE_BADGES: Record<string, string> = {
  Completed: "bg-emerald-50 text-emerald-700",
  "In Progress": "bg-amber-50 text-amber-700",
  Rejected: "bg-rose-50 text-rose-700",
  Pending: "bg-slate-100 text-slate-600",
};

export default function CustomerLoanApplicationsPage() {
  const [view, setView] = useState<AppView>("Overview");
  const [step, setStep] = useState(1);
  const [submittedId, setSubmittedId] = useState("");
  const [applications, setApplications] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [trackedId, setTrackedId] = useState("");

  const loadApplications = async () => {
    try {
      const res = await fetch(`${API_URL}/loans`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setApplications(
        (data.loans || []).map((l: any) => ({
          id: l.loanId,
          date: l.createdAt ? toSLDate(l.createdAt) : "-",
          type: l.loanProductId?.name || "General Loan",
          amount: `Rs. ${Number(l.principalAmount || 0).toLocaleString()}`,
          duration: `${l.durationDays} Days`,
          rawStatus: l.status,
          reason: l.approvalNotes || "",
          status: STATUS_LABELS[l.status]?.label || l.status,
          category: STATUS_LABELS[l.status]?.category || "Pending",
        }))
      );
    } catch {
      setError("Could not load your applications.");
    }
  };

  useEffect(() => {
    loadApplications();
    fetch(`${API_URL}/loan-products`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
  }, []);

  const updateField = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const product = products.find((p) => p._id === form.loanProductId);
  const tracked = applications.find((a) => a.id === trackedId) || applications[0];

  const submitApplication = async () => {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/loans`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          loanProductId: form.loanProductId || undefined,
          principalAmount: Number(form.amount),
          durationDays: Number(form.durationDays),
          guarantorName: form.guarantorName,
          guarantorNic: form.guarantorNic,
          guarantorPhone: form.guarantorPhone,
          guarantorAddress: form.guarantorAddress,
          guarantorRelationship: form.guarantorRelationship,
          notes: form.purpose,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your application.");
        return;
      }
      setSubmittedId(data.loan.loanId);
      setTrackedId(data.loan.loanId);
      setForm(EMPTY_FORM);
      setStep(1);
      await loadApplications();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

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
              setSubmittedId("");
              setError("");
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

      {error && (
        <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Overview */}
      {view === "Overview" && (
        <div className="space-y-6">
          <div className="bg-white border border-emerald-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-deep-green">Apply for a New Loan</h2>
              <p className="text-xs text-slate-600 mt-1">
                Send a loan request to the office and follow its progress here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setView("New Application");
                setSubmittedId("");
                setStep(1);
              }}
              className="px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold shrink-0"
            >
              Start New Application →
            </button>
          </div>

          {/* Application Tracking Workflow */}
          {tracked && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs">
              <h3 className="text-base font-bold text-slate-900 mb-1">
                Application Progress · {tracked.id}
              </h3>
              <p className="text-slate-500 mb-4">
                {tracked.amount} · {tracked.duration} · {tracked.status}
              </p>
              <div className="space-y-3">
                {progressSteps(tracked.rawStatus).map((item) => (
                  <div key={item.title} className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-900">{item.title}</p>
                      <p className="text-slate-500">{item.desc}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${STATE_BADGES[item.state]}`}>
                      {item.state}
                    </span>
                  </div>
                ))}
              </div>
              {tracked.category === "Rejected" && tracked.reason && (
                <p className="mt-3 text-rose-700">Reason: {tracked.reason}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* New Loan Application */}
      {view === "New Application" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl text-xs">
          {submittedId ? (
            <div className="text-center py-6 space-y-3">
              <div className="text-4xl">✅</div>
              <h3 className="text-lg font-extrabold text-deep-green">Application Submitted!</h3>
              <p className="text-slate-600">
                Your application <strong>{submittedId}</strong> has been sent to the office for approval.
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
                if (step < STEP_TITLES.length) {
                  setStep(step + 1);
                } else {
                  void submitApplication();
                }
              }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-primary-green">
                    Step {step} of {STEP_TITLES.length}
                  </p>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {STEP_TITLES[step - 1]}
                  </h3>
                </div>
              </div>

              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="apply-product" className="block font-semibold text-slate-600 mb-1">Loan Product</label>
                    <select
                      id="apply-product"
                      value={form.loanProductId}
                      onChange={(e) => {
                        const chosen = products.find((p) => p._id === e.target.value);
                        setForm((prev) => ({
                          ...prev,
                          loanProductId: e.target.value,
                          durationDays: chosen ? String(chosen.durationDays) : prev.durationDays,
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">General Loan</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.durationDays} Days)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="apply-amount" className="block font-semibold text-slate-600 mb-1">Requested Loan Amount (LKR) *</label>
                    <input id="apply-amount" type="number" required min={1} placeholder="50000" value={form.amount} onChange={(e) => updateField("amount", e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label htmlFor="apply-duration" className="block font-semibold text-slate-600 mb-1">Loan Duration</label>
                    <select
                      id="apply-duration"
                      value={form.durationDays}
                      disabled={!!product}
                      onChange={(e) => updateField("durationDays", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50"
                    >
                      {[...new Set(["30", "60", "90", form.durationDays])].map((d) => (
                        <option key={d} value={d}>{d} Days</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="block font-semibold text-slate-600 mb-1">Repayment Frequency</span>
                    <p className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">Daily</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="apply-purpose" className="block font-semibold text-slate-600 mb-1">Loan Purpose</label>
                    <input id="apply-purpose" type="text" placeholder="Business inventory / personal need" value={form.purpose} onChange={(e) => updateField("purpose", e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="apply-g-name" className="block font-semibold text-slate-600 mb-1">Guarantor Name *</label>
                    <input id="apply-g-name" type="text" required placeholder="Full name" value={form.guarantorName} onChange={(e) => updateField("guarantorName", e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label htmlFor="apply-g-nic" className="block font-semibold text-slate-600 mb-1">Guarantor NIC *</label>
                    <input id="apply-g-nic" type="text" required placeholder="NIC number" value={form.guarantorNic} onChange={(e) => updateField("guarantorNic", e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div>
                    <label htmlFor="apply-g-rel" className="block font-semibold text-slate-600 mb-1">Relationship *</label>
                    <select
                      id="apply-g-rel"
                      required
                      value={form.guarantorRelationship}
                      onChange={(e) => updateField("guarantorRelationship", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select</option>
                      <option>Spouse</option>
                      <option>Parent</option>
                      <option>Sibling</option>
                      <option>Friend</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="apply-g-phone" className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                    <input id="apply-g-phone" type="tel" required placeholder="07xxxxxxxx" value={form.guarantorPhone} onChange={(e) => updateField("guarantorPhone", e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="apply-g-address" className="block font-semibold text-slate-600 mb-1">Guarantor Address *</label>
                    <input id="apply-g-address" type="text" required placeholder="Residential address" value={form.guarantorAddress} onChange={(e) => updateField("guarantorAddress", e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <dl className="divide-y divide-slate-100">
                    {[
                      ["Loan Product", product?.name || "General Loan"],
                      ["Amount", `Rs. ${Number(form.amount || 0).toLocaleString()}`],
                      ["Duration", `${form.durationDays} Days (daily payments)`],
                      ["Purpose", form.purpose || "-"],
                      ["Guarantor", `${form.guarantorName} (${form.guarantorNic})`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4 py-2">
                        <dt className="text-slate-500">{label}</dt>
                        <dd className="font-semibold text-slate-900 text-right">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-deep-green">
                    The office uses the personal and business details already on your profile.
                    Please bring your documents to the office or give them to your collection officer.
                  </p>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  disabled={step === 1 || submitting}
                  onClick={() => setStep(step - 1)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold disabled:opacity-40"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-50"
                >
                  {submitting
                    ? "Submitting..."
                    : step === STEP_TITLES.length
                      ? "Submit Application"
                      : "Continue →"}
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
                        onClick={() => {
                          setTrackedId(a.id);
                          setView("Overview");
                        }}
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
          <p className="text-slate-600">
            Please bring these documents to the office or give them to your collection officer.
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              ["NIC Front Copy", true],
              ["NIC Back Copy", true],
              ["Shop Photograph", true],
              ["Income Proof", false],
              ["Guarantor NIC", false],
            ].map(([label, isRequired]) => (
              <li
                key={String(label)}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <span className="font-semibold text-slate-700">📄 {label}</span>
                {isRequired && <span className="text-[10px] font-bold text-rose-600">Required</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashboardShell>
  );
}
