"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { ADMIN_MODULES } from "@/lib/adminModules";

const adminBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Customers", href: "/admin/modules/customer-management", icon: "👥" },
  { label: "Loans", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Collections", href: "/admin/modules/daily-collections", icon: "💵" },
  { label: "Reports", href: "/admin/modules/reports-analytics", icon: "📑" },
];

function AdminModuleLandingContent() {
  const params = useParams<{ slug: string }>();
  const mod = ADMIN_MODULES.find((m) => m.slug === params.slug);

  if (!mod) {
    return (
      <DashboardShell
        title="LAEL Investment Admin"
        subtitle="Module not found"
        roleLabel="Admin"
        homeHref="/admin"
        bottomNavItems={adminBottomNav}
        showBack
        isAdmin
        breadcrumbs={[
          { label: "Admin Dashboard", href: "/admin" },
          { label: "Not Found" },
        ]}
      >
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-base font-semibold text-slate-800">
            Module not found
          </p>
          <Link
            href="/admin"
            className="inline-block mt-4 px-4 py-2 rounded-xl bg-primary-green text-white text-sm font-semibold"
          >
            Back to Dashboard
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="LAEL Investment Admin"
      subtitle="Manage your finance operations"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={adminBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: mod.title },
      ]}
    >
      {/* Module Header */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 mb-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-3xl shrink-0 ${mod.accent}`}
          >
            {mod.icon}
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {mod.title}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">{mod.description}</p>
          </div>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-deep-green border border-emerald-200 text-xs font-semibold self-start sm:self-center">
          {mod.summaryMetric}
        </span>
      </section>

      {/* Sub-module Cards */}
      <section>
        <h3 className="text-base font-bold text-slate-900 mb-3">
          Available Operations
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mod.subModules.map((sub) => (
            <Link
              key={sub.title}
              href={sub.href}
              className="group bg-white border border-slate-200 hover:border-primary-green rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xl shrink-0">
                {sub.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-slate-900 group-hover:text-deep-green">
                    {sub.title}
                  </h4>
                  <span className="text-slate-400 group-hover:text-primary-green text-sm">
                    →
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{sub.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}

export default function AdminModuleLandingPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading module...</div>}>
      <AdminModuleLandingContent />
    </Suspense>
  );
}
