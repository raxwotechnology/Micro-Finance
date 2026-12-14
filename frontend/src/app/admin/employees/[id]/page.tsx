"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";
import { employeeService } from "@/lib/services/employeeService";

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
    email: "",
    phone: "",
    isActive: true,
  });
  const [isSaving, setIsSaving] = useState(false);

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
          email: emp.email || "",
          phone: emp.phone || "",
          isActive: emp.isActive !== false,
        });
      }
    } catch (error) {
      console.error("Failed to load employee:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async () => {
    if (!formData.name?.trim() || !formData.email?.trim() || !formData.phone?.trim()) {
      alert("Name, email, and phone are required");
      return;
    }
    setIsSaving(true);
    try {
      const result = await employeeService.update(empId, formData);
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

      {/* Edit Mode */}
      {isEditMode ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Edit Employee Details</h2>
            <Button
              variant="secondary"
              onClick={() => window.location.href = `/admin/employees/${empId}`}
            >
              Cancel
            </Button>
          </div>

          {/* Personal Details Form */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-sm font-bold text-deep-green mb-4">Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Employee ID</label>
                <input
                  type="text"
                  value={empId}
                  disabled
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>
          </section>

          {/* Employment Details Form */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-sm font-bold text-deep-green mb-4">Employment Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Role</label>
                <input
                  type="text"
                  value={employee?.role || "employee"}
                  disabled
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 capitalize"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Status</label>
                <select
                  value={formData.isActive ? "Active" : "Inactive"}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.value === "Active" })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </section>

          {/* Save Button */}
          <div className="flex justify-end gap-3">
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
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      ) : (
        /* View Mode */
        <>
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
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold">{employee?.phone || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold">{employee?.email || "-"}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Joined Date</span>
              <span className="font-semibold">
                {employee?.createdAt ? new Date(employee.createdAt).toLocaleDateString() : "-"}
              </span>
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
