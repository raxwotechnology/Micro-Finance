"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_MODULES } from "@/lib/adminModules";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { AdminAnalyticsCharts } from "@/components/charts/AdminAnalyticsCharts";

const financialOverviewCards = [
  {
    label: "Total Customers",
    value: "1,250",
    change: "+4.2%",
    positive: true,
    icon: "users",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
  {
    label: "Active Loans",
    value: "850",
    change: "+2.8%",
    positive: true,
    icon: "loans",
    accent: "bg-sky-50 text-sky-700 border-sky-200/70",
  },
  {
    label: "Outstanding Balance",
    value: "Rs. 2.5M",
    change: "-1.5%",
    positive: false,
    icon: "wallet",
    accent: "bg-violet-50 text-violet-700 border-violet-200/70",
  },
  {
    label: "Today's Collection",
    value: "Rs. 85K",
    change: "+12.4%",
    positive: true,
    icon: "collections",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
];

const recentTransactions: {
  title: string;
  ref: string;
  amount: string;
  status: string;
  tone: BadgeTone;
  amountClass: string;
}[] = [
  {
    title: "Customer Payment",
    ref: "Loan #LN1001",
    amount: "+ Rs. 500",
    status: "Paid",
    tone: "emerald",
    amountClass: "text-emerald-700",
  },
  {
    title: "Loan Disbursement",
    ref: "Loan #LN1002",
    amount: "- Rs. 25,000",
    status: "Approved",
    tone: "sky",
    amountClass: "text-rose-600",
  },
  {
    title: "Employee Handover",
    ref: "Employee #EMP04",
    amount: "+ Rs. 15,000",
    status: "Verified",
    tone: "violet",
    amountClass: "text-emerald-700",
  },
];

const notifications = [
  {
    title: "3 Loan Applications Pending Approval",
    time: "10 mins ago",
    href: "/admin/loans",
  },
  {
    title: "Employee #EMP04 submitted cash handover (Rs. 15,000)",
    time: "45 mins ago",
    href: "/admin/cash",
  },
  {
    title: "Daily collection target reached 85% for today",
    time: "2 hours ago",
    href: "/admin/collections",
  },
];

const emptySubscribe = () => () => {};

export default function AdminDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () =>
      new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "short",
      }),
    () => ""
  );

  const filteredModules = ADMIN_MODULES.filter((mod) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      mod.title.toLowerCase().includes(q) ||
      mod.description.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardShell
      title="MicroFinance Admin"
      subtitle="Manage your finance operations"
      roleLabel="Admin"
      homeHref="/admin"
      isAdmin
    >
      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search modules, customers, or operations..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 shadow-2xs transition-all"
          />
        </div>
      </div>

      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-white p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-emerald-950/10">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Welcome back, Admin
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
            Manage your finance operations from one central command center.
          </p>
          {todayStr && (
            <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white text-xs font-medium">
              <Calendar className="w-3.5 h-3.5 text-emerald-300" />
              {todayStr}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink
            href="/admin/customers/new"
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="plus" className="w-3.5 h-3.5" />}
          >
            New Customer
          </ButtonLink>
          <ButtonLink
            href="/admin/loans"
            variant="primary"
            size="sm"
            rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
            className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold"
          >
            Review Loans
          </ButtonLink>
        </div>
      </section>

      {/* Financial Summary Cards */}
      <section className="mb-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {financialOverviewCards.map((card) => (
            <div
              key={card.label}
              className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-sm transition-shadow flex items-center gap-3.5"
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.accent}`}
              >
                <AppIcon name={card.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500 truncate">
                  {card.label}
                </p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight tabular-nums mt-0.5">
                  {card.value}
                </p>
                <p
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-0.5 tabular-nums ${
                    card.positive ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {card.positive ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {card.change}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Management Modules */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Management Modules
            </h3>
            <p className="text-xs text-slate-500">
              Select a module to open its sub-navigation and operations
            </p>
          </div>
          <Badge tone="emerald" dot={false}>
            {filteredModules.length} Modules
          </Badge>
        </div>

        {filteredModules.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center text-sm text-slate-500">
            No modules match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map((mod) => (
              <Link
                key={mod.slug}
                href={`/admin/modules/${mod.slug}`}
                className="group bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-150 flex items-start gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${mod.accent}`}
                >
                  <AppIcon name={mod.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-emerald-800 truncate transition-colors">
                      {mod.title}
                    </h4>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {mod.description}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-2.5">
                    {mod.subModules.length} Sub-module
                    {mod.subModules.length > 1 ? "s" : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Charts & Analytics */}
      <AdminAnalyticsCharts />

      {/* Recent Transactions & Notifications */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Recent Transactions
            </h3>
            <ButtonLink
              href="/admin/collections"
              variant="ghost"
              size="xs"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              All Activity
            </ButtonLink>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTransactions.map((tx) => (
              <div
                key={tx.ref}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {tx.title}
                  </p>
                  <p className="text-xs text-slate-500">{tx.ref}</p>
                </div>
                <div className="text-right flex items-center gap-3">
                  <span
                    className={`text-sm font-bold tabular-nums ${tx.amountClass}`}
                  >
                    {tx.amount}
                  </span>
                  <Badge tone={tx.tone}>{tx.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Notifications
          </h3>
          <div className="space-y-2.5">
            {notifications.map((note) => (
              <Link
                key={note.title}
                href={note.href}
                className="block p-3 rounded-xl bg-slate-50/80 hover:bg-emerald-50/70 border border-slate-200/60 hover:border-emerald-200 transition-colors"
              >
                <p className="text-xs font-semibold text-slate-800">
                  {note.title}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">{note.time}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
