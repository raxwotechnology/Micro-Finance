"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const salaryBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Salary Hub", href: "/admin/modules/salary-commission", icon: "🏅" },
  { label: "Salaries", href: "/admin/salary", icon: "💰" },
  { label: "Payroll", href: "/admin/salary/payroll", icon: "🧮" },
  { label: "Payslips", href: "/admin/salary/payslips", icon: "📄" },
];

type SalaryRow = {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  isActive?: boolean;
  basicSalary?: number;
  bankAccount?: string;
  bankName?: string;
  salaryEffectiveDate?: string;
};

export default function SalaryManagementPage() {
  const [salaryRows, setSalaryRows] = useState<SalaryRow[]>([]);
  const [selected, setSelected] = useState<SalaryRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editBasic, setEditBasic] = useState(0);
  const [editBankAccount, setEditBankAccount] = useState("");
  const [editBankName, setEditBankName] = useState("");
  const [editEffectiveDate, setEditEffectiveDate] = useState("");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setEditBasic(Number(selected.basicSalary) || 0);
    setEditBankAccount(selected.bankAccount || "");
    setEditBankName(selected.bankName || "");
    setEditEffectiveDate(
      selected.salaryEffectiveDate || new Date().toISOString().split("T")[0]
    );
  }, [selected]);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/employees`);
      const data = await response.json();
      if (data.employees) {
        setSalaryRows(data.employees);
        if (data.employees.length > 0) {
          setSelected(data.employees[0]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch employees:", error);
      toast.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  const saveSalaryProfile = async () => {
    if (!selected?._id) return;
    setSaving(true);
    try {
      const response = await fetch(`${apiUrl}/employees/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          basicSalary: editBasic,
          bankAccount: editBankAccount,
          bankName: editBankName,
          salaryEffectiveDate: editEffectiveDate,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Failed to save salary");
        return;
      }
      toast.success("Salary profile updated");
      const updated = data.employee as SalaryRow;
      setSalaryRows((prev) =>
        prev.map((row) => (row._id === updated._id ? { ...row, ...updated } : row))
      );
      setSelected((prev) => (prev ? { ...prev, ...updated } : updated));
    } catch (error) {
      console.error(error);
      toast.error("Failed to save salary");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Salary Management"
      subtitle="Manage basic salaries, bank accounts & revision history"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={salaryBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Salary & Commission", href: "/admin/modules/salary-commission" },
        { label: "Salary Management" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Basic Salary</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-500">
                    Loading employees...
                  </td>
                </tr>
              ) : salaryRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-500">
                    No employees found
                  </td>
                </tr>
              ) : (
                salaryRows.map((row) => (
                  <tr
                    key={row._id}
                    onClick={() => setSelected(row)}
                    className={`cursor-pointer ${
                      selected?._id === row._id ? "bg-emerald-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-3 px-4 font-bold text-deep-green">
                      {row.name}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      Rs. {(Number(row.basicSalary) || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border font-semibold ${
                          row.isActive !== false
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {row.isActive !== false ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs space-y-3">
          {selected ? (
            <>
              <h3 className="text-base font-bold text-deep-green">
                {selected.name} · Salary Profile
              </h3>
              <div className="flex justify-between">
                <span className="text-slate-500">Employee Name</span>
                <span className="font-semibold">{selected.name}</span>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Basic Salary (Rs.)</label>
                <input
                  type="number"
                  value={editBasic}
                  onChange={(e) => setEditBasic(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Effective Date</label>
                <input
                  type="date"
                  value={editEffectiveDate}
                  onChange={(e) => setEditEffectiveDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={editBankName}
                  onChange={(e) => setEditBankName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  placeholder="Bank name"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Bank Account</label>
                <input
                  type="text"
                  value={editBankAccount}
                  onChange={(e) => setEditBankAccount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  placeholder="Account number"
                />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Frequency</span>
                <span className="font-semibold">Monthly</span>
              </div>
              <button
                type="button"
                onClick={saveSalaryProfile}
                disabled={saving}
                className="w-full mt-2 px-4 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Salary Profile"}
              </button>
              <div className="border-t border-slate-100 pt-2">
                <p className="font-semibold text-slate-700 mb-1">Revision History</p>
                <p className="text-slate-500">
                  • {editEffectiveDate || "N/A"}: Set to Rs.{" "}
                  {editBasic.toLocaleString()} (Approved by Admin)
                </p>
              </div>
            </>
          ) : (
            <p className="text-slate-500 text-center py-8">
              Select an employee to view details
            </p>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
