"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button } from "@/components/ui/Button";
import api from "@/lib/api";
import { toSLDate } from "@/lib/dates";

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

const PERMISSION_KEYS = [
  { key: "manageCustomers", label: "Manage Customers" },
  { key: "createLoans", label: "Create Loan Applications" },
  { key: "approveLoans", label: "Approve & Disburse Loans" },
  { key: "collectPayments", label: "Collect Daily Payments" },
  { key: "viewReports", label: "View Financial Reports" },
  { key: "manageHolidays", label: "Manage Company Holidays" },
  { key: "manageSystemSettings", label: "Manage System Settings" },
];

const DEFAULT_ROLE_PERMISSIONS: Record<string, Record<string, boolean>> = {
  admin: {
    manageCustomers: true,
    createLoans: true,
    approveLoans: true,
    collectPayments: true,
    viewReports: true,
    manageHolidays: true,
    manageSystemSettings: true,
  },
  employee: {
    manageCustomers: true,
    createLoans: true,
    approveLoans: false,
    collectPayments: true,
    viewReports: false,
    manageHolidays: false,
    manageSystemSettings: false,
  },
  customer: {
    manageCustomers: false,
    createLoans: false,
    approveLoans: false,
    collectPayments: false,
    viewReports: false,
    manageHolidays: false,
    manageSystemSettings: false,
  },
};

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
  receiptHeaderTitle?: string;
  receiptFooterText?: string;
  receiptPaperSize?: "80mm" | "A4";
  showLogoOnReceipt?: boolean;
  showCollectorOnReceipt?: boolean;
  receiptContactPhone?: string;
  receiptWhatsApp?: string;
  rolePermissions?: Record<string, Record<string, boolean>>;
  lastBackupAt?: string;
}

interface UserAccount {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "admin" | "employee" | "customer";
  isActive: boolean;
  createdAt: string;
}

interface AuditLogEntry {
  _id: string;
  action: string;
  entityType: string;
  entityId: string;
  performedBy?: string;
  previousValue?: string;
  newValue?: string;
  remarks?: string;
  createdAt: string;
}

interface SystemStatus {
  databaseStatus: string;
  apiStatus: string;
  timestamp: string;
  counts?: {
    users: number;
    customers: number;
    loans: number;
    collections: number;
  };
}

