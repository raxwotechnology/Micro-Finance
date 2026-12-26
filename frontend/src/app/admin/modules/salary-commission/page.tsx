"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";
import { toSLMonth } from "@/lib/dates";

const salaryBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Salary Hub", href: "/admin/modules/salary-commission", icon: "🏅" },
  { label: "Salaries", href: "/admin/salary", icon: "💰" },
  { label: "Payroll", href: "/admin/salary/payroll", icon: "🧮" },
  { label: "Payslips", href: "/admin/salary/payslips", icon: "📄" },
];

const navButtons = [
  { title: "Payroll Processing", description: "Monthly salary calculations & net payable", href: "/admin/salary/payroll", icon: "🧮", accent: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { title: "Payslips", description: "Employee salary slips & PDF download", href: "/admin/salary/payslips", icon: "📄", accent: "bg-cyan-50 text-cyan-700 border-cyan-200" },
];

export default function SalaryCommissionHubPage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    async function fetchSalaryStats() {
      const month = toSLMonth();
      const response = await api.get<{ stats: any }>(`/salary/stats?month=${month}`);
      if (response.data) {
        setStats(response.data.stats);
      }
    }
    fetchSalaryStats();
  }, []);

  const summaryCards = stats
    ? [
        { label: "Total Monthly Payroll", value: `Rs. ${(stats.totalMonthlyPayroll ?? 0).toLocaleString()}`, icon: "💰", accent: "bg-emerald-50 text-primary-green" },
        { label: "Employees", value: (stats.employees ?? 0).toLocaleString(), icon: "🧑‍💼", accent: "bg-sky-50 text-sky-700" },
        { label: "Pending Salaries", value: `Rs. ${(stats.pendingSalaries ?? 0).toLocaleString()}`, icon: "⏳", accent: "bg-amber-50 text-amber-700" },
        { label: "Paid Salaries", value: `Rs. ${(stats.paidSalaries ?? 0).toLocaleString()}`, icon: "✅", accent: "bg-light-green text-deep-green" },
      ]
    : [];

  return (
    <DashboardShell
      title="Salary & Commission Management"
      subtitle="Basic salaries, commissions, payroll processing & payslips"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={salaryBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Salary & Commission" },
      ]}
    >
      {summaryCards.length > 0 && (
        <section className="mb-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {summaryCards.map((card) => (
              <div key={card.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${card.accent}`}>
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">{card.label}</p>
                  <p className="text-lg font-extrabold text-slate-900 leading-tight">{card.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Payroll & Commission Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {navButtons.map((btn) => (
            <Link
              key={btn.title}
              href={btn.href}
              className="group bg-white border border-slate-200 hover:border-primary-green rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
            >
              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${btn.accent}`}>
                {btn.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-deep-green truncate">{btn.title}</h3>
                  <span className="text-slate-400 group-hover:text-primary-green text-sm">→</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{btn.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
