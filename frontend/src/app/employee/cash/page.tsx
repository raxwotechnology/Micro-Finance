"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Collect", href: "/employee/collections", icon: "💰" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Cash", href: "/employee/cash", icon: "🏦" },
];

interface HandoverItem {
  _id: string;
  handoverId: string;
  cashHandedOver: number;
  status: string;
  handoverDate: string;
}

export default function EmployeeCashPage() {
  const [handovers, setHandovers] = useState<HandoverItem[]>([]);
  const [cashHandedOver, setCashHandedOver] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  async function loadHandovers() {
    try {
      const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const employeeId = user?.id || user?._id;

      const url = employeeId 
        ? `${apiUrl}/cash-handovers?employeeId=${employeeId}`
        : `${apiUrl}/cash-handovers`;
        
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      setHandovers(data.handovers || []);
    } catch (error) {
      console.error("Error loading handovers:", error);
      toast.error("Failed to load handovers");
    }
  }

  useEffect(() => {
    loadHandovers();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(cashHandedOver);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Enter a valid cash amount");
      return;
    }
    setSaving(true);
    try {
      const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const employeeId = user?.id || user?._id;
      if (!employeeId) {
        toast.error("Employee session not found");
        return;
      }

      const res = await fetch(`${apiUrl}/cash-handovers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          cashHandedOver: Number(cashHandedOver),
          remarks,
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit handover");
      }

      setCashHandedOver("");
      setRemarks("");
      toast.success("Cash handover submitted successfully");
      await loadHandovers();
    } catch (error) {
      console.error("Error submitting handover:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit handover");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      title="Cash Handover"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 space-y-3"
      >
        <h2 className="text-sm font-semibold text-slate-800">
          Submit Cash Handover
        </h2>
        <input
          type="number"
          required
          min="1"
          placeholder="Cash Amount to Hand Over (Rs.)"
          value={cashHandedOver}
          onChange={(e) => setCashHandedOver(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <input
          placeholder="Remarks (optional)"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold text-sm"
        >
          {saving ? "Submitting..." : "Request Handover"}
        </button>
      </form>

      <div className="space-y-3">
        {handovers.length === 0 ? (
          <p className="text-slate-500 text-center py-4">No handovers found</p>
        ) : (
          handovers.map((h) => (
            <div
              key={h._id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {h.handoverId} · Rs. {h.cashHandedOver.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(h.handoverDate).toLocaleDateString()}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-light-green text-deep-green capitalize">
                {h.status}
              </span>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
