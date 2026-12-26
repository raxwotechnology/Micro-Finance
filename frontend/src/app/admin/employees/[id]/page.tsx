"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";
import { employeeService } from "@/lib/services/employeeService";
import { toSLDate } from "@/lib/dates";

const empBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Employee Hub", href: "/admin/modules/employee-management", icon: "🧑‍💼" },
  { label: "All Staff", href: "/admin/employees", icon: "📋" },
  { label: "Assignments", href: "/admin/employees/assignments", icon: "🔗" },
  { label: "Performance", href: "/admin/employees/performance", icon: "📈" },
];

function EmployeeProfilePageContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const empId = params.id || "EMP-001";
  const isEditMode = searchParams.get("edit") === "1";

  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    nic: "",
    joiningDate: "",
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    basicSalary: 25000,
    bankName: "",
    bankBranch: "",
    bankAccount: "",
    password: "",
    isActive: true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteEmployee = async () => {
    const empName = employee?.name || empId;
    if (!window.confirm(`Are you sure you want to delete ${empName}?`)) return;
    setIsDeleting(true);
    try {
      const result = await employeeService.delete(empId);
      if (result.error) {
        alert(result.error);
        return;
      }
      window.location.href = "/admin/employees";
    } catch {
      alert("Failed to delete employee");
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    loadEmployee();
  }, [empId]);

  async function loadEmployee() {
    try {
      setLoading(true);
      const result = await employeeService.getById(empId);
      if (result.data) {
        const emp = "employee" in result.data ? result.data.employee : result.data;
        setEmployee(emp);
        setFormData({
          name: emp.name || "",
          nic: emp.nic || "",
          joiningDate: emp.joiningDate || (emp.createdAt ? toSLDate(emp.createdAt) : ""),
          phone: emp.phone || "",
          whatsapp: emp.whatsapp || "",
          email: emp.email || "",
          address: emp.address || "",
          basicSalary: emp.basicSalary ?? 25000,
          bankName: emp.bankName || "",
          bankBranch: emp.bankBranch || "",
          bankAccount: emp.bankAccount || "",
          password: "",
          isActive: emp.isActive !== false,
        });
      }
    } catch (error) {
      console.error("Failed to load employee:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.name?.trim() || !formData.email?.trim() || !formData.phone?.trim()) {
      alert("Full Name, Email, and Mobile Number are required");
      return;
    }
    setIsSaving(true);
    try {
      const payload: Record<string, any> = {
        name: formData.name.trim(),
        nic: formData.nic.trim(),
        joiningDate: formData.joiningDate,
        phone: formData.phone.trim(),
        whatsapp: formData.whatsapp.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        basicSalary: Number(formData.basicSalary) || 0,
        bankName: formData.bankName.trim(),
        bankBranch: formData.bankBranch.trim(),
        bankAccount: formData.bankAccount.trim(),
        isActive: formData.isActive,
      };
      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }
      const result = await employeeService.update(empId, payload);
      if ("error" in result && result.error) {
        alert(result.error);
        return;
      }
      await loadEmployee();
      window.location.href = `/admin/employees/${empId}`;
    } catch (error) {
      alert("Failed to save employee");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell
      title={employee?.name || empId}
      subtitle={employee?.isActive ? "Active" : "Inactive"}
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "All Employees", href: "/admin/employees" },
        { label: empId },
      ]}
    >
      {loading ? (
        <div className="p-8 text-center text-slate-500">Loading employee...</div>
      ) : (
        <>
      {/* Profile KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Assigned Customers</p>
          <p className="text-2xl font-extrabold text-deep-green mt-1">
            {employee?.assignedCustomers?.length || 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Status</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {employee?.isActive ? "Active" : "Inactive"}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Role</p>
          <p className="text-2xl font-extrabold text-primary-green mt-1 capitalize">
            {employee?.role || "Employee"}
          </p>
        </div>
      </div>

      {/* Edit Mode — matches Add Employee form */}
      {isEditMode ? (
        <form onSubmit={handleSave} className="space-y-6 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Edit Employee</h2>
            <Button
              type="button"
              variant="secondary"
              onClick={() => window.location.href = `/admin/employees/${empId}`}
            >
              Cancel
            </Button>
          </div>

          {/* A. Personal Information */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">A. Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Employee ID</label>
                <input
                  type="text"
                  value={empId}
                  readOnly
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-bold text-slate-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Saman Kumara"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">NIC Number</label>
                <input
                  type="text"
                  value={formData.nic}
                  onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                  placeholder="199212345678"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Joining Date</label>
                <input
                  type="date"
                  value={formData.joiningDate}
                  onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0771234567"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">WhatsApp Number</label>
                <input
                  type="tel"
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="0771234567"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="saman@microfinance.lk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Residential Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Bandarawela"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          </section>

          {/* Salary Details & Documents */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">Salary Details & Documents</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Basic Salary (Rs.)</label>
                <input
                  type="number"
                  value={formData.basicSalary}
                  onChange={(e) => setFormData({ ...formData, basicSalary: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Bank</label>
                <input
                  type="text"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  placeholder="e.g., Commercial Bank"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Branch</label>
                <input
                  type="text"
                  value={formData.bankBranch}
                  onChange={(e) => setFormData({ ...formData, bankBranch: e.target.value })}
                  placeholder="e.g., Colombo Main"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Account Number</label>
                <input
                  type="text"
                  value={formData.bankAccount}
                  onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
                  placeholder="e.g., 10023456"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          </section>

          {/* E. Login Account */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">E. Login Account</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="saman@microfinance.lk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">New Password (Optional)</label>
                <input
                  type="text"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Leave blank to keep current"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Enter min 6 characters only if resetting password
                </p>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Account Status</label>
                <select
                  value={formData.isActive ? "active" : "inactive"}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.value === "active" })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => window.location.href = `/admin/employees/${empId}`}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      ) : (
        /* View Mode */
        <>
      <div className="flex justify-end gap-2 mb-4">
        <Button
          type="button"
          variant="secondary"
          onClick={() => window.location.href = `/admin/employees/${empId}?edit=1`}
        >
          Edit Employee
        </Button>
        <button
          type="button"
          onClick={handleDeleteEmployee}
          disabled={isDeleting}
          className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold disabled:opacity-50"
        >
          {isDeleting ? "Deleting..." : "Delete Employee"}
        </button>
      </div>
      {/* All Details Sections */}
      <div className="space-y-5">
        {/* Personal Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Personal Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Employee ID</span>
              <span className="font-bold">{empId}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold">{employee?.name || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">NIC Number</span>
              <span className="font-semibold">{employee?.nic || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Mobile Number</span>
              <span className="font-semibold">{employee?.phone || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">WhatsApp Number</span>
              <span className="font-semibold">{employee?.whatsapp || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold">{employee?.email || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Residential Address</span>
              <span className="font-semibold">{employee?.address || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Joined Date</span>
              <span className="font-semibold">
                {employee?.joiningDate || (employee?.createdAt ? new Date(employee.createdAt).toLocaleDateString() : "-")}
              </span>
            </div>
          </div>
        </section>

        {/* Salary & Bank Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Salary & Bank Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Basic Salary</span>
              <span className="font-semibold">Rs. {Number(employee?.basicSalary || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Bank</span>
              <span className="font-semibold">{employee?.bankName || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Branch</span>
              <span className="font-semibold">{employee?.bankBranch || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Account Number</span>
              <span className="font-semibold">{employee?.bankAccount || "-"}</span>
            </div>
          </div>
        </section>

        {/* Employment Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Employment Details</h3>
          <div className="text-xs text-slate-600 space-y-2">
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Role</span>
              <span className="font-semibold capitalize">{employee?.role || "Employee"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Status</span>
              <span className={`font-semibold ${employee?.isActive ? "text-emerald-600" : "text-slate-600"}`}>
                {employee?.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </section>

        {/* Assigned Customers */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Assigned Customers</h3>
          <div className="text-xs text-slate-600">
            {employee?.assignedCustomers?.length === 0 ? (
              <p className="text-slate-500">No customers assigned yet.</p>
            ) : (
              <>
                <p className="mb-3">{employee?.assignedCustomers?.length || 0} customers assigned to this employee:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {employee?.assignedCustomers?.slice(0, 8).map((c: any) => (
                    <div key={c._id} className="p-3 bg-slate-50 rounded-xl">
                      {c.customerId} - {c.fullName}
                    </div>
                  ))}
                  {(employee?.assignedCustomers?.length || 0) > 8 && (
                    <div className="p-3 bg-slate-50 rounded-xl text-slate-500">
                      +{employee.assignedCustomers.length - 8} more...
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
        </>
      )}
      </>
      )}
    </DashboardShell>
  );
}

export default function EmployeeProfilePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <EmployeeProfilePageContent />
    </Suspense>
  );
}
