"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import jsPDF from "jspdf";
import { toSLDate } from "@/lib/dates";
import { round2 } from "@/lib/loanMath";

const salaryBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Salary Hub", href: "/admin/modules/salary-commission", icon: "🏅" },
  { label: "Salaries", href: "/admin/salary", icon: "💰" },
  { label: "Payroll", href: "/admin/salary/payroll", icon: "🧮" },
  { label: "Payslips", href: "/admin/salary/payslips", icon: "📄" },
];

const paymentMethods = [
  { id: "bank-transfer", name: "Bank Transfer" },
  { id: "cash", name: "Cash" },
  { id: "cheque", name: "Cheque" },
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

export default function PayrollProcessingPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(months[0]);
  const [basic, setBasic] = useState(0);
  const [commission, setCommission] = useState(0);
  const [allowances, setAllowances] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [deductions, setDeductions] = useState(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(paymentMethods[0]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedBank, setSelectedBank] = useState<any>(null);
  const [paymentDate, setPaymentDate] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    const today = toSLDate();
    setPaymentDate(today);
    setSelectedYear(Number(today.slice(0, 4)));
    setSelectedMonth(months[Number(today.slice(5, 7)) - 1]);
  }, []);

  const gross = round2(basic + commission + allowances + bonus);
  const net = Math.max(0, round2(gross - deductions));

  useEffect(() => {
    fetchEmployees();
    fetchBankAccounts();
  }, []);

  const fetchBankAccounts = async () => {
    try {
      const res = await fetch(`${apiUrl}/bank-accounts`);
      const data = await res.json();
      const active = (data.bankAccounts || []).filter((b: any) => b.status === "active");
      setBankAccounts(active);
      if (active.length > 0) {
        setSelectedBank(active[0]);
      }
    } catch (error) {
      console.error("Failed to fetch bank accounts:", error);
    }
  };

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/employees`);
      const data = await response.json();
      if (data.employees) {
        setEmployees(data.employees);
        if (data.employees.length > 0) {
          setSelectedEmployee(data.employees[0]);
          setBasic(data.employees[0].basicSalary || 0);
          setCommission(data.employees[0].commission || 0);
          setAllowances(data.employees[0].allowances || 0);
          setBonus(data.employees[0].bonus || 0);
          setDeductions(data.employees[0].deductions || 0);
        }
      }
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedEmployee) {
      setBasic(selectedEmployee.basicSalary || 0);
      setCommission(selectedEmployee.commission || 0);
      setAllowances(selectedEmployee.allowances || 0);
      setBonus(selectedEmployee.bonus || 0);
      setDeductions(selectedEmployee.deductions || 0);
    }
  }, [selectedEmployee]);

  const monthNumber = months.indexOf(selectedMonth) + 1;

  const submitPayroll = async (status: "approved" | "pending") => {
    if (!selectedEmployee) {
      alert("Please select an employee first.");
      return;
    }
    if (selectedPaymentMethod.id === "bank-transfer" && !selectedBank) {
      alert("Please add or select a bank account first.");
      return;
    }
    try {
      const response = await fetch(`${apiUrl}/salary/payroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: selectedEmployee._id,
          amount: net,
          basic,
          commission,
          allowances,
          bonus,
          deductions,
          paymentMethod: selectedPaymentMethod.id,
          bankAccountId:
            selectedPaymentMethod.id === "bank-transfer" ? selectedBank?._id : undefined,
          paymentDate,
          referenceNumber: referenceNumber || undefined,
          notes,
          month: monthNumber,
          year: selectedYear,
          status,
          category: "salary",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        alert(data.error || "Failed to save payroll");
        return;
      }
      if (status === "approved") {
        const empName =
          selectedEmployee?.fullName || selectedEmployee?.name || "Employee";
        setSuccessMessage(
          `Payment Successful! Rs. ${net.toLocaleString()} has been processed for ${empName}.`
        );
        if (selectedPaymentMethod.id === "bank-transfer") {
          fetchBankAccounts();
        }
        setTimeout(() => setSuccessMessage(null), 6000);
      } else {
        setSuccessMessage("Payroll draft saved successfully.");
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch (error) {
      console.error(error);
      alert("Failed to save payroll");
    }
  };

  const handleProcessPayment = () => {
    void submitPayroll("approved");
  };

  const handleSaveDraft = () => {
    void submitPayroll("pending");
  };

  const handleDownloadPDF = () => {
    if (!selectedEmployee) {
      alert("Please select an employee first.");
      return;
    }
    console.log("Downloading PDF for payslip");
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let y = 20;

      // Header
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('LAEL Investment', pageWidth / 2, y, { align: 'center' });
      y += 10;
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Salary Payslip', pageWidth / 2, y, { align: 'center' });
      y += 15;

      // Line separator
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(0.5);
      pdf.line(20, y, pageWidth - 20, y);
      y += 15;

      // Employee & Pay Period Info
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Employee ID', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(selectedEmployee.employeeId || '-', 70, y);
      y += 8;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Employee Name', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(selectedEmployee.fullName || selectedEmployee.name || 'N/A', 70, y);
      y += 8;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Pay Period', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${selectedMonth} ${selectedYear}`, 70, y);
      y += 8;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Payment Date', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(paymentDate, 70, y);
      y += 15;

      // Earnings Section
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text('Earnings', 20, y);
      y += 5;
      pdf.line(20, y, pageWidth - 20, y);
      y += 10;

      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Basic Salary', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Rs. ${basic.toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
      y += 8;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Collection Commission', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Rs. ${commission.toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
      y += 8;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Allowances (Transport / Fuel / Meal)', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Rs. ${allowances.toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
      y += 8;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Performance Bonus', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Rs. ${bonus.toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
      y += 8;

      pdf.setLineWidth(1);
      pdf.line(20, y, pageWidth - 20, y);
      y += 8;

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text('Gross Salary', 20, y);
      pdf.text(`Rs. ${gross.toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
      y += 15;

      // Deductions Section
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text('Deductions', 20, y);
      y += 5;
      pdf.setLineWidth(0.5);
      pdf.line(20, y, pageWidth - 20, y);
      y += 10;

      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text('No-pay Leave / Advance / Statutory', 20, y);
      pdf.setTextColor(220, 38, 38);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Rs. ${deductions.toLocaleString()}`, pageWidth - 20, y, { align: 'right' });
      y += 15;

      // Net Salary Box
      pdf.setFillColor(236, 253, 245);
      pdf.setDrawColor(167, 243, 208);
      pdf.setLineWidth(1);
      pdf.rect(20, y, pageWidth - 40, 15, 'FD');
      y += 10;
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Net Salary', 30, y);
      pdf.setTextColor(4, 120, 87);
      pdf.setFontSize(18);
      pdf.text(`Rs. ${net.toLocaleString()}`, pageWidth - 30, y, { align: 'right' });
      y += 20;

      // Payment Details
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text('Payment Details', 20, y);
      y += 5;
      pdf.setLineWidth(0.5);
      pdf.line(20, y, pageWidth - 20, y);
      y += 10;

      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Payment Method', 20, y);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont('helvetica', 'bold');
      pdf.text(selectedPaymentMethod.name, 70, y);
      y += 8;

      if (selectedPaymentMethod.id === "bank-transfer" && selectedBank) {
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 100, 100);
        pdf.text('Bank Name', 20, y);
        pdf.setTextColor(0, 0, 0);
        pdf.setFont('helvetica', 'bold');
        pdf.text(selectedBank.bankName || "-", 70, y);
        y += 8;

        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 100, 100);
        pdf.text('Branch', 20, y);
        pdf.setTextColor(0, 0, 0);
        pdf.setFont('helvetica', 'bold');
        pdf.text(selectedBank.branch || "-", 70, y);
        y += 8;

        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 100, 100);
        pdf.text('Account Number', 20, y);
        pdf.setTextColor(0, 0, 0);
        pdf.setFont('helvetica', 'bold');
        pdf.text(selectedBank.accountNumber || "-", 70, y);
        y += 8;
      }

      if (referenceNumber) {
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 100, 100);
        pdf.text('Reference Number', 20, y);
        pdf.setTextColor(0, 0, 0);
        pdf.setFont('helvetica', 'bold');
        pdf.text(referenceNumber, 70, y);
        y += 15;
      } else {
        y += 15;
      }

      // Notes
      if (notes) {
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(0, 0, 0);
        pdf.text('Notes', 20, y);
        y += 5;
        pdf.setLineWidth(0.5);
        pdf.line(20, y, pageWidth - 20, y);
        y += 10;

        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(71, 85, 105);
        const splitNotes = pdf.splitTextToSize(notes, pageWidth - 40);
        pdf.text(splitNotes, 20, y);
        y += splitNotes.length * 6 + 15;
      }

      // Signatures
      pdf.setLineWidth(1);
      pdf.line(20, y, 70, y);
      y += 5;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Employee Signature', 20, y);

      pdf.line(pageWidth - 70, y - 5, pageWidth - 20, y - 5);
      pdf.text('Authorized Signature', pageWidth - 70, y);
      y += 20;

      // Footer
      pdf.setLineWidth(0.5);
      pdf.line(20, y, pageWidth - 20, y);
      y += 10;
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('This is a computer-generated payslip. No signature required.', pageWidth / 2, y, { align: 'center' });
      y += 5;
      pdf.text(`Generated on ${paymentDate}`, pageWidth / 2, y, { align: 'center' });

      pdf.save(`Payslip_${selectedEmployee.employeeId || selectedEmployee.name || 'employee'}_${selectedMonth}_${selectedYear}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Error generating PDF. Please try again.");
    }
  };

  const handlePrint = () => {
    console.log("Printing payslip");
    handleDownloadPDF();
  };

  return (
    <DashboardShell
      title="Payroll Processing"
      subtitle="Calculate monthly salary, allowances, bonuses & deductions"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={salaryBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Salary & Commission", href: "/admin/modules/salary-commission" },
        { label: "Payroll Processing" },
      ]}
    >
      {successMessage && (
        <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-between gap-3">
          <span>✅ {successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-xs space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5">Select Employee</label>
              <select
                value={selectedEmployee?._id || ""}
                onChange={(e) => {
                  const emp = employees.find((employee) => employee._id === e.target.value);
                  if (emp) setSelectedEmployee(emp);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold bg-white"
              >
                {loading ? (
                  <option>Loading...</option>
                ) : employees.length === 0 ? (
                  <option>No employees found</option>
                ) : employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.fullName || emp.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5">Year</label>
              <input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value) || 2026)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1.5">Month</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold bg-white"
              >
                {months.map((month) => (
                  <option key={month} value={month}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-deep-green">Monthly Payroll</h2>
              <p className="text-slate-500">{selectedEmployee?.fullName || selectedEmployee?.name} · {selectedMonth} {selectedYear}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-deep-green font-bold">
              Net Payable: Rs. {net.toLocaleString()}
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Basic Salary</span>
              <input type="number" value={basic} onChange={(e) => setBasic(Number(e.target.value) || 0)} className="w-32 px-2.5 py-1 rounded-lg border border-slate-200 text-right font-semibold" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Collection Commission</span>
              <input type="number" value={commission} onChange={(e) => setCommission(Number(e.target.value) || 0)} className="w-32 px-2.5 py-1 rounded-lg border border-slate-200 text-right font-semibold" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Allowances (Transport / Fuel / Meal)</span>
              <input type="number" value={allowances} onChange={(e) => setAllowances(Number(e.target.value) || 0)} className="w-32 px-2.5 py-1 rounded-lg border border-slate-200 text-right font-semibold" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Performance Bonus</span>
              <input type="number" value={bonus} onChange={(e) => setBonus(Number(e.target.value) || 0)} className="w-32 px-2.5 py-1 rounded-lg border border-slate-200 text-right font-semibold" />
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-800">
              <span>Gross Salary</span>
              <span>Rs. {gross.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-rose-600">Deductions (No-pay / Advance / Statutory)</span>
              <input type="number" value={deductions} onChange={(e) => setDeductions(Number(e.target.value) || 0)} className="w-32 px-2.5 py-1 rounded-lg border border-rose-200 text-right font-semibold text-rose-600" />
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-sm font-extrabold text-deep-green">
              <span>Net Salary</span>
              <span>Rs. {net.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs text-xs space-y-4">
          <h3 className="text-base font-bold text-deep-green">Salary Payment</h3>

          <div className="space-y-2.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Employee</span>
              <span className="font-semibold">{selectedEmployee?.employeeId || selectedEmployee?.id} · {selectedEmployee?.fullName || selectedEmployee?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pay Period</span>
              <span className="font-semibold">{selectedMonth} {selectedYear}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-slate-600 font-semibold">Payment Method</label>
            <select
              value={selectedPaymentMethod.id}
              onChange={(e) => {
                const method = paymentMethods.find((m) => m.id === e.target.value);
                if (method) setSelectedPaymentMethod(method);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold bg-white"
            >
              {paymentMethods.map((method) => (
                <option key={method.id} value={method.id}>
                  {method.name}
                </option>
              ))}
            </select>
          </div>

          {selectedPaymentMethod.id === "bank-transfer" && (
            <>
              <div className="space-y-2">
                <label className="block text-slate-600 font-semibold">Select Bank</label>
                <select
                  value={selectedBank?._id || ""}
                  onChange={(e) => {
                    const bank = bankAccounts.find((b: any) => b._id === e.target.value);
                    if (bank) setSelectedBank(bank);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold bg-white"
                >
                  {bankAccounts.length === 0 ? (
                    <option value="">No active bank accounts</option>
                  ) : (
                    bankAccounts.map((bank: any) => (
                      <option key={bank._id} value={bank._id}>
                        {bank.accountName} ({bank.bankName}) · Rs.{" "}
                        {Number(bank.currentBalance || 0).toLocaleString()}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Bank Name</span>
                  <span className="font-semibold">{selectedBank?.bankName || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Branch</span>
                  <span className="font-semibold">{selectedBank?.branch || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Account Number</span>
                  <span className="font-semibold">{selectedBank?.accountNumber || "-"}</span>
                </div>
              </div>
            </>
          )}

          <div className="border-t border-slate-100 pt-3">
            <div className="flex justify-between mb-2">
              <span className="text-slate-600">Amount to Pay</span>
              <span className="font-bold text-deep-green">Rs. {net.toLocaleString()}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-slate-600">Payment Status</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">Pending</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-slate-600 font-semibold">Payment Date</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-slate-600 font-semibold">Reference Number</label>
            <input
              type="text"
              placeholder="Enter reference number"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-slate-600 font-semibold">Notes</label>
            <textarea
              placeholder="Add payment notes..."
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 font-semibold resize-none"
            />
          </div>

          <div className="pt-2 space-y-2">
            <button
              onClick={handleProcessPayment}
              className="w-full px-5 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold"
            >
              Process Payment
            </button>
            <button
              onClick={handleSaveDraft}
              className="w-full px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold"
            >
              Save as Draft
            </button>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