export default function SystemManagementHubPage() {
  const [activeTab, setActiveTab] = useState("company-profile");
  const [settings, setSettings] = useState<SystemSettings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // User Accounts state
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState("all");
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "employee" as "admin" | "employee" | "customer",
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "admin" as "admin" | "employee" | "customer",
    newPassword: "",
  });
  const [savingUserEdit, setSavingUserEdit] = useState(false);

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logSearch, setLogSearch] = useState("");

  // Backup state
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  // System Maintenance status
  const [sysStatus, setSysStatus] = useState<SystemStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const showBanner = (type: "success" | "error", text: string) => {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    if (activeTab === "user-accounts") {
      fetchUsers();
    } else if (activeTab === "audit-logs") {
      fetchAuditLogs();
    } else if (activeTab === "maintenance") {
      fetchSystemStatus();
    }
  }, [activeTab]);

  const fetchSettings = async () => {
    const response = await api.get<{ settings: SystemSettings }>("/system-settings");
    if (response.data?.settings) {
      setSettings(response.data.settings);
    } else if (response.error) {
      showBanner("error", response.error);
    }
    setLoading(false);
  };

  const fetchUsers = async (role = roleFilter) => {
    setUsersLoading(true);
    const res = await api.get<{ users: UserAccount[] }>(
      `/system-settings/users?role=${encodeURIComponent(role)}`
    );
    if (res.data?.users) {
      setUsers(res.data.users);
    } else if (res.error) {
      showBanner("error", res.error);
    }
    setUsersLoading(false);
  };

  const fetchAuditLogs = async (search = logSearch) => {
    setLogsLoading(true);
    const res = await api.get<{ logs: AuditLogEntry[] }>(
      `/system-settings/audit-logs?search=${encodeURIComponent(search)}&limit=100`
    );
    if (res.data?.logs) {
      setAuditLogs(res.data.logs);
    } else if (res.error) {
      showBanner("error", res.error);
    }
    setLogsLoading(false);
  };

  const fetchSystemStatus = async () => {
    setStatusLoading(true);
    const res = await api.get<SystemStatus>("/system-settings/status");
    if (res.data) {
      setSysStatus(res.data);
    } else {
      setSysStatus({
        databaseStatus: "Offline",
        apiStatus: "Offline",
        timestamp: new Date().toISOString(),
      });
    }
    setStatusLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const response = await api.post<{ settings: SystemSettings }>("/system-settings", settings);
    if (response.data?.settings) {
      setSettings(response.data.settings);
      showBanner("success", "Settings saved successfully");
    } else {
      showBanner("error", response.error || "Failed to save system settings");
    }
    setSaving(false);
  };

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const togglePermission = (role: string, permKey: string) => {
    const currentMatrix = settings.rolePermissions || DEFAULT_ROLE_PERMISSIONS;
    const roleMap = currentMatrix[role] || {};
    updateSetting("rolePermissions", {
      ...currentMatrix,
      [role]: {
        ...roleMap,
        [permKey]: !roleMap[permKey],
      },
    });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    const res = await api.post<{ user: UserAccount }>("/system-settings/users", newUser);
    if (res.data?.user) {
      showBanner("success", `User account created for ${res.data.user.email}`);
      setNewUser({ name: "", email: "", phone: "", password: "", role: "employee" });
      await fetchUsers();
    } else {
      showBanner("error", res.error || "Failed to create user");
    }
    setCreatingUser(false);
  };

  const handleToggleUserStatus = async (user: UserAccount) => {
    const res = await api.patch<{ user: UserAccount }>("/system-settings/users", {
      userId: user._id,
      isActive: !user.isActive,
    });
    if (res.data?.user) {
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? res.data!.user : u))
      );
      showBanner(
        "success",
        `${user.name} marked ${res.data.user.isActive ? "Active" : "Inactive"}`
      );
    } else {
      showBanner("error", res.error || "Failed to update user");
    }
  };

  const handleOpenEditUser = (user: UserAccount) => {
    setEditingUser(user);
    setEditUserForm({
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      newPassword: "",
    });
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUserEdit(true);
    const payload: Record<string, unknown> = {
      userId: editingUser._id,
      name: editUserForm.name,
      email: editUserForm.email,
      phone: editUserForm.phone,
      role: editUserForm.role,
    };
    if (editUserForm.newPassword.trim()) {
      payload.newPassword = editUserForm.newPassword.trim();
    }
    const res = await api.patch<{ user: UserAccount }>("/system-settings/users", payload);
    if (res.data?.user) {
      setUsers((prev) =>
        prev.map((u) => (u._id === editingUser._id ? res.data!.user : u))
      );
      showBanner("success", `Updated account for ${res.data.user.email}`);
      setEditingUser(null);
    } else {
      showBanner("error", res.error || "Failed to update user");
    }
    setSavingUserEdit(false);
  };

  const handleDeleteUser = async (user: UserAccount) => {
    if (!window.confirm(`Delete account for ${user.email}?`)) return;
    const res = await api.delete(`/system-settings/users?userId=${user._id}`);
    if (!res.error) {
      setUsers((prev) => prev.filter((u) => u._id !== user._id));
      showBanner("success", "User account deleted");
    } else {
      showBanner("error", res.error);
    }
  };

  const handleDownloadBackup = async () => {
    setBackingUp(true);
    const res = await api.get<{ backup: any }>("/system-settings/backup");
    if (res.data?.backup) {
      const jsonStr = JSON.stringify(res.data.backup, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stamp = toSLDate();
      a.href = url;
      a.download = `lael-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      updateSetting("lastBackupAt", res.data.backup.exportedAt);
      showBanner("success", "Database backup downloaded");
    } else {
      showBanner("error", res.error || "Failed to create backup");
    }
    setBackingUp(false);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.post<{ message: string }>("/system-settings/backup", {
        backup: parsed,
      });
      if (res.data?.message) {
        showBanner("success", res.data.message);
        await fetchSettings();
      } else {
        showBanner("error", res.error || "Restore failed");
      }
    } catch {
      showBanner("error", "Invalid JSON backup file");
    } finally {
      setRestoring(false);
      if (restoreInputRef.current) restoreInputRef.current.value = "";
    }
  };

  const renderBanner = () =>
    banner ? (
      <div
        className={`p-3 rounded-xl border text-sm font-semibold ${
          banner.type === "success"
            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
            : "bg-red-50 border-red-200 text-red-700"
        }`}
      >
        {banner.type === "success" ? "✅ " : "⚠️ "}
        {banner.text}
      </div>
    ) : null;

  const renderTabContent = () => {
    switch (activeTab) {
      case "company-profile":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Company Profile</h3>
            {renderBanner()}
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
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">User Accounts</h3>
                <p className="text-sm text-slate-500">Manage admin, employee, and customer login accounts</p>
              </div>
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  fetchUsers(e.target.value);
                }}
                className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="employee">Employee</option>
                <option value="customer">Customer</option>
              </select>
            </div>

            {renderBanner()}

            {/* Create User Form */}
            <form
              onSubmit={handleCreateUser}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Create New Login Account
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={newUser.name}
                  onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
                  required
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={newUser.email}
                  onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
                  required
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={newUser.phone}
                  onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))}
                  required
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                />
                <input
                  type="password"
                  placeholder="Password (min 6 chars)"
                  value={newUser.password}
                  onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                  required
                  minLength={6}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                />
                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser((p) => ({
                      ...p,
                      role: e.target.value as "admin" | "employee" | "customer",
                    }))
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                  <option value="customer">Customer</option>
                </select>
                <Button type="submit" variant="primary" size="md" isLoading={creatingUser}>
                  Add User
                </Button>
              </div>
            </form>

            {/* Users Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersLoading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                        Loading users...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                        No users found
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <div>{u.name}</div>
                          <div className="text-xs text-slate-400">{u.phone}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold capitalize bg-slate-100 text-slate-700">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              u.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-600"
                            }`}
                          >
                            {u.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditUser(u)}
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-emerald-200 hover:bg-emerald-50 text-emerald-700"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-red-200 hover:bg-red-50 text-red-600"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Edit User Modal */}
            {editingUser && (
              <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
                <form
                  onSubmit={handleSaveUserEdit}
                  className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900">Edit User Account</h4>
                      <p className="text-xs text-slate-500">Update email, password, or profile details</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="text-xs font-semibold text-slate-400 hover:text-slate-700 px-2 py-1"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={editUserForm.name}
                        onChange={(e) => setEditUserForm((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={editUserForm.email}
                        onChange={(e) => setEditUserForm((p) => ({ ...p, email: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                        <input
                          type="text"
                          required
                          value={editUserForm.phone}
                          onChange={(e) => setEditUserForm((p) => ({ ...p, phone: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                        <select
                          value={editUserForm.role}
                          onChange={(e) => setEditUserForm((p) => ({ ...p, role: e.target.value as any }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="admin">Admin</option>
                          <option value="employee">Employee</option>
                          <option value="customer">Customer</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        New Password <span className="font-normal text-slate-400">(leave blank to keep current)</span>
                      </label>
                      <input
                        type="password"
                        minLength={6}
                        placeholder="Min 6 characters"
                        value={editUserForm.newPassword}
                        onChange={(e) => setEditUserForm((p) => ({ ...p, newPassword: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <Button type="button" variant="secondary" size="sm" onClick={() => setEditingUser(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" isLoading={savingUserEdit}>
                      {savingUserEdit ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );

      case "roles-permissions": {
        const matrix = settings.rolePermissions || DEFAULT_ROLE_PERMISSIONS;
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Roles & Permissions</h3>
              <p className="text-sm text-slate-500">Configure user access control and permission matrix</p>
            </div>
            {renderBanner()}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Permission</th>
                    <th className="px-4 py-3 text-center">Admin</th>
                    <th className="px-4 py-3 text-center">Employee</th>
                    <th className="px-4 py-3 text-center">Customer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {PERMISSION_KEYS.map((perm) => (
                    <tr key={perm.key} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{perm.label}</td>
                      {(["admin", "employee", "customer"] as const).map((role) => (
                        <td key={role} className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(matrix[role]?.[perm.key])}
                            onChange={() => togglePermission(role, perm.key)}
                            className="w-4 h-4 rounded text-emerald-600"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Permissions
            </Button>
          </form>
        );
      }

      case "security":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Security Settings</h3>
            {renderBanner()}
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
            {renderBanner()}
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
            {renderBanner()}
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
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Document & Receipt Settings</h3>
              <p className="text-sm text-slate-500">Configure payment receipt header, footer, and paper format</p>
            </div>
            {renderBanner()}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Receipt Header Title</label>
                <input
                  type="text"
                  value={settings.receiptHeaderTitle ?? "LAEL Investment"}
                  onChange={(e) => updateSetting("receiptHeaderTitle", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Default Paper Size</label>
                <select
                  value={settings.receiptPaperSize || "80mm"}
                  onChange={(e) => updateSetting("receiptPaperSize", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="80mm">Thermal (80mm)</option>
                  <option value="A4">A4 Size</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Help / Contact Phone</label>
                <input
                  type="text"
                  value={settings.receiptContactPhone ?? "0719040639"}
                  onChange={(e) => updateSetting("receiptContactPhone", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">WhatsApp Number</label>
                <input
                  type="text"
                  value={settings.receiptWhatsApp ?? "0713031236"}
                  onChange={(e) => updateSetting("receiptWhatsApp", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Receipt Footer Text</label>
                <input
                  type="text"
                  value={settings.receiptFooterText ?? "Thank You!"}
                  onChange={(e) => updateSetting("receiptFooterText", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="md:col-span-2 flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.showLogoOnReceipt !== false}
                    onChange={(e) => updateSetting("showLogoOnReceipt", e.target.checked)}
                    className="rounded"
                  />
                  <span>Show Company Logo on Receipt</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.showCollectorOnReceipt !== false}
                    onChange={(e) => updateSetting("showCollectorOnReceipt", e.target.checked)}
                    className="rounded"
                  />
                  <span>Show Collector Name on Receipt</span>
                </label>
              </div>
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save Receipt Settings
            </Button>
          </form>
        );

      case "numbering":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Numbering Settings</h3>
            {renderBanner()}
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
            <p className="text-sm text-slate-500">
              Export a full JSON snapshot of your database or restore system settings & holidays from a backup file.
            </p>
            {renderBanner()}
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="primary"
                size="md"
                isLoading={backingUp}
                onClick={handleDownloadBackup}
              >
                Download Full Backup (.json)
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                isLoading={restoring}
                onClick={() => restoreInputRef.current?.click()}
              >
                Restore from Backup
              </Button>
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <p className="text-sm text-slate-700 font-semibold mb-1">Last Backup</p>
              <p className="text-xs text-slate-500">
                {settings.lastBackupAt
                  ? new Date(settings.lastBackupAt).toLocaleString()
                  : "No backup recorded yet"}
              </p>
            </div>
          </div>
        );

      case "audit-logs":
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Audit Logs</h3>
                <p className="text-sm text-slate-500">Immutable system activity history</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search action, user, entity..."
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fetchAuditLogs(logSearch)}
                >
                  Search
                </Button>
              </div>
            </div>

            {renderBanner()}

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Action</th>
                    <th className="px-3 py-2.5">Entity</th>
                    <th className="px-3 py-2.5">By</th>
                    <th className="px-3 py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsLoading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                        Loading audit logs...
                      </td>
                    </tr>
                  ) : auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                        No audit logs found
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">
                          {log.action}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {log.entityType} ({log.entityId})
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">
                          {log.performedBy || "Admin"}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {log.remarks || log.newValue || log.previousValue || "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Edit User Modal */}
            {editingUser && (
              <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
                <form
                  onSubmit={handleSaveUserEdit}
                  className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900">Edit User Account</h4>
                      <p className="text-xs text-slate-500">Update email, password, or profile details</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="text-xs font-semibold text-slate-400 hover:text-slate-700 px-2 py-1"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={editUserForm.name}
                        onChange={(e) => setEditUserForm((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={editUserForm.email}
                        onChange={(e) => setEditUserForm((p) => ({ ...p, email: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                        <input
                          type="text"
                          required
                          value={editUserForm.phone}
                          onChange={(e) => setEditUserForm((p) => ({ ...p, phone: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                        <select
                          value={editUserForm.role}
                          onChange={(e) => setEditUserForm((p) => ({ ...p, role: e.target.value as any }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="admin">Admin</option>
                          <option value="employee">Employee</option>
                          <option value="customer">Customer</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        New Password <span className="font-normal text-slate-400">(leave blank to keep current)</span>
                      </label>
                      <input
                        type="password"
                        minLength={6}
                        placeholder="Min 6 characters"
                        value={editUserForm.newPassword}
                        onChange={(e) => setEditUserForm((p) => ({ ...p, newPassword: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <Button type="button" variant="secondary" size="sm" onClick={() => setEditingUser(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" isLoading={savingUserEdit}>
                      {savingUserEdit ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );

      case "maintenance":
        return (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">System Maintenance</h3>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={fetchSystemStatus}
                isLoading={statusLoading}
              >
                Refresh Status
              </Button>
            </div>
            {renderBanner()}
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
              <div
                className={`border rounded-xl p-4 ${
                  sysStatus?.databaseStatus === "Online"
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <p className="text-xs text-slate-600">Database Status</p>
                <p
                  className={`text-sm font-bold ${
                    sysStatus?.databaseStatus === "Online"
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {statusLoading ? "Checking..." : sysStatus?.databaseStatus || "Unknown"}
                </p>
              </div>
              <div
                className={`border rounded-xl p-4 ${
                  sysStatus?.apiStatus === "Online"
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <p className="text-xs text-slate-600">API Status</p>
                <p
                  className={`text-sm font-bold ${
                    sysStatus?.apiStatus === "Online"
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {statusLoading ? "Checking..." : sysStatus?.apiStatus || "Unknown"}
                </p>
              </div>
            </div>
            {sysStatus?.counts && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Users</p>
                  <p className="text-base font-bold text-slate-900">{sysStatus.counts.users}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Customers</p>
                  <p className="text-base font-bold text-slate-900">{sysStatus.counts.customers}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Loans</p>
                  <p className="text-base font-bold text-slate-900">{sysStatus.counts.loans}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Collections</p>
                  <p className="text-base font-bold text-slate-900">{sysStatus.counts.collections}</p>
                </div>
              </div>
            )}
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
      <div className="flex flex-col md:flex-row gap-6">
        {/* Left Sidebar - Tabs */}
        <div className="w-full md:w-64 shrink-0">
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
        <div className="flex-1 min-w-0">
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
