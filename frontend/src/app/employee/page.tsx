"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { AppIcon } from "@/components/ui/AppIcon";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/useAuth";
import { DataStatus } from "@/components/DataStatus";
import {
  employeeCustomersUrl,
  employeeLoansUrl,
  employeeTodaysCollectionsUrl,
  useCachedGet,
} from "@/lib/dataCache";
import { toSLDate } from "@/lib/dates";
import { round2 } from "@/lib/loanMath";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Collect", href: "/employee/collections", icon: "💰" },
  { label: "Loans", href: "/employee/loans", icon: "💵" },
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

export default function EmployeeDashboardPage() {
  const { user: authUser, isAuthenticated, loading: authLoading } = useAuth("employee");
  const [checkedIn, setCheckedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Load check-in state from localStorage
  useEffect(() => {
    const savedCheckIn = localStorage.getItem("employeeCheckedIn");
    if (savedCheckIn === "true") {
      setCheckedIn(true);
    }
  }, []);
  const [overviewData, setOverviewData] = useState({
    assignedCustomers: 0,
    activeLoans: 0,
    todaysVisits: 0,
    overdueCustomers: 0,
  });
  const [taskFilter, setTaskFilter] = useState<"all" | "pending" | "collected">("all");
  const [todaysTasks, setTodaysTasks] = useState<{
    customer: string;
    loanId: string;
    subtitle: string;
    status: string;
    tone: BadgeTone;
    isPaid: boolean;
    isPartialToday: boolean;
    isCollectedToday: boolean;
  }[]>([]);
  const [collectionSummary, setCollectionSummary] = useState({
    expected: 0,
    collected: 0,
    remaining: 0,
    paidCount: 0,
    pendingCount: 0,
  });
  const [pendingFollowups, setPendingFollowups] = useState<{
    customer: string;
    loanId: string;
    type: string;
    daysOverdue: number;
  }[]>([]);
  const [recentActivities, setRecentActivities] = useState<{
    customer: string;
    loanId: string;
    amount: number;
    status: string;
    time: string;
  }[]>([]);

  const employeeId = isAuthenticated ? authUser?.id || authUser?._id : undefined;
  const customersQuery = useCachedGet(
    employeeId ? employeeCustomersUrl(employeeId) : null
  );
  const loansQuery = useCachedGet(employeeId ? employeeLoansUrl(employeeId) : null);
  const todaysQuery = useCachedGet(
    employeeId ? employeeTodaysCollectionsUrl(employeeId) : null
  );
  const recentQuery = useCachedGet(
    employeeId ? `/collections?employeeId=${employeeId}&limit=5` : null
  );
  const queries = [customersQuery, loansQuery, todaysQuery, recentQuery];
  // "-" stays until every figure is known, so that a failed request never looks like 0
  const loading = queries.some((q) => q.data === undefined);
  const loadError = queries.find((q) => q.error)?.error;

  useEffect(() => {
    if (loadError) toast.error("Failed to load dashboard data");
  }, [loadError]);

  useEffect(() => {
    // Get current user from localStorage/sessionStorage
    const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (
      !customersQuery.data ||
      !loansQuery.data ||
      !todaysQuery.data ||
      !recentQuery.data
    ) {
      return;
    }
    const customers = customersQuery.data.customers || [];
    const loansWithSchedule = loansQuery.data.loans || [];

    const today = toSLDate();
    const todaysCollections = (todaysQuery.data.collections || []).filter((c: any) =>
      c.collectedAt && toSLDate(c.collectedAt) === today
    );

    // Calculate overview data
    const openLoans = loansWithSchedule.filter(
      (l: any) => l.status === "active" || l.status === "overdue"
    );
    const activeLoans = openLoans.length;
    const overdueLoans = openLoans.filter((l: any) => l.isOverdue);
    const overdueCustomers = new Set(
      overdueLoans.map((l: any) => l.customerId?._id)
    ).size;

    // Installments due today or past-due (arrears + late interest)
    const dueUpToTodayRows = (l: any) =>
      (l.schedule || []).filter((s: any) => toSLDate(s.dueDate) <= today);

    const rowOutstanding = (s: any) =>
      round2((s.unpaidAmount ?? 0) + (s.lateInterestDue ?? 0));

    const dueToday: { loan: any; row: any }[] = loansWithSchedule
      .map((l: any) => ({
        loan: l,
        row: (l.schedule || []).find(
          (s: any) => toSLDate(s.dueDate) === today
        ),
      }))
      .filter(({ row }: { row: any }) => row);

    const pendingLoans = openLoans.filter((l: any) =>
      dueUpToTodayRows(l).some((s: any) => rowOutstanding(s) > 0)
    );
    const todaysVisits = pendingLoans.length;

    const validTodaysCollections = todaysCollections.filter(
      (c: any) => c.status !== "missed" && c.status !== "reversed"
    );
    const collected = round2(
      validTodaysCollections.reduce((sum: number, c: any) => sum + (c.amountPaid || 0), 0)
    );
    const remaining = round2(
      openLoans.reduce(
        (sum: number, l: any) =>
          sum +
          dueUpToTodayRows(l).reduce(
            (sSum: number, s: any) => sSum + rowOutstanding(s),
            0
          ),
        0
      )
    );
    const expected = round2(collected + remaining);
    const paidCount = new Set(
      validTodaysCollections
        .map((c: any) => c.customerId?._id || c.customerId)
        .filter(Boolean)
    ).size;
    const pendingCount = new Set(
      pendingLoans
        .map((l: any) => l.customerId?._id || l.customerId)
        .filter(Boolean)
    ).size;

    const paidTodayByLoanId = new Map<string, number>();
    for (const c of validTodaysCollections) {
      const key = String(c.loanId?._id || c.loanId || "");
      if (!key) continue;
      paidTodayByLoanId.set(
        key,
        round2((paidTodayByLoanId.get(key) || 0) + (c.amountPaid || 0))
      );
    }

    const dueTodayByLoanId = new Map<string, any>();
    for (const { loan: l, row } of dueToday) {
      dueTodayByLoanId.set(String(l._id || l.loanId), row);
    }

    const taskLoanMap = new Map<string, any>();
    for (const l of pendingLoans) {
      taskLoanMap.set(String(l._id || l.loanId), l);
    }
    for (const { loan: l } of dueToday) {
      const key = String(l._id || l.loanId);
      if (!taskLoanMap.has(key)) taskLoanMap.set(key, l);
    }
    for (const l of loansWithSchedule) {
      const key = String(l._id || l.loanId);
      if (paidTodayByLoanId.has(key) && !taskLoanMap.has(key)) {
        taskLoanMap.set(key, l);
      }
    }

    const formatMoney = (val: number) =>
      `Rs. ${val.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

    const tasks = Array.from(taskLoanMap.values())
      .map((l: any) => {
        const key = String(l._id || l.loanId);
        const loanRemaining = round2(
          dueUpToTodayRows(l).reduce(
            (sSum: number, s: any) => sSum + rowOutstanding(s),
            0
          )
        );
        const paidTodayAmount = paidTodayByLoanId.get(key) || 0;
        const todayRow = dueTodayByLoanId.get(key);
        const isPaid = loanRemaining <= 0;
        const isCollectedToday = paidTodayAmount > 0;
        const isPartialToday = !isPaid && isCollectedToday;
        const isAdvancePaid = isPaid && !isCollectedToday;

        let subtitle = `Due: ${formatMoney(loanRemaining)}`;
        let status = "Pending";
        let tone: BadgeTone = "amber";

        if (isPaid && isCollectedToday) {
          subtitle = `Paid Today: ${formatMoney(paidTodayAmount)}`;
          status = "Collected";
          tone = "emerald";
        } else if (isAdvancePaid) {
          const coveredAmount = Number(todayRow?.amount || l.dailyInstallment || 0);
          subtitle = `Already Paid Earlier (${formatMoney(coveredAmount)})`;
          status = "Advance Paid";
          tone = "slate";
        } else if (isPartialToday) {
          subtitle = `Paid Today: ${formatMoney(paidTodayAmount)} · Remaining Due: ${formatMoney(loanRemaining)}`;
          status = "Partial Today";
          tone = "sky";
        }

        return {
          customer: l.customerId?.fullName || "Unknown",
          loanId: l.loanId || "Unknown",
          subtitle,
          status,
          tone,
          isPaid,
          isPartialToday,
          isCollectedToday,
        };
      })
      .sort((a, b) => {
        const rank = (t: typeof a) =>
          !t.isPaid ? 0 : t.isCollectedToday ? 1 : 2;
        return rank(a) - rank(b);
      });

    const followups = overdueLoans.slice(0, 5).map((l: any) => ({
      customer: l.customerId?.fullName || "Unknown",
      loanId: l.loanId || "Unknown",
      type: "Overdue Payment",
      daysOverdue: l.daysOverdue || 0,
    }));

    // Fetch recent activities (recent collections)
    const recent = (recentQuery.data.collections || []).slice(0, 5).map((c: any) => {
      const time = c.collectedAt
        ? new Date(c.collectedAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Unknown";
      return {
        customer: c.customerId?.fullName || "Unknown",
        loanId: c.loanId?.loanId || "Unknown",
        amount: c.amountPaid || 0,
        status: c.status || "paid",
        time,
      };
    });

    setOverviewData({
      assignedCustomers: customers.length,
      activeLoans,
      todaysVisits,
      overdueCustomers,
    });

    setTodaysTasks(tasks);
    setCollectionSummary({
      expected,
      collected,
      remaining,
      paidCount,
      pendingCount,
    });
    setPendingFollowups(followups);
    setRecentActivities(recent);
  }, [customersQuery.data, loansQuery.data, todaysQuery.data, recentQuery.data]);

  const toggleCheckIn = () => {
    setCheckedIn((prev) => {
      const next = !prev;
      localStorage.setItem("employeeCheckedIn", String(next));
      if (next) {
        toast.success("Checked in for field duty");
      } else {
        toast.info("Checked out from field duty");
      }
      return next;
    });
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const getUserName = () => {
    return authUser?.name || currentUser?.name || "Officer";
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      title="LAEL Investment · Employee"
      subtitle="Field Collection Officer"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
    >
      <DataStatus queries={queries} />

      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-white p-6 mb-5 flex flex-wrap items-center justify-between gap-4 shadow-md shadow-emerald-950/10">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {getGreeting()}, {getUserName()}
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
          <strong>7:00 AM – 8:00 PM (Sri Lanka Time)</strong>. History & reports
          remain accessible 24/7.
        </span>
      </div>

      {/* Overview Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-7">
        {[
          {
            label: "Assigned Customers",
            value: overviewData.assignedCustomers.toString(),
            sub: "Assigned to you",
            icon: "users",
            accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
          },
          {
            label: "Active Loans",
            value: overviewData.activeLoans.toString(),
            sub: "Currently running",
            icon: "loans",
            accent: "bg-sky-50 text-sky-700 border-sky-200/70",
          },
          {
            label: "Today's Visits",
            value: overviewData.todaysVisits.toString(),
            sub: "Scheduled visits",
            icon: "bike",
            accent: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
          },
          {
            label: "Overdue Customers",
            value: overviewData.overdueCustomers.toString(),
            sub: "Need follow-up",
            icon: "alert",
            accent: "bg-rose-50 text-rose-700 border-rose-200/70",
          },
        ].map((card) => (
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
                {loading ? "-" : card.value}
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
            <span className="text-slate-500">Expected Collection (incl. Arrears &amp; DI)</span>
            <span className="font-bold tabular-nums">
              {loading ? "-" : `Rs. ${collectionSummary.expected.toLocaleString()}`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Collected Today</span>
            <span className="font-bold text-emerald-700 tabular-nums">
              {loading ? "-" : `Rs. ${collectionSummary.collected.toLocaleString()}`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Remaining (Daily Outstanding)</span>
            <span className="font-bold text-rose-600 tabular-nums">
              {loading ? "-" : `Rs. ${collectionSummary.remaining.toLocaleString()}`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Customers Paid / Pending</span>
            <span className="font-semibold tabular-nums">
              {loading ? "-" : `${collectionSummary.paidCount} Paid · ${collectionSummary.pendingCount} Pending`}
            </span>
          </div>
          <div className="pt-2">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
                style={{ width: loading ? "0%" : `${collectionSummary.expected > 0 ? ((collectionSummary.expected - collectionSummary.remaining) / collectionSummary.expected) * 100 : 0}%` }}
              />
            </div>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1.5 text-right tabular-nums">
              {loading ? "-" : `${collectionSummary.expected > 0 ? Math.round(((collectionSummary.expected - collectionSummary.remaining) / collectionSummary.expected) * 100) : 0}% Achieved`}
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-bold text-slate-900">
              Today&apos;s Collection Tasks
            </h3>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setTaskFilter("all")}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    taskFilter === "all"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All ({todaysTasks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTaskFilter("pending")}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    taskFilter === "pending"
                      ? "bg-white text-amber-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Pending ({todaysTasks.filter((t) => !t.isPaid).length})
                </button>
                <button
                  type="button"
                  onClick={() => setTaskFilter("collected")}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    taskFilter === "collected"
                      ? "bg-white text-emerald-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Collected ({todaysTasks.filter((t) => t.isCollectedToday).length})
                </button>
              </div>
              <ButtonLink
                href="/employee/collections"
                variant="ghost"
                size="xs"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Open Collector
              </ButtonLink>
            </div>
          </div>
          <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto pr-1">
            {loading ? (
              <div className="py-3 text-center text-slate-500">Loading tasks...</div>
            ) : (
              (() => {
                const visibleTasks = todaysTasks.filter((t) => {
                  if (taskFilter === "pending") return !t.isPaid;
                  if (taskFilter === "collected") return t.isCollectedToday;
                  return true;
                });
                if (visibleTasks.length === 0) {
                  return (
                    <div className="py-3 text-center text-slate-500">
                      No tasks found
                    </div>
                  );
                }
                return visibleTasks.map((t) => (
                  <div
                    key={t.loanId}
                    className={`py-3 flex flex-wrap items-center justify-between gap-2 transition-colors ${
                      t.isPaid && t.isCollectedToday
                        ? "bg-emerald-50/70 border-l-4 border-emerald-500 px-3 rounded-xl my-1"
                        : t.isPartialToday
                        ? "bg-sky-50/70 border-l-4 border-sky-500 px-3 rounded-xl my-1"
                        : t.isPaid
                        ? "bg-slate-50/80 border-l-4 border-slate-300 px-3 rounded-xl my-1"
                        : ""
                    }`}
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {t.customer} –{" "}
                        <span className="text-emerald-700 tabular-nums">
                          {t.loanId}
                        </span>
                      </p>
                      <p
                        className={`tabular-nums ${
                          t.isPaid && t.isCollectedToday
                            ? "text-emerald-700 font-semibold"
                            : t.isPartialToday
                            ? "text-sky-700 font-semibold"
                            : "text-slate-500"
                        }`}
                      >
                        {t.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={t.tone}>{t.status}</Badge>
                      <ButtonLink
                        href="/employee/collections"
                        variant={t.isPaid ? "secondary" : "soft"}
                        size="xs"
                      >
                        {t.isPaid ? "Collect More" : "Collect"}
                      </ButtonLink>
                    </div>
                  </div>
                ));
              })()
            )}
          </div>
        </div>
      </section>

      {/* Follow-ups & Recent Activities */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Pending Follow-ups
          </h3>
          {loading ? (
            <p className="text-slate-500">Loading...</p>
          ) : pendingFollowups.length === 0 ? (
            <p className="text-slate-500">No pending follow-ups</p>
          ) : (
            pendingFollowups.map((f, idx) => (
              <p key={idx} className="text-slate-600">
                • {f.type} ({f.customer} · {f.loanId}) - {f.daysOverdue} days overdue
              </p>
            ))
          )}
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Recent Activities
          </h3>
          {loading ? (
            <p className="text-slate-500">Loading...</p>
          ) : recentActivities.length === 0 ? (
            <p className="text-slate-500">No recent activities</p>
          ) : (
            recentActivities.map((a, idx) => (
              <p key={idx} className="text-slate-600">
                • Payment recorded ({a.customer} · {a.loanId} · Rs. {a.amount.toLocaleString()}) - {a.time}
              </p>
            ))
          )}
        </div>
      </section>
    </DashboardShell>
  );
}
