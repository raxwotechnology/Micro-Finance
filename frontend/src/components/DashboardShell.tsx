"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Command,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { AppIcon } from "@/components/ui/AppIcon";
import { Button, ButtonLink } from "@/components/ui/Button";

export interface BottomNavItem {
  label: string;
  href: string;
  icon: string;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleLabel: string;
  homeHref: string;
  bottomNavItems: BottomNavItem[];
  showBack?: boolean;
  backHref?: string;
  breadcrumbs?: { label: string; href?: string }[];
  isAdmin?: boolean;
  children: React.ReactNode;
}

const ADMIN_SIDEBAR_GROUPS = [
  {
    group: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: "home" },
      { label: "Reports & Analytics", href: "/admin/reports", icon: "reports" },
    ],
  },
  {
    group: "Operations",
    items: [
      { label: "Customers", href: "/admin/customers", icon: "users" },
      { label: "Loans", href: "/admin/loans", icon: "loans" },
      { label: "Daily Collections", href: "/admin/collections", icon: "collections" },
      { label: "Arrears", href: "/admin/arrears", icon: "alert" },
    ],
  },
  {
    group: "Finance & HR",
    items: [
      { label: "Cash & Handover", href: "/admin/cash", icon: "handshake" },
      { label: "Finance Hub", href: "/admin/modules/finance-management", icon: "bank" },
      { label: "Employees", href: "/admin/employees", icon: "employee" },
      { label: "Salary & Payroll", href: "/admin/salary", icon: "award" },
    ],
  },
  {
    group: "Configuration",
    items: [
      { label: "Loan Products", href: "/admin/loan-products", icon: "sliders" },
      { label: "Interest Settings", href: "/admin/interest-settings", icon: "percent" },
      { label: "System Management", href: "/admin/modules/system-management", icon: "settings" },
    ],
  },
];

const QUICK_JUMP_LINKS = [
  { label: "Admin Dashboard", href: "/admin", icon: "home" },
  { label: "All Customers", href: "/admin/customers", icon: "users" },
  { label: "Register New Customer", href: "/admin/customers/new", icon: "plus" },
  { label: "All Loans & Applications", href: "/admin/loans", icon: "loans" },
  { label: "Daily Collections", href: "/admin/collections", icon: "collections" },
  { label: "Arrears & Overdue", href: "/admin/arrears", icon: "alert" },
  { label: "Cash Handover", href: "/admin/cash", icon: "handshake" },
  { label: "Employees Directory", href: "/admin/employees", icon: "employee" },
  { label: "Reports & Analytics", href: "/admin/reports", icon: "reports" },
];

export function DashboardShell({
  title,
  subtitle,
  roleLabel,
  homeHref,
  bottomNavItems,
  showBack = false,
  backHref,
  breadcrumbs,
  isAdmin = false,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredQuickLinks = QUICK_JUMP_LINKS.filter((item) =>
    item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const isNavActive = (href: string) => {
    const cleanHref = href.split("#")[0];
    if (cleanHref === homeHref) return pathname === cleanHref;
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-slate-200/80 transition-all duration-200 z-30 ${
          collapsed ? "w-[74px]" : "w-64"
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <Link href={homeHref} className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white flex items-center justify-center font-extrabold text-sm shadow-sm shadow-emerald-600/20 shrink-0">
              M
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate leading-tight">
                  MicroFinance
                </p>
                <p className="text-[11px] font-medium text-slate-400 truncate">
                  {roleLabel} Workspace
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {isAdmin ? (
            ADMIN_SIDEBAR_GROUPS.map((group) => (
              <div key={group.group}>
                {!collapsed && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {group.group}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isNavActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                          active
                            ? "bg-emerald-50 text-emerald-800 font-semibold shadow-2xs ring-1 ring-emerald-200/70"
                            : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                        } ${collapsed ? "justify-center" : ""}`}
                      >
                        <AppIcon
                          name={item.icon}
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            active
                              ? "text-emerald-600"
                              : "text-slate-400 group-hover:text-slate-700"
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Menu
                </p>
              )}
              {bottomNavItems.map((item) => {
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? "bg-emerald-50 text-emerald-800 font-semibold ring-1 ring-emerald-200/70"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    <AppIcon
                      name={item.icon}
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-emerald-600" : "text-slate-400 group-hover:text-slate-700"
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-100">
          <div
            className={`flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/60 ${
              collapsed ? "justify-center" : "justify-between"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                {roleLabel.slice(0, 2).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {roleLabel}
                  </p>
                  <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </p>
                </div>
              )}
            </div>
            {!collapsed && (
              <Link
                href="/login"
                title="Logout"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Modern Glassmorphic Top App Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 bg-white/85 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {showBack && pathname !== homeHref ? (
              <Button
                variant="secondary"
                size="icon"
                onClick={() => router.back()}
                aria-label="Go back"
                title="Go back"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            ) : (
              <Link
                href={homeHref}
                className="md:hidden w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs"
              >
                M
              </Link>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {title}
                </h1>
                {isAdmin && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Command Search Trigger */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 border border-slate-200/80 text-xs text-slate-500 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Quick jump...</span>
                <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 bg-white rounded border border-slate-200">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </button>
            )}

            {/* Notifications Popover */}
            <div className="relative">
              <Button
                variant="secondary"
                size="icon"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                title="Notifications"
                className="relative"
              >
                <Bell className="w-4 h-4 text-slate-600" />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-3 z-40">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-900">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <Link
                      href="/admin/loans"
                      onClick={() => setNotifOpen(false)}
                      className="block p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <p className="font-semibold text-slate-800">
                        3 Loan Applications Pending
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        10 mins ago
                      </p>
                    </Link>
                    <Link
                      href="/admin/cash"
                      onClick={() => setNotifOpen(false)}
                      className="block p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <p className="font-semibold text-slate-800">
                        Cash handover submitted (Rs. 15,000)
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        45 mins ago
                      </p>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {isAdmin && (
              <>
                <ButtonLink
                  href="/admin/modules/system-management"
                  variant="secondary"
                  size="sm"
                  leftIcon={<User className="w-3.5 h-3.5 text-slate-500" />}
                  className="hidden lg:inline-flex"
                >
                  Profile
                </ButtonLink>
                <ButtonLink
                  href="/admin/modules/system-management"
                  variant="secondary"
                  size="icon"
                  title="Account Settings"
                  className="hidden sm:inline-flex"
                >
                  <Settings className="w-4 h-4 text-slate-600" />
                </ButtonLink>
              </>
            )}

            <ButtonLink
              href="/login"
              variant="ghost"
              size="sm"
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <span className="hidden sm:inline">Logout</span>
            </ButtonLink>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1 text-xs text-slate-500"
              >
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.label}>
                    {idx > 0 && (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className="hover:text-emerald-700 font-medium transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-slate-900 font-semibold">
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
              <ButtonLink
                href={homeHref}
                variant="ghost"
                size="xs"
                leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
              >
                Dashboard
              </ButtonLink>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Quick Jump Command Modal (Ctrl+K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to module, customers, loans, reports..."
                className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
              {filteredQuickLinks.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  No matching pages found.
                </p>
              ) : (
                filteredQuickLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setCmdOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      <AppIcon name={item.icon} className="w-4 h-4 text-emerald-600" />
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
