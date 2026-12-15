"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";

const loanBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Loan Hub", href: "/admin/modules/loan-management", icon: "💳" },
  { label: "Applications", href: "/admin/loans/applications", icon: "📝" },
];

export default function LoanManagementHubPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLoanStats() {
      setLoading(true);
      const response = await api.get<{ stats: any }>("/loans/stats");
      if (response.data) {
        setStats(response.data.stats);
      }
      setLoading(false);
    }
    fetchLoanStats();
  }, []);

  const loanStats = stats ? [
    { label: "Total Applications", value: stats.totalApplications.toLocaleString(), icon: "📝", accent: "bg-sky-50 text-sky-700" },
    { label: "Active Loans", value: stats.activeLoans.toLocaleString(), icon: "💳", accent: "bg-emerald-50 text-primary-green" },
    { label: "Completed Loans", value: stats.completedLoans.toLocaleString(), icon: "✅", accent: "bg-light-green text-deep-green" },
    { label: "Total Disbursed", value: `Rs. ${(stats.totalDisbursed / 1000000).toFixed(1)}M`, icon: "💰", accent: "bg-violet-50 text-violet-700" },
    { label: "Outstanding Arrears", value: `Rs. ${(stats.totalOutstanding / 1000).toFixed(0)}K`, icon: "⚠️", accent: "bg-rose-50 text-rose-700" },
  ] : [];

const loanModules = [
  {
    title: "Loan Applications",
    description: "New applications and application processing",
    href: "/admin/loans/applications",
    icon: "📝",
    accent: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    title: "Active Loans",
    description: "Manage currently running loans",
    href: "/admin/loans",
    icon: "💳",
    accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    title: "Loan Disbursement",
    description: "Manage approved loan releases",
    href: "/admin/loans/disbursement",
    icon: "💸",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

  return (
    <DashboardShell
      title="Loan Management"
      subtitle="Applications, active loans & disbursement"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={loanBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Management" },
      ]}
    >
      {/* Loan Statistics Cards */}
      {loanStats.length > 0 && (
        <section className="mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {loanStats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col gap-2"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${stat.accent}`}
                >
                  {stat.icon}
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 truncate">{stat.label}</p>
                  <p className="text-lg font-extrabold text-slate-900 leading-tight">
                    {stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Loan Management Modules (3 Modules) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Loan Management Modules
            </h2>
            <p className="text-xs text-slate-500">
              Select a module to manage loan operations
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-deep-green border border-emerald-200 text-xs font-semibold">
            3 Modules
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loanModules.map((mod) => (
            <Link
              key={mod.title}
              href={mod.href}
              className="group bg-white border border-slate-200 hover:border-primary-green rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
            >
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${mod.accent}`}
              >
                {mod.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-deep-green truncate">
                    {mod.title}
                  </h3>
                  <span className="text-slate-400 group-hover:text-primary-green text-sm">
                    →
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{mod.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
