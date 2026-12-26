"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { toSLDate, toSLMonth } from "@/lib/dates";

const salaryBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Salary Hub", href: "/admin/modules/salary-commission", icon: "🏅" },
  { label: "Salaries", href: "/admin/salary", icon: "💰" },
  { label: "Payroll", href: "/admin/salary/payroll", icon: "🧮" },
  { label: "Payslips", href: "/admin/salary/payslips", icon: "📄" },
];

export default function SalaryPaymentsPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [bankAccountId, setBankAccountId] = useState("");
  const [payrollMonth, setPayrollMonth] = useState("");
  const [reference, setReference] = useState("");
  const [paid, setPaid] = useState(false);
  const [lastPayment, setLastPayment] = useState<any>(null);
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  useEffect(() => {
    setPaymentDate(toSLDate());
    setPayrollMonth(toSLMonth());
    async function load() {
      try {
        const [empRes, payRes, bankRes] = await Promise.all([
          fetch(`${apiUrl}/employees`),
          fetch(`${apiUrl}/salary/payroll`),
          fetch(`${apiUrl}/bank-accounts?status=active`),
        ]);
        const empData = await empRes.json();
        const payData = await payRes.json();
        if (empData.employees?.length) {
          setEmployees(empData.employees);
          setEmployeeId(empData.employees[0]._id);
          setAmount(Number(empData.employees[0].basicSalary) || 0);
        }
        setRecent(payData.payrolls || []);
        const bankData = await bankRes.json();
        setBankAccounts(bankData.bankAccounts || []);
        setBankAccountId(bankData.bankAccounts?.[0]?._id || "");
      } catch (error) {
        console.error(error);
      }
    }
    load();
  }, [apiUrl]);

  useEffect(() => {
    const emp = employees.find((e) => e._id === employeeId);
    if (emp) setAmount(Number(emp.basicSalary) || 0);
  }, [employeeId, employees]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) {
      toast.error("Select an employee");
      return;
    }
    if (Number(amount) <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }
    const isBank = paymentMethod === "Bank Transfer";
    if (isBank && !bankAccountId) {
      toast.error("Select the bank account this salary is paid from");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/salary/payroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          amount,
          basic: amount,
          paymentMethod: isBank ? "bank" : "cash",
          bankAccountId: isBank ? bankAccountId : undefined,
          year: Number(payrollMonth.slice(0, 4)),
          month: Number(payrollMonth.slice(5, 7)),
          paymentDate,
          referenceNumber: reference || undefined,
          status: "approved",
          category: "salary",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Payment failed");
        return;
      }
      setLastPayment(data.payroll);
      setPaid(true);
      setRecent((prev) => [data.payroll, ...prev]);
      toast.success("Salary payment recorded");
    } catch (error) {
      console.error(error);
      toast.error("Payment failed");
    } finally {
      setLoading(false);
    }
  };

  const selectedEmployee = employees.find((e) => e._id === employeeId);

  return (
    <DashboardShell
      title="Salary Payments"
      subtitle="Authorize salary disbursements & update finance expenses"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={salaryBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Salary & Commission", href: "/admin/modules/salary-commission" },
        { label: "Salary Payments" },
      ]}
    >
      {paid && lastPayment ? (
        <div className="bg-white border border-emerald-200 rounded-3xl p-8 text-center shadow-xs max-w-xl mx-auto">
          <div className="text-4xl mb-3">💸</div>
          <h2 className="text-xl font-extrabold text-deep-green">
            Salary Paid Successfully!
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Payment <strong>{lastPayment.reference || "-"}</strong> (Rs.{" "}
            {Number(lastPayment.amount).toLocaleString()}) recorded and synced to
            Finance expenses.
          </p>
          <div className="flex justify-center gap-3 mt-5">
            <button
              type="button"
              onClick={() => setPaid(false)}
              className="px-5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Record Another
            </button>
            <Link
              href="/admin/salary/payslips"
              className="inline-block px-5 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold"
            >
              View Payslip →
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Employee</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              required
            >
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Net Salary (Rs.)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Payment Date
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option>Bank Transfer</option>
              <option>Cash</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Salary Month</label>
            <input
              type="month"
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          {paymentMethod === "Bank Transfer" && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Pay From Account</label>
              <select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Select a bank account</option>
                {bankAccounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountName} ({acc.accountNumber}) - Rs.{" "}
                    {Number(acc.currentBalance || 0).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">
              Transaction Reference
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={`PAY-${selectedEmployee?.name?.split(" ")[0] || "EMP"}`}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-60"
            >
              {loading ? "Processing..." : "Confirm Payment"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-deep-green">
          Recent Salary Payments
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    No salary payments yet.
                  </td>
                </tr>
              ) : (
                recent.slice(0, 20).map((p) => (
                  <tr key={p._id}>
                    <td className="py-3 px-4">
                      {p.date ? new Date(p.date).toLocaleDateString() : "-"}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {p.employeeId?.name || "-"}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      Rs. {Number(p.amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono">{p.reference || "-"}</td>
                    <td className="py-3 px-4 capitalize">{p.status}</td>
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
