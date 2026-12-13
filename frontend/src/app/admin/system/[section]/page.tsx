"use client";

import React, { Suspense, useState } from "react";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const sysBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "System Hub", href: "/admin/modules/system-management", icon: "⚙️" },
  { label: "Users", href: "/admin/system/user-accounts", icon: "👤" },
  { label: "Security", href: "/admin/system/security", icon: "🔒" },
  { label: "Audit Logs", href: "/admin/system/audit-logs", icon: "🛡️" },
];

const TITLES: Record<string, string> = {
  "company-profile": "01 · Company Profile",
  "user-accounts": "02 · User Accounts",
  "roles-permissions": "03 · Roles & Permissions",
  security: "04 · Security Settings",
  notifications: "05 · Notifications",
  general: "06 · General Settings",
  documents: "07 · Document & Receipt Settings",
  numbering: "08 · Numbering Settings",
  backup: "09 · Backup & Restore",
  "audit-logs": "10 · Audit Logs",
  maintenance: "11 · System Maintenance",
};

function SystemSectionContent() {
  const params = useParams<{ section: string }>();
  const section = params.section || "company-profile";
  const title = TITLES[section] || "System Settings";
  const [saved, setSaved] = useState(false);

  return (
    <DashboardShell
      title={title}
      subtitle="System-wide configuration (Admin authorization required)"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={sysBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "System Management", href: "/admin/modules/system-management" },
        { label: title },
      ]}
    >
      {saved && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-deep-green">
          ✅ Settings saved and recorded in Audit Logs.
        </div>
      )}

      {section === "roles-permissions" && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Admin</th>
                <th className="py-3 px-4">Employee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                ["Customers", "Full", "Assigned only"],
                ["Loans", "Full", "Restricted"],
                ["Collections", "Full", "Assigned only"],
                ["Finance", "Full", "No access"],
                ["Salary", "Full", "No access"],
                ["Reports", "Full", "Limited"],
                ["System Settings", "Full", "No access"],
              ].map(([mod, admin, emp]) => (
                <tr key={mod}>
                  <td className="py-3 px-4 font-bold text-slate-900">{mod}</td>
                  <td className="py-3 px-4 text-emerald-700 font-semibold">{admin}</td>
                  <td className="py-3 px-4 text-slate-600">{emp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === "numbering" && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Record</th>
                <th className="py-3 px-4">Example Format</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                ["Customer ID", "CUS-00001"],
                ["Loan ID", "LN-00001"],
                ["Employee ID", "EMP-00001"],
                ["Payment ID", "PAY-00001"],
                ["Receipt No", "REC-00001"],
                ["Application ID", "APP-00001"],
                ["Expense ID", "EXP-00001"],
              ].map(([rec, fmt]) => (
                <tr key={rec}>
                  <td className="py-3 px-4 font-semibold">{rec}</td>
                  <td className="py-3 px-4 font-mono font-bold text-violet-800">{fmt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === "audit-logs" && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Record ID</th>
                <th className="py-3 px-4">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-3 px-4 font-bold">Admin</td><td className="py-3 px-4">Loan Approval</td><td className="py-3 px-4">LN1002</td><td className="py-3 px-4">2026-12-03 15:40</td></tr>
              <tr><td className="py-3 px-4 font-bold">Admin</td><td className="py-3 px-4">Cash Handover Verified</td><td className="py-3 px-4">HO-0001</td><td className="py-3 px-4">2026-12-03 14:15</td></tr>
              <tr><td className="py-3 px-4 font-bold">Employee A</td><td className="py-3 px-4">User Login</td><td className="py-3 px-4">EMP-001</td><td className="py-3 px-4">2026-12-03 08:05</td></tr>
            </tbody>
          </table>
        </div>
      )}

      {section !== "roles-permissions" && section !== "numbering" && section !== "audit-logs" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl space-y-4 text-xs"
        >
          <h2 className="text-base font-bold text-violet-950">{title}</h2>
          <p className="text-slate-500">
            Configure {title.toLowerCase()} for the N.E.R.C Investment.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Primary Setting / Name</label>
              <input type="text" defaultValue="MicroFinance Lanka (Pvt) Ltd" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Default Currency / Zone</label>
              <input type="text" defaultValue="LKR · Asia/Colombo" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-violet-900 hover:bg-violet-950 text-white font-semibold">
              Save Configuration
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}

export default function SystemSectionPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading settings...</div>}>
      <SystemSectionContent />
    </Suspense>
  );
}
