"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { toSLDate } from "@/lib/dates";

const empBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Employee Hub", href: "/admin/modules/employee-management", icon: "🧑‍💼" },
  { label: "All Staff", href: "/admin/employees", icon: "📋" },
  { label: "Assignments", href: "/admin/employees/assignments", icon: "🔗" },
  { label: "Performance", href: "/admin/employees/performance", icon: "📈" },
];

export default function CustomerAssignmentsPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
  const [employees, setEmployees] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [assignmentDate, setAssignmentDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAssignmentDate(toSLDate());
    async function load() {
      setLoading(true);
      try {
        const [empRes, custRes] = await Promise.all([
          fetch(`${apiUrl}/employees`),
          fetch(`${apiUrl}/customers`),
        ]);
        const empData = await empRes.json();
        const custData = await custRes.json();
        setEmployees(empData.employees || []);
        setCustomers(custData.customers || []);
        if (empData.employees?.[0]) setEmployeeId(empData.employees[0]._id);
        if (custData.customers?.[0]) setCustomerId(custData.customers[0]._id);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load employees/customers");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [apiUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !customerId) {
      toast.error("Select employee and customer");
      return;
    }
    setSaving(true);
    setSaved(false);
    try {
      const response = await fetch(`${apiUrl}/customers/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerIds: [customerId],
          employeeId,
          remarks: `Assigned on ${assignmentDate}`,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Assignment failed");
        return;
      }
      setSaved(true);
      const assignedEmp = employees.find((emp) => emp._id === employeeId);
      setCustomers((prev) =>
        prev.map((c) =>
          c._id === customerId
            ? { ...c, assignedEmployeeId: assignedEmp || employeeId }
            : c
        )
      );
      toast.success("Customer assignment updated");
    } catch (error) {
      console.error(error);
      toast.error("Assignment failed");
    } finally {
      setSaving(false);
    }
  };

  const selectedCustomer = customers.find((c) => c._id === customerId);

  return (
    <DashboardShell
      title="Customer Assignments"
      subtitle="Assign or transfer customers between field officers"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "Customer Assignments" },
      ]}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl space-y-4 text-xs"
      >
        <h2 className="text-base font-bold text-deep-green">Assign / Transfer Customer</h2>
        {loading && <p className="text-slate-500">Loading data...</p>}
        {saved && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-deep-green font-semibold">
            ✅ Customer assignment updated successfully!
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Employee</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              required
            >
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Customer</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              required
            >
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.customerId} · {c.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Current Assignment
            </label>
            <input
              type="text"
              readOnly
              value={
                selectedCustomer?.assignedEmployeeId?.name ||
                selectedCustomer?.assignedEmployeeId ||
                "Unassigned"
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Assignment Date
            </label>
            <input
              type="date"
              value={assignmentDate}
              onChange={(e) => setAssignmentDate(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-xl bg-primary-green text-white font-semibold disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Assignment"}
          </button>
        </div>
      </form>
    </DashboardShell>
  );
}
