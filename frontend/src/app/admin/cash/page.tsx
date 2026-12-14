"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";

const adminBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/admin", icon: "🏠" },
  { label: "Loans", href: "/admin/loans", icon: "💳" },
  { label: "Collections", href: "/admin/collections", icon: "💰" },
  { label: "Finance", href: "/admin/finance", icon: "📊" },
  { label: "Settings", href: "/admin/settings", icon: "⚙️" },
];

export default function AdminCashPage() {
  const [handovers, setHandovers] = useState<any[]>([]);
  const [verifying, setVerifying] = useState<any>(null);
  const [actualCash, setActualCash] = useState("");
  const [remarks, setRemarks] = useState("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [handoverDate, setHandoverDate] = useState("");
  const [cashAmount, setCashAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPendingEmployees, setShowPendingEmployees] = useState(true);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  // Initialize handoverDate to today's date on mount
  useEffect(() => {
    setHandoverDate(new Date().toISOString().split('T')[0]);
  }, []);

  async function loadHandovers() {
    try {
      const res = await fetch(`${apiUrl}/cash-handovers`);
      const data = await res.json();
      setHandovers(data.handovers || []);
    } catch {
      toast.error("Failed to load cash handovers");
    }
  }

  async function loadEmployees() {
    try {
      const res = await fetch(`${apiUrl}/employees`);
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch {
      toast.error("Failed to load employees");
    }
  }

  async function submitHandover() {
    if (!selectedEmployee || !cashAmount) {
      toast.error("Please select an employee and enter cash amount");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/cash-handovers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: selectedEmployee,
          cashHandedOver: Number(cashAmount),
          handoverDate,
        }),
      });
      const data = await res.json();
      if (data.handover) {
        setCashAmount("");
        setSelectedEmployee("");
        await loadHandovers();
        toast.success("Cash handover submitted successfully");
      } else {
        toast.error(data.error || "Failed to submit handover");
      }
    } catch (error) {
      toast.error("Failed to submit handover");
    } finally {
      setIsSubmitting(false);
    }
  }

  const getPendingEmployees = () => {
    const handoverEmployeeIds = handovers
      .filter(h => {
        if (!h.handoverDate) return false;
        const d = new Date(h.handoverDate);
        if (isNaN(d.getTime())) return false;
        const handoverDateStr = d.toISOString().split('T')[0];
        return handoverDateStr === handoverDate;
      })
      .map(h => h.employeeId?._id?.toString() || h.employeeId?.toString());
    return employees.filter(emp => !handoverEmployeeIds.includes(emp._id?.toString()));
  };

  const pendingEmployees = getPendingEmployees();

  useEffect(() => {
    loadHandovers();
    loadEmployees();
  }, []);

  useEffect(() => {
    loadHandovers();
  }, [handoverDate]);

  return (
    <DashboardShell
      title="Cash Management"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
    >
      <p className="text-xs text-slate-500 mb-3">
        <Link href="/admin" className="hover:text-primary-green">
          Dashboard
        </Link>{" "}
        / <span className="text-slate-800 font-medium">Cash Management</span>
      </p>

      {/* Cash Handover Form */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4">Submit Cash Handover</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Employee</label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            >
              <option value="">Select Employee</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              value={handoverDate}
              onChange={(e) => setHandoverDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Cash Amount (Rs.)</label>
            <input
              type="number"
              value={cashAmount}
              onChange={(e) => setCashAmount(e.target.value)}
              placeholder="Enter amount"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button
            onClick={submitHandover}
            disabled={isSubmitting}
            className="px-6"
          >
            {isSubmitting ? "Submitting..." : "Submit Handover"}
          </Button>
        </div>
      </div>

      {/* Pending Employees Section */}
      {showPendingEmployees && pendingEmployees.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-amber-900">
              Pending Handovers ({pendingEmployees.length})
            </h2>
            <button
              onClick={() => setShowPendingEmployees(false)}
              className="text-xs text-amber-700 hover:text-amber-900 font-medium"
            >
              Hide
            </button>
          </div>
          <p className="text-xs text-amber-700 mb-3">
            These employees haven't submitted cash handover for {handoverDate}:
          </p>
          <div className="flex flex-wrap gap-2">
            {pendingEmployees.map((emp) => (
              <div
                key={emp._id}
                className="bg-white border border-amber-300 rounded-lg px-3 py-2 text-sm font-medium text-amber-800"
              >
                {emp.name}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Show Pending Button */}
      {!showPendingEmployees && pendingEmployees.length > 0 && (
        <button
          onClick={() => setShowPendingEmployees(true)}
          className="w-full mb-5 py-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-sm font-semibold hover:bg-amber-100 transition-colors"
        >
          Show Pending Employees ({pendingEmployees.length})
        </button>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Employee Cash Handovers ({handovers.length})
          </h2>
        </div>

        <table className="w-full text-left border-collapse text-xs min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="p-3.5">Handover ID</th>
              <th className="p-3.5">Employee</th>
              <th className="p-3.5">Submitted Amount</th>
              <th className="p-3.5">Actual Received</th>
              <th className="p-3.5">Difference</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {handovers.map((h) => (
              <tr key={h._id}>
                <td className="p-3.5 font-mono font-semibold text-deep-green">
                  {h.handoverId}
                </td>
                <td className="p-3.5 font-semibold text-slate-900">
                  {h.employeeId?.name || "Unknown"}
                </td>
                <td className="p-3.5 font-semibold">
                  Rs. {h.cashHandedOver.toLocaleString()}
                </td>
                <td className="p-3.5">
                  {h.cashActuallyReceived !== undefined
                    ? `Rs. ${h.cashActuallyReceived.toLocaleString()}`
                    : "-"}
                </td>
                <td className="p-3.5 font-semibold text-red-600">
                  {h.differenceAmount ? `Rs. ${h.differenceAmount}` : "0"}
                </td>
                <td className="p-3.5 text-slate-500">
                  {new Date(h.handoverDate).toLocaleDateString()}
                </td>
                <td className="p-3.5">
                  <span className={`px-2.5 py-1 rounded-full capitalize font-semibold ${
                    h.status === "pending" ? "bg-amber-100 text-amber-700" :
                    h.status === "verified" ? "bg-emerald-100 text-emerald-700" :
                    "bg-rose-100 text-rose-700"
                  }`}>
                    {h.status.replace("_", " ")}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  {h.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => {
                        setVerifying(h);
                        setActualCash(String(h.cashHandedOver));
                        setRemarks("");
                      }}
                      className="px-3 py-1 rounded-lg bg-primary-green text-white font-semibold"
                    >
                      Verify Cash
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {handovers.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-sm text-slate-500">
                  No cash handovers submitted yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {verifying && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Verify Handover · {verifying.handoverId}
              </h3>
              <button
                type="button"
                onClick={() => setVerifying(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Submitted Amount:{" "}
              <strong>Rs. {verifying.cashHandedOver.toLocaleString()}</strong>
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cash Actually Received (Rs.)
              </label>
              <input
                type="number"
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <textarea
              placeholder="Admin Remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={2}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await fetch(`${apiUrl}/cash-handovers`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      handoverId: verifying._id,
                      status: "verified",
                      cashActuallyReceived: Number(actualCash),
                      remarks,
                    }),
                  });
                  const data = await res.json();
                  if (data.handover) {
                    setVerifying(null);
                    await loadHandovers();
                    toast.success("Handover verified successfully");
                  } else {
                    toast.error(data.error || "Failed to verify handover");
                  }
                } catch (error) {
                  toast.error("Failed to verify handover");
                }
              }}
              className="w-full py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
            >
              Confirm Verification
            </button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
