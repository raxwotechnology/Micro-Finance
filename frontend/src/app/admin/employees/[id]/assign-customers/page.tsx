"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";

const empBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Employee Hub", href: "/admin/modules/employee-management", icon: "🧑‍💼" },
  { label: "All Staff", href: "/admin/employees", icon: "📋" },
  { label: "Assignments", href: "/admin/employees/assignments", icon: "🔗" },
  { label: "Performance", href: "/admin/employees/performance", icon: "📈" },
];

function AssignCustomersPageContent() {
  const params = useParams<{ id: string }>();
  const empId = params.id || "EMP-001";

  const [allCustomers, setAllCustomers] = useState<any[]>([]);
  const [assignedCustomers, setAssignedCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    loadCustomers();
  }, [empId]);

  async function loadCustomers() {
    try {
      setLoading(true);
      const [customersRes, employeeRes] = await Promise.all([
        fetch(`${apiUrl}/customers`),
        fetch(`${apiUrl}/employees/${empId}`),
      ]);
      const customersData = await customersRes.json();
      const employeeData = await employeeRes.json();

      setAllCustomers(customersData.customers || []);
      setAssignedCustomers(employeeData.employee?.assignedCustomers || []);
    } catch (error) {
      console.error("Failed to load customers:", error);
    } finally {
      setLoading(false);
    }
  }

  const filteredCustomers = allCustomers.filter((c) =>
    c.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.customerId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isAssigned = (customerId: string) => {
    return assignedCustomers.some((ac) => ac._id === customerId);
  };

  const toggleAssignment = (customer: any) => {
    if (isAssigned(customer._id)) {
      setAssignedCustomers(assignedCustomers.filter((ac) => ac._id !== customer._id));
    } else {
      setAssignedCustomers([...assignedCustomers, customer]);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`${apiUrl}/employees/${empId}/assign-customers`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedCustomers: assignedCustomers.map((c) => c._id),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to save assignments");
        return;
      }
      window.location.href = `/admin/employees/${empId}`;
    } catch (error) {
      alert("Failed to save assignments");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Assign Customers"
      subtitle={`Manage customer assignments for ${empId}`}
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "All Employees", href: "/admin/employees" },
        { label: empId, href: `/admin/employees/${empId}` },
        { label: "Assign Customers" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Currently Assigned ({assignedCustomers.length})
          </h2>
        </div>
        {assignedCustomers.length === 0 ? (
          <p className="text-sm text-slate-500">No customers assigned yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {assignedCustomers.map((c) => (
              <div
                key={c._id}
                className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-sm"
              >
                <span className="font-semibold text-emerald-800">{c.customerId}</span>
                <span className="text-emerald-700">{c.fullName}</span>
                <button
                  onClick={() => toggleAssignment(c)}
                  className="ml-1 text-emerald-600 hover:text-red-600 font-bold"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">All Customers</h2>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customers..."
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm w-64"
          />
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading customers...</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredCustomers.length === 0 ? (
              <p className="text-sm text-slate-500">No customers found.</p>
            ) : (
              filteredCustomers.map((c) => (
                <div
                  key={c._id}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                    isAssigned(c._id)
                      ? "bg-emerald-50 border-emerald-200"
                      : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                  }`}
                  onClick={() => toggleAssignment(c)}
                >
                  <div>
                    <span className="font-mono font-semibold text-deep-green mr-2">
                      {c.customerId}
                    </span>
                    <span className="font-semibold text-slate-900">{c.fullName}</span>
                  </div>
                  {isAssigned(c._id) && (
                    <span className="text-emerald-600 font-bold">✓</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex justify-end gap-3">
        <Button
          variant="secondary"
          onClick={() => window.location.href = `/admin/employees/${empId}`}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save Assignments"}
        </Button>
      </div>
    </DashboardShell>
  );
}

export default function AssignCustomersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <AssignCustomersPageContent />
    </Suspense>
  );
}
