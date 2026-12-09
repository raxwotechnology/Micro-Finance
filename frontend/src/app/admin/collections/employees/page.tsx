"use client";

import React, { useState } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const collectionBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Collections Hub", href: "/admin/modules/daily-collections", icon: "💵" },
  { label: "Today", href: "/admin/collections", icon: "📋" },
  { label: "Schedule", href: "/admin/collections/schedule", icon: "📅" },
  { label: "Handovers", href: "/admin/cash", icon: "🤝" },
];

const employees = [
  { 
    name: "Employee A", 
    expected: 45000, 
    collected: 40000, 
    customers: 32, 
    loans: 28, 
    handover: "Submitted (Rs. 40,000)",
    overdue: 3,
    partial: 2,
    visits: 25,
    region: "Colombo North",
    lastCollection: "2:30 PM",
    avgPerCustomer: 1250
  },
  { 
    name: "Employee B", 
    expected: 35000, 
    collected: 35000, 
    customers: 25, 
    loans: 22, 
    handover: "Verified (Rs. 35,000)",
    overdue: 0,
    partial: 1,
    visits: 22,
    region: "Colombo South",
    lastCollection: "1:45 PM",
    avgPerCustomer: 1400
  },
  { 
    name: "Employee C", 
    expected: 45000, 
    collected: 23500, 
    customers: 30, 
    loans: 26, 
    handover: "Pending",
    overdue: 8,
    partial: 4,
    visits: 18,
    region: "Colombo Central",
    lastCollection: "12:15 PM",
    avgPerCustomer: 783
  },
];

export default function EmployeeCollectionsPage() {
  const [selected, setSelected] = useState(employees[0]);

  return (
    <DashboardShell
      title="Employee Collections"
      subtitle="Expected vs collected breakdown per field officer"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={collectionBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Daily Collections", href: "/admin/modules/daily-collections" },
        { label: "Employee Collections" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Expected</th>
                <th className="py-3 px-4">Collected</th>
                <th className="py-3 px-4">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr
                  key={emp.name}
                  onClick={() => setSelected(emp)}
                  className={`cursor-pointer ${
                    selected.name === emp.name ? "bg-emerald-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <td className="py-3 px-4 font-bold text-deep-green">{emp.name}</td>
                  <td className="py-3 px-4">Rs. {emp.expected.toLocaleString()}</td>
                  <td className="py-3 px-4 font-bold text-emerald-700">Rs. {emp.collected.toLocaleString()}</td>
                  <td className="py-3 px-4 text-rose-600">Rs. {(emp.expected - emp.collected).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs space-y-2.5">
          <h3 className="text-base font-bold text-deep-green">{selected.name} · Summary</h3>
          
          <div className="flex justify-between"><span className="text-slate-500">Assigned Customers</span><span className="font-bold">{selected.customers}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Today&apos;s Assigned Loans</span><span className="font-bold">{selected.loans}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Total Expected</span><span className="font-bold">Rs. {selected.expected.toLocaleString()}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Total Collected</span><span className="font-bold text-emerald-700">Rs. {selected.collected.toLocaleString()}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Pending Amount</span><span className="font-bold text-rose-600">Rs. {(selected.expected - selected.collected).toLocaleString()}</span></div>
          
          <div className="border-t border-slate-100 pt-2.5 mt-2.5">
            <div className="flex justify-between"><span className="text-slate-500">Collection Rate</span><span className={`font-bold ${((selected.collected / selected.expected) * 100) >= 90 ? 'text-emerald-700' : ((selected.collected / selected.expected) * 100) >= 70 ? 'text-amber-600' : 'text-rose-600'}`}>{((selected.collected / selected.expected) * 100).toFixed(1)}%</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Overdue Payments</span><span className={`font-bold ${(selected.overdue || 0) === 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{selected.overdue || 0}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Partial Payments</span><span className="font-bold text-amber-600">{selected.partial || 0}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Visits Made Today</span><span className="font-bold">{selected.visits || 0}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Region</span><span className="font-bold">{selected.region || 'N/A'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Last Collection</span><span className="font-bold">{selected.lastCollection || 'N/A'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Avg per Customer</span><span className="font-bold">Rs. {(selected.avgPerCustomer || 0).toLocaleString()}</span></div>
          </div>
          
          <div className="flex justify-between border-t border-slate-100 pt-2"><span className="text-slate-500">Cash Handover Status</span><span className={`font-bold ${selected.handover.includes('Submitted') || selected.handover.includes('Verified') ? 'text-deep-green' : 'text-amber-600'}`}>{selected.handover}</span></div>
        </div>
      </div>
    </DashboardShell>
  );
}
