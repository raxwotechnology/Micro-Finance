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
import { getAuthHeaders } from "@/lib/api";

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
  const [loading, setLoading] = useState(true);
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
  const [todaysTasks, setTodaysTasks] = useState<{
    customer: string;
    loanId: string;
    amount: string;
    status: string;
    tone: BadgeTone;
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
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

      // Get employee ID from current user
      const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const employeeId = user?.id || user?._id;

      if (!employeeId) {
        console.error("No employee ID found");
        toast.error("User not authenticated");
        setLoading(false);
        return;
      }

      // Fetch customers assigned to employee
      const customersRes = await fetch(`${apiUrl}/customers?assignedEmployeeId=${employeeId}`, {
        headers: getAuthHeaders(),
      });
      const customersData = await customersRes.json();
      const customers = customersRes.ok ? (customersData.customers || []) : [];

      // Fetch loans assigned to employee (all statuses to get overdue)
      const loansRes = await fetch(`${apiUrl}/loans?assignedEmployeeId=${employeeId}`, {
        headers: getAuthHeaders(),
      });
      const loansData = await loansRes.json();
      const loans = loansRes.ok ? (loansData.loans || []) : [];

      // Fetch schedules for all active loans to calculate overdue
      const loansWithSchedule = await Promise.all(
        loans.map(async (l: any) => {
          try {
            const scheduleRes = await fetch(`${apiUrl}/loans/${l._id}/schedule`, {
              headers: getAuthHeaders(),
            });
            if (scheduleRes.ok) {
              const scheduleData = await scheduleRes.json();
              return { ...l, schedule: scheduleData.schedule || [] };
            }
            return { ...l, schedule: [] };
          } catch {
            return { ...l, schedule: [] };
          }
        })
      );

      // Fetch all collections for employee
      const collectionsRes = await fetch(`${apiUrl}/collections?employeeId=${employeeId}`, {
        headers: getAuthHeaders(),
      });
      const collectionsData = await collectionsRes.json();
      const collections = collectionsRes.ok ? (collectionsData.collections || []) : [];

      const today = new Date().toISOString().split('T')[0];
      const todaysCollections = collections.filter((c: any) =>
        c.collectedAt && new Date(c.collectedAt).toISOString().split('T')[0] === today
      );

      // Calculate overview data
      const activeLoans = loans.filter((l: any) => l.status === "active").length;
      
      // Count overdue loans based on schedule (loans with missed/overdue schedule items)
      const overdueCustomers = loansWithSchedule.filter((l: any) => {
        if (l.status !== "active") return false;
        const todayDate = new Date();
        const hasOverdueSchedule = (l.schedule || []).some((s: any) => {
          const dueDate = new Date(s.dueDate);
          const isOverdue = dueDate < todayDate && s.status !== "paid" && s.status !== "partial";
          return isOverdue;
        });
        return hasOverdueSchedule;
      }).length;

      // Count today's visits based on scheduled payments for today
      const todaysVisits = loansWithSchedule.filter((l: any) => {
        if (l.status !== "active") return false;
        const hasTodaySchedule = (l.schedule || []).some((s: any) => {
          const dueDate = new Date(s.dueDate).toISOString().split('T')[0];
          return dueDate === today && s.status !== "paid" && s.status !== "partial";
        });
        return hasTodaySchedule;
      }).length;

      // Calculate collection summary based on active loans
      const activeLoansList = loans.filter((l: any) => l.status === "active" || l.status === "overdue");
      const expected = activeLoansList.reduce((sum: number, l: any) => sum + (l.dailyInstallment || 0), 0);
      const collected = todaysCollections.reduce((sum: number, c: any) => sum + (c.amountPaid || 0), 0);
      const remaining = Math.max(0, expected - collected);
      const paidCount = todaysCollections.length;
      const pendingCount = Math.max(0, todaysVisits - paidCount);

      // Create today's tasks from loans with today's schedule
      const tasks = loansWithSchedule
        .filter((l: any) => l.status === "active" || l.status === "overdue")
        .filter((l: any) => (l.schedule || []).some((s: any) => {
          const dueDate = new Date(s.dueDate).toISOString().split('T')[0];
          return dueDate === today;
        }))
        .slice(0, 5)
        .map((l: any) => {
          const paidToday = todaysCollections.find((c: any) => c.loanId?._id === l._id);
          return {
            customer: l.customerId?.fullName || "Unknown",
            loanId: l.loanId || "Unknown",
            amount: `Rs. ${l.dailyInstallment?.toFixed(2) || "0.00"}`,
            status: paidToday ? "Paid" : "Pending",
            tone: (paidToday ? "emerald" : "amber") as BadgeTone,
          };
        });

      // Fetch pending follow-ups based on overdue schedules
      const overdueLoans = loansWithSchedule.filter((l: any) => {
        if (l.status !== "active") return false;
        const todayDate = new Date();
        return (l.schedule || []).some((s: any) => {
          const dueDate = new Date(s.dueDate);
          const isOverdue = dueDate < todayDate && s.status !== "paid" && s.status !== "partial";
          return isOverdue;
        });
      });

      const followups = overdueLoans.slice(0, 5).map((l: any) => {
        const overdueSchedule = (l.schedule || []).find((s: any) => {
          const dueDate = new Date(s.dueDate);
          const todayDate = new Date();
          return dueDate < todayDate && s.status !== "paid" && s.status !== "partial";
        });
        const daysOverdue = overdueSchedule
          ? Math.floor((new Date().getTime() - new Date(overdueSchedule.dueDate).getTime()) / (1000 * 60 * 60 * 24))
          : 0;
        return {
          customer: l.customerId?.fullName || "Unknown",
          loanId: l.loanId || "Unknown",
          type: "Overdue Payment",
          daysOverdue: Math.max(0, daysOverdue),
        };
      });

      // Fetch recent activities (recent collections)
      const recent = collections.slice(0, 5).map((c: any) => {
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
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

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
          <strong>7:00 AM – 7:00 PM (Sri Lanka Time)</strong>. History & reports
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
            <span className="text-slate-500">Expected Collection</span>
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
            <span className="text-slate-500">Remaining</span>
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
                style={{ width: loading ? "0%" : `${collectionSummary.expected > 0 ? (collectionSummary.collected / collectionSummary.expected) * 100 : 0}%` }}
              />
            </div>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1.5 text-right tabular-nums">
              {loading ? "-" : `${collectionSummary.expected > 0 ? Math.round((collectionSummary.collected / collectionSummary.expected) * 100) : 0}% Achieved`}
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
            {loading ? (
              <div className="py-3 text-center text-slate-500">Loading tasks...</div>
            ) : todaysTasks.length === 0 ? (
              <div className="py-3 text-center text-slate-500">No tasks for today</div>
            ) : (
              todaysTasks.map((t) => (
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
              ))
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
