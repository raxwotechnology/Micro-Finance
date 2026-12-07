"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "home" },
  { label: "Collect", href: "/employee/collections", icon: "collections" },
  { label: "Loans", href: "/employee/loans", icon: "loans" },
  { label: "Expenses", href: "/employee/expenses", icon: "receipt" },
];

const overviewCards = [
  {
    label: "Assigned Customers",
    value: "45",
    sub: "Assigned to you",
    icon: "users",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
  {
    label: "Active Loans",
    value: "18",
    sub: "Currently running",
    icon: "loans",
    accent: "bg-sky-50 text-sky-700 border-sky-200/70",
  },
  {
    label: "Today's Visits",
    value: "12",
    sub: "Scheduled visits",
    icon: "bike",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
  {
    label: "Overdue Customers",
    value: "5",
    sub: "Need follow-up",
    icon: "alert",
    accent: "bg-rose-50 text-rose-700 border-rose-200/70",
  },
];

const quickActions = [
  {
    title: "My Customers",
    desc: "Assigned customer list",
    href: "/employee/customers",
    icon: "users",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
  {
    title: "My Loans",
    desc: "Assigned loan details",
    href: "/employee/loans",
    icon: "loans",
    accent: "bg-sky-50 text-sky-700 border-sky-200/70",
  },
  {
    title: "Collect Payment",
    desc: "Record customer payments",
    href: "/employee/collections",
    icon: "collections",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
];

const todaysTasks: {
  customer: string;
  loanId: string;
  amount: string;
  status: string;
  tone: BadgeTone;
}[] = [
  {
    customer: "Customer A",
    loanId: "LN-001",
    amount: "Rs. 2,000",
    status: "Paid",
    tone: "emerald",
  },
  {
    customer: "Customer B",
    loanId: "LN-002",
    amount: "Rs. 1,500",
    status: "Pending",
    tone: "amber",
  },
  {
    customer: "Customer C",
    loanId: "LN-003",
    amount: "Rs. 3,000",
    status: "Overdue",
    tone: "rose",
  },
];

export default function EmployeeDashboardPage() {
  const [checkedIn, setCheckedIn] = useState(false);

  const toggleCheckIn = () => {
    setCheckedIn((prev) => {
      const next = !prev;
      if (next) {
        toast.success("Checked in for field duty");
      } else {
        toast.info("Checked out from field duty");
      }
      return next;
    });
  };

  return (
    <DashboardShell
      title="MicroFinance · Employee"
      subtitle="Field Collection Officer"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
    >
      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-white p-6 mb-5 flex flex-wrap items-center justify-between gap-4 shadow-md shadow-emerald-950/10">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Good Morning, Officer
            </h2>
            <Badge tone="emerald">
              {checkedIn ? "On Duty" : "Standby"}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
            Assigned customers, loans & daily collection tasks
          </p>
        </div>

        <Button
          variant={checkedIn ? "destructive" : "secondary"}
          size="md"
          onClick={toggleCheckIn}
          leftIcon={
            checkedIn ? (
              <Clock className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )
          }
        >
          {checkedIn ? "Check Out" : "Check In"}
        </Button>
      </section>

      {/* Collection Time Restriction */}
      <div className="mb-6 p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-xs text-amber-900 flex items-center gap-2.5">
        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>Collection Window:</strong> Payment entries are allowed between{" "}
          <strong>7:00 AM – 7:00 PM (Sri Lanka Time)</strong>. History & reports
          remain accessible 24/7.
        </span>
      </div>

      {/* Overview Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-7">
        {overviewCards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5"
          >
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.accent}`}
            >
              <AppIcon name={card.icon} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 truncate">
                {card.label}
              </p>
              <p className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight tabular-nums">
                {card.value}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{card.sub}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Quick Action Buttons */}
      <section className="mb-8">
        <h3 className="text-base font-bold text-slate-900 mb-3 tracking-tight">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {quickActions.map((act) => (
            <Link
              key={act.title}
              href={act.href}
              className="group bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-150 flex items-center gap-3.5"
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${act.accent}`}
              >
                <AppIcon name={act.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  {act.title}
                </h4>
                <p className="text-xs text-slate-500 truncate">{act.desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Today's Collection Summary & Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Today&apos;s Collection Summary
          </h3>
          <div className="flex justify-between">
            <span className="text-slate-500">Expected Collection</span>
            <span className="font-bold tabular-nums">Rs. 50,000</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Collected Today</span>
            <span className="font-bold text-emerald-700 tabular-nums">
              Rs. 35,000
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Remaining</span>
            <span className="font-bold text-rose-600 tabular-nums">
              Rs. 15,000
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Customers Paid / Pending</span>
            <span className="font-semibold tabular-nums">12 Paid · 6 Pending</span>
          </div>
          <div className="pt-2">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
                style={{ width: "70%" }}
              />
            </div>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1.5 text-right tabular-nums">
              70% Achieved
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900">
              Today&apos;s Collection Tasks
            </h3>
            <ButtonLink
              href="/employee/collections"
              variant="ghost"
              size="xs"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              Open Collector
            </ButtonLink>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {todaysTasks.map((t) => (
              <div
                key={t.loanId}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {t.customer} –{" "}
                    <span className="text-emerald-700 tabular-nums">
                      {t.loanId}
                    </span>
                  </p>
                  <p className="text-slate-500 tabular-nums">Due: {t.amount}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={t.tone}>{t.status}</Badge>
                  <ButtonLink
                    href="/employee/collections"
                    variant="soft"
                    size="xs"
                  >
                    Collect
                  </ButtonLink>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Follow-ups & Recent Activities */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Pending Follow-ups
          </h3>
          <p className="text-slate-600">
            • Missed installment follow-ups (5 customers)
          </p>
          <p className="text-slate-600">
            • Loan document & guarantor verification (2 pending)
          </p>
          <p className="text-slate-600">• Customer payment reminders</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Recent Activities
          </h3>
          <p className="text-slate-600">
            • Customer payment recorded (LN-001 · Rs. 2,000)
          </p>
          <p className="text-slate-600">
            • Customer visit completed (Customer A)
          </p>
        </div>
      </section>
    </DashboardShell>
  );
}
