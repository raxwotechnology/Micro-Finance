"use client";

import React, { useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";
import api from "@/lib/api";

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

interface SystemSettings {
  companyName?: string;
  businessRegistrationNo?: string;
  email?: string;
  phone?: string;
  address?: string;
  passwordPolicy?: string;
  sessionTimeoutMinutes?: number;
  enable2FA?: boolean;
  enableSMSNotifications?: boolean;
  enableEmailNotifications?: boolean;
  enableSystemAlerts?: boolean;
  currency?: string;
  timezone?: string;
  businessHoursStart?: string;
  businessHoursEnd?: string;
  customerIDPrefix?: string;
  loanIDPrefix?: string;
  employeeIDPrefix?: string;
  paymentIDPrefix?: string;
  maintenanceMode?: boolean;
}

export default function SystemManagementHubPage() {
  const [activeTab, setActiveTab] = useState("company-profile");
  const [settings, setSettings] = useState<SystemSettings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get<{ settings: SystemSettings }>("/system-settings");
      if (response.data) {
        setSettings(response.data.settings);
      }
    } catch (error) {
      console.error("Failed to fetch system settings:", error);
    }
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await api.post<{ settings: SystemSettings }>("/system-settings", settings);
      if (response.data) {
        setSettings(response.data.settings);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (error) {
      console.error("Failed to save system settings:", error);
    }
    setSaving(false);
  };

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "company-profile":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Company Profile</h3>
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                ✅ Settings saved successfully
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Company Name</label>
                <input
                  type="text"
                  value={settings.companyName || ""}
                  onChange={(e) => updateSetting("companyName", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  placeholder="Enter company name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Business Registration No</label>
                <input
                  type="text"
                  value={settings.businessRegistrationNo || ""}
                  onChange={(e) => updateSetting("businessRegistrationNo", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  placeholder="Enter registration number"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
                <input
                  type="email"
                  value={settings.email || ""}
                  onChange={(e) => updateSetting("email", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  placeholder="Enter email"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={settings.phone || ""}
                  onChange={(e) => updateSetting("phone", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  placeholder="Enter phone number"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Address</label>
                <textarea
                  value={settings.address || ""}
                  onChange={(e) => updateSetting("address", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  rows={3}
                  placeholder="Enter address"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </Button>
          </form>
        );
      case "user-accounts":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">User Accounts</h3>
            <p className="text-sm text-slate-500">Manage admin and employee login accounts</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
              User accounts management coming soon...
            </div>
          </div>
        );
      case "roles-permissions":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Roles & Permissions</h3>
            <p className="text-sm text-slate-500">Configure user access control and permission matrix</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
              Roles and permissions configuration coming soon...
            </div>
          </div>
        );
      case "security":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Security Settings</h3>
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                ✅ Settings saved successfully
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password Policy</label>
                <select
                  value={settings.passwordPolicy || "standard"}
                  onChange={(e) => updateSetting("passwordPolicy", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="standard">Standard (8+ characters)</option>
                  <option value="strong">Strong (12+ characters, special chars)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Session Timeout (minutes)</label>
                <input
                  type="number"
                  value={settings.sessionTimeoutMinutes || 30}
                  onChange={(e) => updateSetting("sessionTimeoutMinutes", Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.enable2FA || false}
                    onChange={(e) => updateSetting("enable2FA", e.target.checked)}
                    className="rounded"
                  />
                  <span>Enable Two-Factor Authentication (2FA)</span>
                </label>
              </div>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </Button>
          </form>
        );
      case "notifications":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Notifications</h3>
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                ✅ Settings saved successfully
              </div>
            )}
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.enableSMSNotifications !== false}
                  onChange={(e) => updateSetting("enableSMSNotifications", e.target.checked)}
                  className="rounded"
                />
                <span>SMS Notifications</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.enableEmailNotifications !== false}
                  onChange={(e) => updateSetting("enableEmailNotifications", e.target.checked)}
                  className="rounded"
                />
                <span>Email Notifications</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.enableSystemAlerts !== false}
                  onChange={(e) => updateSetting("enableSystemAlerts", e.target.checked)}
                  className="rounded"
                />
                <span>System Alerts</span>
              </label>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </Button>
          </form>
        );
      case "general":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">General Settings</h3>
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                ✅ Settings saved successfully
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Currency</label>
                <select
                  value={settings.currency || "LKR"}
                  onChange={(e) => updateSetting("currency", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="LKR">LKR - Sri Lankan Rupee</option>
                  <option value="USD">USD - US Dollar</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Timezone</label>
                <select
                  value={settings.timezone || "Asia/Colombo"}
                  onChange={(e) => updateSetting("timezone", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="Asia/Colombo">Asia/Colombo</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Business Hours Start</label>
                <input
                  type="time"
                  value={settings.businessHoursStart || "09:00"}
                  onChange={(e) => updateSetting("businessHoursStart", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Business Hours End</label>
                <input
                  type="time"
                  value={settings.businessHoursEnd || "17:00"}
                  onChange={(e) => updateSetting("businessHoursEnd", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </Button>
          </form>
        );
      case "documents":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Document & Receipt Settings</h3>
            <p className="text-sm text-slate-500">Configure receipt and document templates</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
              Document templates configuration coming soon...
            </div>
          </div>
        );
      case "numbering":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Numbering Settings</h3>
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                ✅ Settings saved successfully
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Customer ID Prefix</label>
                <input
                  type="text"
                  value={settings.customerIDPrefix || "CUS"}
                  onChange={(e) => updateSetting("customerIDPrefix", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Loan ID Prefix</label>
                <input
                  type="text"
                  value={settings.loanIDPrefix || "LN"}
                  onChange={(e) => updateSetting("loanIDPrefix", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Employee ID Prefix</label>
                <input
                  type="text"
                  value={settings.employeeIDPrefix || "EMP"}
                  onChange={(e) => updateSetting("employeeIDPrefix", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Payment ID Prefix</label>
                <input
                  type="text"
                  value={settings.paymentIDPrefix || "PAY"}
                  onChange={(e) => updateSetting("paymentIDPrefix", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </Button>
          </form>
        );
      case "backup":
        return (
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
        );
      case "audit-logs":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Audit Logs</h3>
            <p className="text-sm text-slate-500">Immutable system activity history</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-sm text-slate-500">
              Audit logs viewer coming soon...
            </div>
          </div>
        );
      case "maintenance":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">System Maintenance</h3>
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                ✅ Settings saved successfully
              </div>
            )}
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.maintenanceMode || false}
                  onChange={(e) => updateSetting("maintenanceMode", e.target.checked)}
                  className="rounded"
                />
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
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </Button>
          </form>
        );
      default:
        return null;
    }
  };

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
            {loading ? (
              <div className="text-center py-8 text-slate-500">Loading...</div>
            ) : (
              renderTabContent()
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
