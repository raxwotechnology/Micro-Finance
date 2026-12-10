"use client";

import React, { useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";

const sysBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "System Hub", href: "/admin/modules/system-management", icon: "⚙️" },
];

const systemTabs = [
  { id: "company-profile", title: "Company Profile", icon: "🏢", desc: "Business information, logo & contact" },
  { id: "user-accounts", title: "User Accounts", icon: "👤", desc: "Admin and Employee login accounts" },
  { id: "roles-permissions", title: "Roles & Permissions", icon: "🔑", desc: "User access control & matrix" },
  { id: "security", title: "Security Settings", icon: "🔒", desc: "Password policy, 2FA & session timeout" },
  { id: "notifications", title: "Notifications", icon: "🔔", desc: "SMS, Email and system alerts" },
  { id: "general", title: "General Settings", icon: "🌐", desc: "Currency (LKR), Asia/Colombo & hours" },
  { id: "documents", title: "Document & Receipt Settings", icon: "📄", desc: "Receipt and document templates" },
  { id: "numbering", title: "Numbering Settings", icon: "🔢", desc: "ID generation rules (CUS, LN, EMP, PAY)" },
  { id: "backup", title: "Backup & Restore", icon: "💾", desc: "Database backup and recovery" },
  { id: "audit-logs", title: "Audit Logs", icon: "🛡️", desc: "Immutable system activity history" },
  { id: "maintenance", title: "System Maintenance", icon: "🛠️", desc: "Maintenance mode, DB & API status" },
];

const tabContent: Record<string, React.ReactNode> = {
  "company-profile": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Company Profile</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Company Name</label>
          <input type="text" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Enter company name" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Business Registration No</label>
          <input type="text" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Enter registration number" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
          <input type="email" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Enter email" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone</label>
          <input type="tel" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Enter phone number" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Address</label>
          <textarea className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" rows={3} placeholder="Enter address" />
        </div>
      </div>
      <Button variant="primary" size="md">Save Changes</Button>
    </div>
  ),
  "user-accounts": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">User Accounts</h3>
      <p className="text-sm text-slate-500">Manage admin and employee login accounts</p>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
        User accounts management form coming soon...
      </div>
    </div>
  ),
  "roles-permissions": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Roles & Permissions</h3>
      <p className="text-sm text-slate-500">Configure user access control and permission matrix</p>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
        Roles and permissions configuration coming soon...
      </div>
    </div>
  ),
  "security": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Security Settings</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password Policy</label>
          <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
            <option>Standard (8+ characters)</option>
            <option>Strong (12+ characters, special chars)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Session Timeout (minutes)</label>
          <input type="number" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue={30} />
        </div>
        <div className="md:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="rounded" />
            <span>Enable Two-Factor Authentication (2FA)</span>
          </label>
        </div>
      </div>
      <Button variant="primary" size="md">Save Changes</Button>
    </div>
  ),
  "notifications": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Notifications</h3>
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" defaultChecked className="rounded" />
          <span>SMS Notifications</span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" defaultChecked className="rounded" />
          <span>Email Notifications</span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" defaultChecked className="rounded" />
          <span>System Alerts</span>
        </label>
      </div>
      <Button variant="primary" size="md">Save Changes</Button>
    </div>
  ),
  "general": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">General Settings</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Currency</label>
          <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
            <option>LKR - Sri Lankan Rupee</option>
            <option>USD - US Dollar</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Timezone</label>
          <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
            <option>Asia/Colombo</option>
            <option>UTC</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Business Hours Start</label>
          <input type="time" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue="09:00" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Business Hours End</label>
          <input type="time" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue="17:00" />
        </div>
      </div>
      <Button variant="primary" size="md">Save Changes</Button>
    </div>
  ),
  "documents": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Document & Receipt Settings</h3>
      <p className="text-sm text-slate-500">Configure receipt and document templates</p>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
        Document templates configuration coming soon...
      </div>
    </div>
  ),
  "numbering": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Numbering Settings</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Customer ID Prefix</label>
          <input type="text" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue="CUS" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Loan ID Prefix</label>
          <input type="text" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue="LN" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Employee ID Prefix</label>
          <input type="text" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue="EMP" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Payment ID Prefix</label>
          <input type="text" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" defaultValue="PAY" />
        </div>
      </div>
      <Button variant="primary" size="md">Save Changes</Button>
    </div>
  ),
  "backup": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Backup & Restore</h3>
      <div className="space-y-3">
        <Button variant="primary" size="md">Create Backup</Button>
        <Button variant="secondary" size="md">Restore from Backup</Button>
      </div>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <p className="text-sm text-slate-600 font-semibold mb-2">Recent Backups</p>
        <p className="text-xs text-slate-500">No recent backups available</p>
      </div>
    </div>
  ),
  "audit-logs": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Audit Logs</h3>
      <p className="text-sm text-slate-500">Immutable system activity history</p>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
        Audit logs viewer coming soon...
      </div>
    </div>
  ),
  "maintenance": (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">System Maintenance</h3>
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="rounded" />
          <span>Enable Maintenance Mode</span>
        </label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-slate-600">Database Status</p>
          <p className="text-sm font-bold text-emerald-700">Online</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-slate-600">API Status</p>
          <p className="text-sm font-bold text-emerald-700">Online</p>
        </div>
      </div>
      <Button variant="primary" size="md">Save Changes</Button>
    </div>
  ),
};

export default function SystemManagementHubPage() {
  const [activeTab, setActiveTab] = useState("company-profile");

  return (
    <DashboardShell
      title="System Management"
      subtitle="System-wide users, permissions, security, backups & audit logs"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={sysBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "System Management" },
      ]}
    >
      <div className="flex gap-6">
        {/* Left Sidebar - Tabs */}
        <div className="w-64 shrink-0">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Configuration Modules</h3>
            <div className="space-y-1">
              {systemTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                    activeTab === tab.id
                      ? "bg-violet-50 text-violet-900 border border-violet-200"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span className="truncate">{tab.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            {tabContent[activeTab]}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
