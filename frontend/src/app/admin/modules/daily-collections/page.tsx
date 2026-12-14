"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import api from "@/lib/api";

const collectionBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Collections Hub", href: "/admin/modules/daily-collections", icon: "💵" },
  { label: "Today", href: "/admin/collections", icon: "📋" },
  { label: "Schedule", href: "/admin/collections/schedule", icon: "📅" },
  { label: "Handovers", href: "/admin/cash", icon: "🤝" },
];

const navButtons = [
  {
    title: "Today's Collections",
    description: "All payments collected and due today",
    href: "/admin/collections",
    icon: "💵",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    title: "Collection Schedule",
    description: "Due payments by date, overdue & employee",
    href: "/admin/collections/schedule",
    icon: "📅",
    accent: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    title: "Missed Payments",
    description: "Overdue customers, arrears & penalties",
    href: "/admin/arrears",
    icon: "⚠️",
    accent: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    title: "Payment History",
    description: "Complete searchable collection records",
    href: "/admin/collections?view=history",
    icon: "📜",
    accent: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  {
    title: "Cash Handovers",
    description: "Verify employee cash handover requests",
    href: "/admin/cash",
    icon: "🤝",
    accent: "bg-teal-50 text-teal-700 border-teal-200",
  },
];

export default function DailyCollectionsHubPage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    async function fetchCollectionStats() {
      try {
        const response = await api.get<{ stats: any }>("/collections/stats");
        if (response.data) {
          setStats(response.data.stats);
        } else {
          setStats({});
        }
      } catch {
        setStats({});
      }
    }
    fetchCollectionStats();
  }, []);

  const summaryCards = stats
    ? [
        { label: "Today's Expected", value: `Rs. ${(stats.todayExpected ?? 0).toLocaleString()}`, icon: "🎯", accent: "bg-sky-50 text-sky-700" },
        { label: "Collected Today", value: `Rs. ${(stats.todayCollected ?? 0).toLocaleString()}`, icon: "💵", accent: "bg-emerald-50 text-primary-green" },
        { label: "Remaining", value: `Rs. ${(stats.remaining ?? 0).toLocaleString()}`, icon: "⏳", accent: "bg-amber-50 text-amber-700" },
        { label: "Pending Handovers", value: (stats.pendingHandovers ?? 0).toLocaleString(), icon: "🤝", accent: "bg-violet-50 text-violet-700" },
      ]
    : [];

  return (
    <DashboardShell
      title="Daily Collections"
      subtitle="Monitor daily collections, schedules, handovers & arrears"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={collectionBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Daily Collections" },
      ]}
    >
      <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
        <span>
          🕒 <strong>Collection Entry Window:</strong> Employees can record collections between{" "}
          <strong>7:00 AM – 7:00 PM (Sri Lanka Time)</strong>. Payment history is viewable 24/7.
        </span>
      </div>

      {summaryCards.length > 0 && (
        <section className="mb-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {summaryCards.map((card) => (
              <div
                key={card.label}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-3"
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${card.accent}`}
                >
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">{card.label}</p>
                  <p className="text-lg font-extrabold text-slate-900 leading-tight">
                    {card.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 mb-8 shadow-xs">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-800">Collection Progress</span>
            <span className="font-bold text-deep-green">
              Rs. {(stats.todayCollected ?? 0).toLocaleString()} / Rs. {(stats.todayExpected ?? 0).toLocaleString()} ({(stats.collectionPercentage ?? 0).toFixed(1)}%)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-primary-green rounded-full" style={{ width: `${Math.min(100, stats.collectionPercentage ?? 0)}%` }} />
          </div>
        </section>
      ) : (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 mb-8 shadow-xs">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-800">Collection Progress</span>
            <span className="font-bold text-deep-green">Loading...</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-slate-300 rounded-full" style={{ width: "0%" }} />
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          Collection Operations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {navButtons.map((btn) => (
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
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-deep-green truncate">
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
