"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { employeeService, type Employee } from "@/lib/services/employeeService";

const empBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Employee Hub", href: "/admin/modules/employee-management", icon: "🧑‍💼" },
  { label: "All Staff", href: "/admin/employees", icon: "📋" },
  { label: "Assignments", href: "/admin/employees/assignments", icon: "🔗" },
  { label: "Performance", href: "/admin/employees/performance", icon: "📈" },
];

export default function AllEmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (emp: Employee) => {
    if (!window.confirm(`Are you sure you want to delete ${emp.name}?`)) return;
    setDeletingId(emp._id);
    const result = await employeeService.delete(emp._id);
    if (result.error) {
      toast.error(result.error);
    } else {
      setEmployees((prev) => prev.filter((e) => e._id !== emp._id));
      toast.success(`${emp.name} deleted successfully`);
    }
    setDeletingId(null);
  };

  useEffect(() => {
    async function fetchEmployees() {
      setLoading(true);
      const result = await employeeService.getAll();
      if (result.data) {
        setEmployees(Array.isArray(result.data) ? result.data : []);
      } else if ("error" in result && result.error) {
        toast.error(result.error);
      }
      setLoading(false);
    }
    fetchEmployees();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) => {
      return (
        e.name?.toLowerCase().includes(q) ||
        e._id?.toLowerCase().includes(q) ||
        e.phone?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q)
      );
    });
  }, [employees, query]);

  return (
    <DashboardShell
      title="All Employees"
      subtitle="Search, filter & manage staff members"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "All Employees" },
      ]}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-bold text-slate-900">
          Employees ({loading ? "..." : filtered.length})
        </h2>
        <Link
          href="/admin/employees/new"
          className="px-4 py-2 rounded-xl bg-primary-green hover:bg-deep-green text-white text-xs font-semibold"
        >
          ➕ Add Employee
        </Link>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-xs text-xs">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Name or ID..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200"
        />
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-slate-700">Loading employees...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-slate-700">No employees found.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-deep-green">{emp._id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{emp.name}</td>
                    <td className="py-3 px-4 text-slate-600">{emp.phone}</td>
                    <td className="py-3 px-4 text-slate-600">{emp.email}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Link
                        href={`/admin/employees/${emp._id}`}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-deep-green font-semibold"
                      >
                        View
                      </Link>
                      <Link
                        href={`/admin/employees/${emp._id}?edit=1`}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/admin/employees/${emp._id}/assign-customers`}
                        className="px-2.5 py-1 rounded-lg bg-primary-green text-white font-semibold"
                      >
                        Assign Customers
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(emp)}
                        disabled={deletingId === emp._id}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-semibold disabled:opacity-50"
                      >
                        {deletingId === emp._id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardShell>
  );
}
