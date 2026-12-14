"use client";

import React, { useState, useEffect } from "react";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import jsPDF from "jspdf";

const salaryBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Salary Hub", href: "/admin/modules/salary-commission", icon: "🏅" },
  { label: "Salaries", href: "/admin/salary", icon: "💰" },
  { label: "Payroll", href: "/admin/salary/payroll", icon: "🧮" },
  { label: "Payslips", href: "/admin/salary/payslips", icon: "📄" },
];

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function PayslipsPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(months[0]);

  useEffect(() => {
    const now = new Date();
    setSelectedYear(now.getFullYear());
    setSelectedMonth(months[now.getMonth()]);
  }, []);
  const [loading, setLoading] = useState(false);
  const [generatedDate, setGeneratedDate] = useState("");
  const [generatedTime, setGeneratedTime] = useState("");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  const gross = (selectedEmployee?.basicSalary || 0) + (selectedEmployee?.commission || 0) + (selectedEmployee?.allowances || 0) + (selectedEmployee?.bonus || 0);
  const net = Math.max(0, gross - (selectedEmployee?.deductions || 0) - (selectedEmployee?.epf || 0) - (selectedEmployee?.etf || 0));

  useEffect(() => {
    const now = new Date();
    setGeneratedDate(now.toLocaleDateString());
    setGeneratedTime(now.toLocaleTimeString());
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/employees`);
      const data = await response.json();
      if (data.employees) {
        setEmployees(data.employees);
        if (data.employees.length > 0) {
          setSelectedEmployee(data.employees[0]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!selectedEmployee) return;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    let y = 15;

    // Header
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('N.E.R.C Investment', 20, y);
    y += 6;
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 116, 139);
    pdf.text('Bandarawela, Sri Lanka', 20, y);
    y += 5;
    pdf.text('Tel: 0719040639 | WhatsApp: 0713031236', 20, y);
    y += 10;

    // Right side header info
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('PAYSLIP', pageWidth - 20, 20, { align: 'right' });
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text(`${selectedMonth} ${selectedYear}`, pageWidth - 20, 26, { align: 'right' });
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - 20, 32, { align: 'right' });

    // Line separator
    y = 42;
    pdf.setDrawColor(30, 41, 59);
    pdf.setLineWidth(0.5);
    pdf.line(20, y, pageWidth - 20, y);
    y += 12;

    // Employee Information Box
    pdf.setFillColor(248, 250, 252);
    pdf.rect(20, y, pageWidth - 40, 25, 'F');
    y += 6;
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Employee Information', 25, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(25, y, pageWidth - 25, y);
    y += 8;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Employee ID', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.employeeId || selectedEmployee?.id || 'N/A', 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Employee Name', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.fullName || selectedEmployee?.name || 'N/A', 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Pay Period', 25, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${selectedMonth} ${selectedYear}`, 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Payment Status', 25, y);
    pdf.setTextColor(16, 185, 129);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Paid', 70, y);
    y += 15;

    // Earnings Section
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Earnings', 20, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Basic Salary', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedEmployee?.basicSalary || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Commission', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedEmployee?.commission || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Allowances (Transport / Fuel / Meal)', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedEmployee?.allowances || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('Performance Bonus', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Rs. ${(selectedEmployee?.bonus || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 6;

    pdf.setFillColor(248, 250, 252);
    pdf.rect(20, y, pageWidth - 40, 8, 'F');
    y += 6;
    pdf.setDrawColor(30, 41, 59);
    pdf.setLineWidth(0.5);
    pdf.line(20, y - 4, pageWidth - 20, y - 4);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Total Earnings', 25, y);
    pdf.text(`Rs. ${gross.toLocaleString()}`, pageWidth - 25, y, { align: 'right' });
    y += 12;

    // Deductions Section
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Deductions', 20, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('No-pay Leave / Advance / Statutory', 20, y);
    pdf.setTextColor(220, 38, 38);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`- Rs. ${(selectedEmployee?.deductions || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('EPF (Employees\' Provident Fund - 8%)', 20, y);
    pdf.setTextColor(220, 38, 38);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`- Rs. ${(selectedEmployee?.epf || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text('ETF (Employees\' Trust Fund - 3%)', 20, y);
    pdf.setTextColor(220, 38, 38);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`- Rs. ${(selectedEmployee?.etf || 0).toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
    y += 15;

    // Net Salary Box
    pdf.setFillColor(236, 253, 245);
    pdf.setDrawColor(167, 243, 208);
    pdf.setLineWidth(1);
    pdf.rect(20, y, pageWidth - 40, 15, 'FD');
    y += 10;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Net Salary Payable', 30, y);
    pdf.setFontSize(16);
    pdf.setTextColor(4, 120, 87);
    pdf.text(`Rs. ${net.toLocaleString()}`, pageWidth - 30, y, { align: 'right' });
    y += 18;

    // Payment Details
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Payment Details', 20, y);
    y += 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Payment Method', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.paymentMethod || 'Bank Transfer', 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Bank Name', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.bankName || 'Commercial Bank', 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Branch', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.branch || 'Bandarawela', 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Account Number', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.accountNumber || '10023456', 70, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Payment Status', 20, y);
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(selectedEmployee?.paymentStatus || 'Paid', 70, y);
    y += 15;

    // Signatures
    pdf.setDrawColor(30, 41, 59);
    pdf.setLineWidth(0.5);
    pdf.line(20, y, 70, y);
    y += 5;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('Employee Signature', 20, y);

    pdf.line(pageWidth - 70, y - 5, pageWidth - 20, y - 5);
    pdf.text('Authorized Signature', pageWidth - 70, y);
    y += 20;

    // Footer
    pdf.setDrawColor(226, 232, 240);
    pdf.line(20, y, pageWidth - 20, y);
    y += 8;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184);
    pdf.text('This is a computer-generated payslip. No signature required.', pageWidth / 2, y, { align: 'center' });
    y += 4;
    pdf.text(`Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, pageWidth / 2, y, { align: 'center' });

    pdf.save(`Payslip_${selectedEmployee?.employeeId || selectedEmployee?.id || 'EMP'}_${selectedMonth}_${selectedYear}.pdf`);
  };
  return (
    <DashboardShell
      title="Payslips"
      subtitle="View, print & download employee salary slips"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={salaryBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Salary & Commission", href: "/admin/modules/salary-commission" },
        { label: "Payslips" },
      ]}
    >
      <div className="max-w-4xl mx-auto">
        {/* Selection Controls */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 shadow-xs">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5 text-sm">Select Employee</label>
              <select
                value={selectedEmployee?._id || ""}
                onChange={(e) => {
                  const emp = employees.find((employee) => employee._id === e.target.value);
                  if (emp) setSelectedEmployee(emp);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold bg-white text-sm"
              >
                {loading ? (
                  <option>Loading...</option>
                ) : employees.length === 0 ? (
                  <option>No employees found</option>
                ) : employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.employeeId || emp.id} · {emp.fullName || emp.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5 text-sm">Year</label>
              <input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value) || 2026)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold text-sm"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5 text-sm">Month</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold bg-white text-sm"
              >
                {months.map((month) => (
                  <option key={month} value={month}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Professional Salary Slip */}
        <div className="bg-white border-2 border-slate-300 rounded-lg shadow-lg p-8 text-sm">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">N.E.R.C Investment</h1>
              <p className="text-slate-600 mt-1">Bandarawela, Sri Lanka</p>
              <p className="text-slate-600">Tel: 0719040639 | Email: </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">PAYSLIP</p>
              <p className="text-lg font-bold text-slate-900">{selectedMonth} {selectedYear}</p>
              <p className="text-xs text-slate-500 mt-1">Generated: {generatedDate}</p>
            </div>
          </div>

          {/* Employee Information */}
          <div className="bg-slate-50 rounded-lg p-4 mb-6">
            <h2 className="text-base font-bold text-slate-900 mb-3 border-b border-slate-200 pb-2">Employee Information</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-500">Employee ID</p>
                <p className="font-semibold text-slate-900">{selectedEmployee?.employeeId || selectedEmployee?.id || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Employee Name</p>
                <p className="font-semibold text-slate-900">{selectedEmployee?.fullName || selectedEmployee?.name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pay Period</p>
                <p className="font-semibold text-slate-900">{selectedMonth} {selectedYear}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Payment Status</p>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">Paid</span>
              </div>
            </div>
          </div>

          {/* Earnings Section */}
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-900 mb-3 border-b border-slate-200 pb-2">Earnings</h2>
            <table className="w-full">
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">Basic Salary</td>
                  <td className="py-2 text-right font-semibold">Rs. {(selectedEmployee?.basicSalary || 0).toLocaleString()}</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">Commission</td>
                  <td className="py-2 text-right font-semibold">Rs. {(selectedEmployee?.commission || 0).toLocaleString()}</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">Allowances (Transport / Fuel / Meal)</td>
                  <td className="py-2 text-right font-semibold">Rs. {(selectedEmployee?.allowances || 0).toLocaleString()}</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">Performance Bonus</td>
                  <td className="py-2 text-right font-semibold">Rs. {(selectedEmployee?.bonus || 0).toLocaleString()}</td>
                </tr>
                <tr className="border-b-2 border-slate-800 bg-slate-50">
                  <td className="py-2 font-bold text-slate-900">Total Earnings</td>
                  <td className="py-2 text-right font-bold text-slate-900">Rs. {gross.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Deductions Section */}
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-900 mb-3 border-b border-slate-200 pb-2">Deductions</h2>
            <table className="w-full">
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">No-pay Leave / Advance / Statutory</td>
                  <td className="py-2 text-right font-semibold text-rose-600">- Rs. {(selectedEmployee?.deductions || 0).toLocaleString()}</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">EPF (Employees' Provident Fund - 8%)</td>
                  <td className="py-2 text-right font-semibold text-rose-600">- Rs. {(selectedEmployee?.epf || 0).toLocaleString()}</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-2 text-slate-600">ETF (Employees' Trust Fund - 3%)</td>
                  <td className="py-2 text-right font-semibold text-rose-600">- Rs. {(selectedEmployee?.etf || 0).toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Net Salary */}
          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-slate-900">Net Salary Payable</span>
              <span className="text-2xl font-extrabold text-emerald-700">Rs. {net.toLocaleString()}</span>
            </div>
          </div>

          {/* Payment Details */}
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-900 mb-3 border-b border-slate-200 pb-2">Payment Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Payment Method</p>
                <p className="font-semibold text-slate-900">{selectedEmployee?.paymentMethod || 'Bank Transfer'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Bank Name</p>
                <p className="font-semibold text-slate-900">{selectedEmployee?.bankName || 'Commercial Bank'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Branch</p>
                <p className="font-semibold text-slate-900">{selectedEmployee?.branch || 'Bandarawela'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Account Number</p>
                <p className="font-semibold text-slate-900">{selectedEmployee?.accountNumber || '10023456'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Payment Status</p>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">{selectedEmployee?.paymentStatus || 'Paid'}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-8 pt-6 border-t-2 border-slate-800">
            <div>
              <p className="text-xs text-slate-500 mb-8">Employee Signature</p>
              <div className="border-b border-slate-400"></div>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-8">Authorized Signature</p>
              <div className="border-b border-slate-400"></div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
            <p>This is a computer-generated payslip. No signature required.</p>
            <p>Generated on {generatedDate} at {generatedTime}</p>
          </div>
        </div>

        {/* Download Button */}
        <div className="flex justify-end mt-6">
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="px-6 py-3 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold flex items-center gap-2"
          >
            <span>📄</span>
            Download PDF
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}
