"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Customer Hub", href: "/admin/modules/customer-management", icon: "👥" },
  { label: "All Customers", href: "/admin/customers", icon: "📋" },
  { label: "Add Customer", href: "/admin/customers/new", icon: "➕" },
  { label: "Reports", href: "/admin/reports", icon: "📑" },
];

export default function CustomerManagementHubPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchCustomerStats() {
      setLoading(true);
      try {
        const response = await api.get<{ stats: any }>("/customers/stats");
        if (response.data) {
          setStats(response.data.stats);
        }
      } catch (err) {
        console.error("Failed to fetch customer stats:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCustomerStats();
  }, []);

  const customerStats = stats ? [
    { label: "Total Customers", value: (stats.totalCustomers ?? 0).toLocaleString(), sub: "Registered customers", icon: "👥", accent: "bg-sky-50 text-sky-700" },
    { label: "Active Customers", value: (stats.activeCustomers ?? 0).toLocaleString(), sub: "Currently active", icon: "✅", accent: "bg-emerald-50 text-primary-green" },
    { label: "New This Month", value: (stats.newThisMonth ?? 0).toLocaleString(), sub: "New registrations", icon: "🆕", accent: "bg-light-green text-deep-green" },
    { label: "Inactive Customers", value: (stats.inactiveCustomers ?? 0).toLocaleString(), sub: "Inactive accounts", icon: "⏸️", accent: "bg-amber-50 text-amber-700" },
  ] : [];

  const [quickSearch, setQuickSearch] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    router.push(q ? `/admin/customers?q=${encodeURIComponent(q)}` : "/admin/customers?focus=search");
  };

  const mainButtons = [
    {
      title: "All Customers",
      description: "View and manage all registered customers",
      href: "/admin/customers",
      icon: "📋",
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      title: "Add Customer",
      description: "Register a new customer",
      href: "/admin/customers/new",
      icon: "➕",
      accent: "bg-sky-50 text-sky-700 border-sky-200",
    },
  ];

  return (
    <DashboardShell
      title="Customer Management"
      subtitle="Profiles, registration, verification & reports"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={customerBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Customer Management" },
      ]}
    >
      {/* Search Customers */}
      <form onSubmit={handleSearchSubmit} className="mb-6">
        <div className="relative flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              🔍
            </span>
            <input
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search customers by NIC, name, phone, or Customer ID..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green shadow-xs"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 rounded-2xl bg-primary-green hover:bg-deep-green text-white text-sm font-semibold transition-colors shrink-0"
          >
            Search
          </button>
        </div>
      </form>

      {/* Customer Statistics */}
      {customerStats.length > 0 && (
        <section className="mb-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {customerStats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-3"
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${stat.accent}`}
                >
                  {stat.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">{stat.label}</p>
                  <p className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                    {stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Management Main Buttons */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Customer Operations
            </h2>
            <p className="text-xs text-slate-500">
              Select an action to manage customers
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mainButtons.map((btn) => (
            <Link
              key={btn.title}
              href={btn.href}
              className="group bg-white border border-slate-200 hover:border-primary-green rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
            >
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${btn.accent}`}
              >
                {btn.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-deep-green">
                    {btn.title}
                  </h3>
                  <span className="text-slate-400 group-hover:text-primary-green text-sm">
                    →
                  </span>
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
