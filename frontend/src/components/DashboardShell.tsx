"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Bell,
  LogOut,
  Settings,
  User,
  X,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { clearCache } from "@/lib/dataCache";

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
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = () => {
    clearCache();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    localStorage.removeItem("employeeCheckedIn");
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Modern Glassmorphic Top App Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 bg-white/85 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {showBack ? (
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
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-xs"
              >
                <img
                  src="/images/logo.jpg"
                  alt="LAEL Investment Logo"
                  className="w-full h-full object-cover"
                />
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
                      href={isAdmin ? "/admin/loans" : "/employee/loans"}
                      onClick={() => setNotifOpen(false)}
                      className="block p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <p className="font-semibold text-slate-800">
                        {isAdmin ? "3 Loan Applications Pending" : "Daily Collection Tasks"}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        10 mins ago
                      </p>
                    </Link>
                    <Link
                      href={isAdmin ? "/admin/cash" : "/employee/cash"}
                      onClick={() => setNotifOpen(false)}
                      className="block p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <p className="font-semibold text-slate-800">
                        {isAdmin ? "Cash handover submitted (Rs. 15,000)" : "Cash Handover Reminder"}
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

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-sm font-medium transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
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

        {/* Bottom Navigation Bar */}
        {bottomNavItems && bottomNavItems.length > 0 && (
          <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 md:hidden z-30">
            <div className="flex items-center justify-around py-2">
              {bottomNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-emerald-700 transition-colors"
                >
                  <span className="text-lg mb-0.5">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
