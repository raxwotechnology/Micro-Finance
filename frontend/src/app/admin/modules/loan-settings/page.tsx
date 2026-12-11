"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";

const settingsBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Settings Hub", href: "/admin/modules/loan-settings", icon: "📋" },
  { label: "Products", href: "/admin/loan-products", icon: "📦" },
  { label: "Interest", href: "/admin/interest-settings", icon: "📈" },
  { label: "Rules", href: "/admin/loan-settings/calculation-rules", icon: "⚙️" },
];

const navButtons = [
  { title: "Loan Products", description: "Different loan schemes & limits", href: "/admin/loan-products", icon: "📦", accent: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { title: "Interest Configuration", description: "Flat, reducing balance & daily interest rules", href: "/admin/interest-settings", icon: "📈", accent: "bg-sky-50 text-sky-700 border-sky-200" },
  { title: "Loan Duration", description: "30 / 60 / 90 / custom days", href: "/admin/loan-settings/durations", icon: "⏳", accent: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { title: "Repayment Settings", description: "Daily, weekly, monthly & grace period", href: "/admin/loan-settings/repayment", icon: "📅", accent: "bg-violet-50 text-violet-700 border-violet-200" },
  { title: "Document Charges", description: "First payment processing charges", href: "/admin/document-charges", icon: "📄", accent: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  { title: "Arrears & Penalties", description: "Missed payment interest & penalty rules", href: "/admin/loan-settings/penalties", icon: "⚠️", accent: "bg-rose-50 text-rose-700 border-rose-200" },
  { title: "Loan Calculation Rules", description: "Installment rounding & allocation order", href: "/admin/loan-settings/calculation-rules", icon: "🧮", accent: "bg-amber-50 text-amber-700 border-amber-200" },
  { title: "Settings History", description: "Previous configurations & audit trail", href: "/admin/loan-settings/calculation-rules?tab=history", icon: "📜", accent: "bg-slate-100 text-slate-700 border-slate-300" },
];

export default function LoanSettingsHubPage() {
  const [stats, setStats] = useState({
    activeProducts: 0,
    interestSettingsConfigured: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [productsRes, interestRes] = await Promise.all([
          api.get<{ products: any[] }>("/loan-products"),
          api.get<{ settings: any }>("/interest-settings"),
        ]);

        if (productsRes.data && productsRes.data.products) {
          setStats((prev) => ({
            ...prev,
            activeProducts: productsRes.data!.products.length,
          }));
        }

        if (interestRes.data && interestRes.data.settings) {
          setStats((prev) => ({
            ...prev,
            interestSettingsConfigured: true,
          }));
        }
      } catch (error) {
        console.error("Failed to fetch loan settings stats:", error);
      }
      setLoading(false);
    }
    fetchStats();
  }, []);

  const summaryCards = [
    { label: "Active Loan Products", value: stats.activeProducts.toString(), icon: "📦", accent: "bg-emerald-50 text-primary-green" },
    { label: "Interest Configured", value: stats.interestSettingsConfigured ? "Yes" : "No", icon: "📈", accent: stats.interestSettingsConfigured ? "bg-sky-50 text-sky-700" : "bg-amber-50 text-amber-700" },
  ];

  return (
    <DashboardShell
      title="Loan Settings"
      subtitle="Configure loan products, interest plans, durations, charges & rules"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={settingsBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Loan Settings" },
      ]}
    >
      <section className="mb-8">
        {loading ? (
          <div className="text-center py-4 text-slate-500">Loading...</div>
        ) : (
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
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Configuration Modules</h2>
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
