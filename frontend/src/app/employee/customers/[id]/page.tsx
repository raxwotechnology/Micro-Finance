"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Collect", href: "/employee/collections", icon: "💵" },
  { label: "Cash", href: "/employee/cash", icon: "🤝" },
];

export default function EmployeeCustomerProfilePage() {
  const params = useParams<{ id: string }>();
  const customerId = params.id || "CUS-00045";

  return (
    <DashboardShell
      title={`Kamal Perera · ${customerId}`}
      subtitle="07X XXX XXXX · Active Customer"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "My Customers", href: "/employee/customers" },
        { label: customerId },
      ]}
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Active Loans</p>
          <p className="text-xl font-extrabold text-deep-green mt-1">2</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Outstanding Balance</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">Rs. 45,000</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Repaid</p>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">Rs. 30,000</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-slate-500">Next Payment</p>
          <p className="text-xl font-extrabold text-primary-green mt-1">Rs. 2,500</p>
        </div>
      </div>

      {/* Grid Layout - All Sections Visible */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {/* Personal Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            👤 Personal Details
          </h3>
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-slate-500">Customer ID</dt><dd className="font-semibold">{customerId}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Full Name</dt><dd className="font-semibold">Kamal Perera</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">NIC Number</dt><dd className="font-semibold">199012345678V</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Date of Birth</dt><dd className="font-semibold">1990-05-15</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Gender</dt><dd className="font-semibold">Male</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Marital Status</dt><dd className="font-semibold">Married</dd></div>
          </dl>
        </section>

        {/* Contact & Address */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            📍 Contact & Address
          </h3>
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-slate-500">Mobile</dt><dd className="font-semibold">077 123 4567</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">WhatsApp</dt><dd className="font-semibold">077 123 4567</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd className="font-semibold">kamal@email.com</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Address</dt><dd className="font-semibold text-right">No. 12, Galle Road, Dehiwala</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">City</dt><dd className="font-semibold">Dehiwala</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">District</dt><dd className="font-semibold">Colombo</dd></div>
          </dl>
        </section>

        {/* Employment / Business Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            💼 Employment / Business
          </h3>
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-slate-500">Employment Type</dt><dd className="font-semibold">Self-Employed</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Business Name</dt><dd className="font-semibold">Perera Stores</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Business Type</dt><dd className="font-semibold">Retail Shop</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Monthly Income</dt><dd className="font-semibold">Rs. 75,000</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Years in Business</dt><dd className="font-semibold">5 years</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Business Address</dt><dd className="font-semibold text-right">No. 12, Galle Road, Dehiwala</dd></div>
          </dl>
        </section>

        {/* Customer Documents */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            📄 Customer Documents
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">🆔</p>
              <p className="font-semibold text-slate-700">NIC Front</p>
              <p className="text-[10px] text-emerald-600">✓ Uploaded</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">🆔</p>
              <p className="font-semibold text-slate-700">NIC Back</p>
              <p className="text-[10px] text-emerald-600">✓ Uploaded</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">✍️</p>
              <p className="font-semibold text-slate-700">Signature</p>
              <p className="text-[10px] text-emerald-600">✓ Uploaded</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-lg mb-1">📷</p>
              <p className="font-semibold text-slate-700">Photo</p>
              <p className="text-[10px] text-emerald-600">✓ Uploaded</p>
            </div>
          </div>
        </section>

        {/* Active Loans */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            💰 Active Loans
          </h3>
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-slate-900">LN-00045</p>
                  <p className="text-slate-600">Business Loan</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">Active</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div><span className="text-slate-500">Principal:</span> <span className="font-semibold">Rs. 50,000</span></div>
                <div><span className="text-slate-500">Balance:</span> <span className="font-semibold">Rs. 25,000</span></div>
                <div><span className="text-slate-500">Repaid:</span> <span className="font-semibold">Rs. 25,000</span></div>
                <div><span className="text-slate-500">EMI:</span> <span className="font-semibold">Rs. 2,500</span></div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-slate-900">LN-00046</p>
                  <p className="text-slate-600">Personal Loan</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">Active</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div><span className="text-slate-500">Principal:</span> <span className="font-semibold">Rs. 20,000</span></div>
                <div><span className="text-slate-500">Balance:</span> <span className="font-semibold">Rs. 20,000</span></div>
                <div><span className="text-slate-500">Repaid:</span> <span className="font-semibold">Rs. 0</span></div>
                <div><span className="text-slate-500">EMI:</span> <span className="font-semibold">Rs. 1,500</span></div>
              </div>
            </div>
          </div>
        </section>

        {/* Loan History */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            📜 Loan History
          </h3>
          <div className="space-y-2">
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-900">LN-00030</p>
                  <p className="text-[10px] text-slate-500">Business Loan</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">Completed</span>
              </div>
              <p className="text-[10px] text-slate-600 mt-1">Rs. 30,000 · Fully repaid on 2025-08-15</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-900">LN-00015</p>
                  <p className="text-[10px] text-slate-500">Personal Loan</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">Completed</span>
              </div>
              <p className="text-[10px] text-slate-600 mt-1">Rs. 15,000 · Fully repaid on 2024-12-20</p>
            </div>
          </div>
        </section>

        {/* Payment History */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs md:col-span-2 lg:col-span-1">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            💳 Payment History
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">PAY-001234</p>
                <p className="text-[10px] text-slate-500">2026-12-01</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-emerald-700">Rs. 2,500</p>
                <p className="text-[10px] text-slate-500">LN-00045</p>
              </div>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">PAY-001233</p>
                <p className="text-[10px] text-slate-500">2026-11-01</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-emerald-700">Rs. 2,500</p>
                <p className="text-[10px] text-slate-500">LN-00045</p>
              </div>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">PAY-001232</p>
                <p className="text-[10px] text-slate-500">2026-10-01</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-emerald-700">Rs. 2,500</p>
                <p className="text-[10px] text-slate-500">LN-00045</p>
              </div>
            </div>
          </div>
        </section>

        {/* Guarantor Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            🤝 Guarantor Details
          </h3>
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
              <p className="font-bold text-slate-900">Saman Kumara</p>
              <dl className="mt-2 space-y-1 text-[10px]">
                <div className="flex justify-between"><dt className="text-slate-500">NIC</dt><dd className="font-semibold">198745612300V</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Phone</dt><dd className="font-semibold">071 445 6677</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Relation</dt><dd className="font-semibold">Brother</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Address</dt><dd className="font-semibold text-right">No. 45, Temple Road, Mount Lavinia</dd></div>
              </dl>
            </div>
          </div>
        </section>

        {/* Field Visit History */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs md:col-span-2 lg:col-span-2">
          <h3 className="text-sm font-bold text-deep-green mb-3 flex items-center gap-2">
            🛵 Field Visit History
          </h3>
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <p className="font-bold text-slate-900">Visit #001</p>
              <p className="text-[10px] text-slate-500">2026-12-05 · 10:30 AM</p>
              <p className="text-[10px] text-slate-600 mt-1">Payment collection visit - Customer paid Rs. 2,500</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <p className="font-bold text-slate-900">Visit #002</p>
              <p className="text-[10px] text-slate-500">2026-11-20 · 2:15 PM</p>
              <p className="text-[10px] text-slate-600 mt-1">Follow-up visit for upcoming payment reminder</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <p className="font-bold text-slate-900">Visit #003</p>
              <p className="text-[10px] text-slate-500">2026-11-10 · 9:00 AM</p>
              <p className="text-[10px] text-slate-600 mt-1">Initial loan disbursement verification</p>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
