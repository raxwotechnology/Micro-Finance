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

type PerformanceRow = {
  name: string;
  efficiency: string;
  totalCollection: string;
  missed: number;
  visits: number;
  attendance: string;
  handovers: string;
};

export default function EmployeePerformancePage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const [rows, setRows] = useState<PerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [empRes, colRes, handRes] = await Promise.all([
          fetch(`${apiUrl}/employees`),
          fetch(`${apiUrl}/collections`),
          fetch(`${apiUrl}/cash-handovers`),
        ]);
        const empData = await empRes.json();
        const colData = await colRes.json();
        const handData = await handRes.json();

        const employees = empData.employees || [];
        const collections = colData.collections || [];
        const handovers = handData.handovers || [];

        const mapped: PerformanceRow[] = employees.map((emp: any) => {
          const empCollections = collections.filter(
            (c: any) =>
              c.employeeId?._id === emp._id ||
              c.employeeId === emp._id ||
              c.employeeId?.toString?.() === emp._id
          );
          const paid = empCollections.filter((c: any) =>
            ["paid", "partial"].includes(String(c.status || "").toLowerCase())
          );
          const missed = empCollections.filter((c: any) =>
            ["missed", "overdue"].includes(String(c.status || "").toLowerCase())
          ).length;
          const total = empCollections.reduce(
            (sum: number, c: any) => sum + Number(c.totalReceived ?? c.amountPaid ?? 0),
            0
          );
          const efficiency =
            empCollections.length === 0
              ? "0%"
              : `${Math.round((paid.length / empCollections.length) * 100)}%`;

          const empHandovers = handovers.filter(
            (h: any) =>
              h.employeeId?._id === emp._id ||
              h.employeeId === emp._id ||
              h.employeeId?.toString?.() === emp._id
          );
          const verified = empHandovers.filter(
            (h: any) => String(h.status || "").toLowerCase() === "verified"
          ).length;

          return {
            name: emp.name,
            efficiency,
            totalCollection: `Rs. ${total.toLocaleString()}`,
            missed,
            visits: empCollections.length,
            attendance: "N/A",
            handovers: `${verified}/${empHandovers.length || 0} Verified`,
          };
        });

        setRows(mapped);
      } catch (error) {
        console.error(error);
        setRows([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [apiUrl]);

  return (
    <DashboardShell
      title="Employee Performance"
      subtitle="Collection efficiency, visits, attendance & verified handovers"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "Employee Performance" },
      ]}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Collection Efficiency</th>
                <th className="py-3 px-4">Total Collection</th>
                <th className="py-3 px-4">Missed Payments</th>
                <th className="py-3 px-4">Customer Visits</th>
                <th className="py-3 px-4">Attendance</th>
                <th className="py-3 px-4">Cash Handovers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading performance...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No employee performance data available.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.name}>
                    <td className="py-3 px-4 font-bold text-deep-green">{row.name}</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{row.efficiency}</td>
                    <td className="py-3 px-4 font-semibold">{row.totalCollection}</td>
                    <td className="py-3 px-4 text-rose-600">{row.missed}</td>
                    <td className="py-3 px-4">{row.visits}</td>
                    <td className="py-3 px-4">{row.attendance}</td>
                    <td className="py-3 px-4">{row.handovers}</td>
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
