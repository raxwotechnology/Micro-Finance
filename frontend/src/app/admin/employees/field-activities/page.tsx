"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const empBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Employee Hub", href: "/admin/modules/employee-management", icon: "🧑‍💼" },
  { label: "All Staff", href: "/admin/employees", icon: "📋" },
  { label: "Assignments", href: "/admin/employees/assignments", icon: "🔗" },
  { label: "Performance", href: "/admin/employees/performance", icon: "📈" },
];

type VisitRow = {
  customer: string;
  loanId: string;
  date: string;
  status: string;
  amount: string;
  notes: string;
};

export default function FieldActivitiesPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const today = new Date().toISOString().split("T")[0];
        const [dueRes, colRes] = await Promise.all([
          fetch(`${apiUrl}/repayment-schedule/due?scope=today`),
          fetch(`${apiUrl}/collections`),
        ]);
        const dueData = await dueRes.json();
        const colData = await colRes.json();

        const todayCollections = (colData.collections || []).filter((c: any) => {
          const d = c.collectedAt
            ? new Date(c.collectedAt).toISOString().split("T")[0]
            : "";
          return d === today;
        });

        const collectedLoanIds = new Set(
          todayCollections.map((c: any) => c.loanId?.loanId || c.loanId?.toString?.())
        );

        const dueRows: VisitRow[] = (dueData.payments || []).map((p: any) => {
          const collected = collectedLoanIds.has(p.loanId);
          return {
            customer: p.customer || "Unknown",
            loanId: p.loanId || "-",
            date: "Today",
            status: collected ? "Completed" : p.status === "Overdue" ? "Failed" : "Pending",
            amount: `Rs. ${Number(p.amount || 0).toLocaleString()}`,
            notes: collected
              ? "Collected today"
              : `${p.employee || "Unassigned"} · due installment`,
          };
        });

        // Include today's collections that may not appear in due list
        const extraCollections: VisitRow[] = todayCollections
          .filter((c: any) => !dueRows.some((d) => d.loanId === (c.loanId?.loanId || "")))
          .map((c: any) => ({
            customer: c.customerId?.fullName || "Unknown",
            loanId: c.loanId?.loanId || "-",
            date: "Today",
            status: "Completed",
            amount: `Rs. ${Number(c.totalReceived ?? c.amountPaid ?? 0).toLocaleString()}`,
            notes: `Receipt ${c.receiptNumber || "-"}`,
          }));

        setVisits([...dueRows, ...extraCollections]);
      } catch (error) {
        console.error(error);
        setVisits([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [apiUrl]);

  return (
    <DashboardShell
      title="Field Activities"
      subtitle="Today's field schedule, customer visits & follow-ups"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "Field Activities" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Loan ID</th>
                <th className="py-3 px-4">Scheduled Date</th>
                <th className="py-3 px-4">Visit Status</th>
                <th className="py-3 px-4">Collection Amount</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading field activities...
                  </td>
                </tr>
              ) : visits.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No field activities scheduled for today.
                  </td>
                </tr>
              ) : (
                visits.map((v, idx) => (
                  <tr key={`${v.loanId}-${idx}`}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{v.customer}</td>
                    <td className="py-3 px-4">{v.loanId}</td>
                    <td className="py-3 px-4">{v.date}</td>
                    <td className="py-3 px-4 font-bold text-deep-green">{v.status}</td>
                    <td className="py-3 px-4 font-semibold">{v.amount}</td>
                    <td className="py-3 px-4 text-slate-500">{v.notes}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
