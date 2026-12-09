"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";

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

  const [formData, setFormData] = useState({
    fullName: "Kasun Silva",
    nic: "199012345678",
    phone: "077 111 2233",
    address: "No. 123, Main Street, Colombo",
    email: "kasun.silva@example.com",
    joiningDate: "2024-03-10",
    role: "Field Collection Officer",
    basicSalary: "25000",
    commission: "5000",
    status: "Active",
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSaving(false);
    window.location.href = `/admin/employees/${empId}`;
  };

  return (
    <DashboardShell
      title={`${empId} – Employee A`}
      subtitle="Field Collection Officer · Active"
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
      {/* Profile KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Assigned Customers</p>
          <p className="text-2xl font-extrabold text-deep-green mt-1">45</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Monthly Salary (Basic + Commission)</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">Rs. 30,000</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Today&apos;s Collection</p>
          <p className="text-2xl font-extrabold text-primary-green mt-1">Rs. 40,000</p>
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
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">NIC</label>
                <input
                  type="text"
                  value={formData.nic}
                  onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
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
              <div className="sm:col-span-2">
                <label className="block text-slate-500 mb-1">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Joining Date</label>
                <input
                  type="date"
                  value={formData.joiningDate}
                  onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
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
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </section>

          {/* Salary Details Form */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-sm font-bold text-deep-green mb-4">Salary Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Basic Salary (Rs.)</label>
                <input
                  type="number"
                  value={formData.basicSalary}
                  onChange={(e) => setFormData({ ...formData, basicSalary: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Commission (Rs.)</label>
                <input
                  type="number"
                  value={formData.commission}
                  onChange={(e) => setFormData({ ...formData, commission: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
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
              <span className="font-semibold">Kasun Silva (Employee A)</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">NIC</span>
              <span className="font-semibold">199012345678</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold">077 111 2233</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold">kasun.silva@example.com</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Joining Date</span>
              <span className="font-semibold">2024-03-10</span>
            </div>
            <div className="sm:col-span-2 flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Address</span>
              <span className="font-semibold">No. 123, Main Street, Colombo</span>
            </div>
          </div>
        </section>

        {/* Employment Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Employment Details</h3>
          <div className="text-xs text-slate-600 space-y-2">
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Role</span>
              <span className="font-semibold">Field Collection Officer</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Status</span>
              <span className="font-semibold text-emerald-600">Active</span>
            </div>
          </div>
        </section>

        {/* Salary Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Salary Details</h3>
          <div className="text-xs text-slate-600 space-y-2">
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Basic Salary</span>
              <span className="font-semibold">Rs. 25,000</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Commission</span>
              <span className="font-semibold">Rs. 5,000</span>
            </div>
            <div className="flex justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-emerald-700 font-semibold">Total Monthly Salary</span>
              <span className="font-bold text-emerald-700">Rs. 30,000</span>
            </div>
          </div>
        </section>

        {/* Assigned Customers */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Assigned Customers</h3>
          <div className="text-xs text-slate-600">
            <p className="mb-3">45 active customers assigned to this employee:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-3 bg-slate-50 rounded-xl">CUS-1001 - Nimal Perera</div>
              <div className="p-3 bg-slate-50 rounded-xl">CUS-1003 - Sunil Bandara</div>
              <div className="p-3 bg-slate-50 rounded-xl">CUS-1005 - Priya Kumari</div>
              <div className="p-3 bg-slate-50 rounded-xl">CUS-1007 - Kamala Jayawardena</div>
            </div>
          </div>
        </section>

        {/* Collection History */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Collection History</h3>
          <div className="text-xs text-slate-600 space-y-2">
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Today's Collection</span>
              <span className="font-bold text-emerald-600">Rs. 40,000</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-500">Cash Handover Status</span>
              <span className="font-semibold text-amber-600">Submitted</span>
            </div>
          </div>
        </section>

        {/* Activity Logs */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-4">Activity Logs</h3>
          <div className="text-xs text-slate-600 space-y-2">
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400">09:42 AM</span> - Recorded payment PAY-9001 (Rs. 1,000) for CUS-1001
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400">10:15 AM</span> - Recorded payment PAY-9002 (Rs. 1,500) for CUS-1002
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400">11:30 AM</span> - Cash handover submitted for verification
            </div>
          </div>
        </section>
      </div>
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
