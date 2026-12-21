"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { employeeService, type CreateEmployeeInput } from "@/lib/services/employeeService";

const empBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Employee Hub", href: "/admin/modules/employee-management", icon: "🧑‍💼" },
  { label: "All Staff", href: "/admin/employees", icon: "📋" },
  { label: "Assignments", href: "/admin/employees/assignments", icon: "🔗" },
  { label: "Performance", href: "/admin/employees/performance", icon: "📈" },
];

const generatePassword = (): string => {
  const length = 12;
  const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
};

export default function AddEmployeePage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [createdEmployee, setCreatedEmployee] = useState<{ email: string; password: string; id: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setPassword(generatePassword());
  }, []);

  const copyToClipboard = (text: string, label: string = "Copied") => {
    navigator.clipboard.writeText(text);
    toast.success(`${label}: ${text}`);
  };

  const regeneratePassword = () => {
    setPassword(generatePassword());
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const employeeData: CreateEmployeeInput = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      password: password,
      nic: (formData.get("nic") as string) || undefined,
      joiningDate: (formData.get("joiningDate") as string) || undefined,
      whatsapp: (formData.get("whatsapp") as string) || undefined,
      address: (formData.get("address") as string) || undefined,
      basicSalary: formData.get("basicSalary") ? Number(formData.get("basicSalary")) : undefined,
      bankName: (formData.get("bankName") as string) || undefined,
      bankBranch: (formData.get("bankBranch") as string) || undefined,
      bankAccount: (formData.get("bankAccount") as string) || undefined,
      isActive: (formData.get("status") as string) !== "inactive",
    };

    if (!employeeData.name || !employeeData.email || !employeeData.phone || !password) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    const result = await employeeService.create(employeeData);
    
    if (result.data) {
      const emp = "employee" in result.data ? result.data.employee : result.data;
      setCreatedEmployee({
        email: employeeData.email,
        password: password,
        id: emp._id,
      });
      setSubmitted(true);
      toast.success("Employee registered successfully!");
    } else if ("error" in result && result.error) {
      toast.error(result.error);
    }
    
    setLoading(false);
  };

  return (
    <DashboardShell
      title="Add Employee"
      subtitle="Register new staff member, salary, documents & login account"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={empBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Employee Management", href: "/admin/modules/employee-management" },
        { label: "Add Employee" },
      ]}
    >
      {submitted ? (
        <div className="bg-white border border-emerald-200 rounded-3xl p-8 text-center shadow-xs max-w-xl mx-auto">
          <div className="text-4xl mb-3">✅</div>
          <h2 className="text-xl font-extrabold text-deep-green">
            Employee Registered Successfully!
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Employee ID <strong>{createdEmployee?.id}</strong> has been created.
          </p>
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-600">Email</p>
                <p className="text-sm font-bold text-slate-900">{createdEmployee?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(createdEmployee?.email || "", "Email")}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Copy
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-600">Password</p>
                <p className="text-sm font-bold text-slate-900">{createdEmployee?.password}</p>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(createdEmployee?.password || "", "Password")}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Copy
              </button>
            </div>
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/admin/employees" className="px-4 py-2 rounded-xl bg-primary-green text-white text-xs font-semibold">
              View All Employees
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setPassword(generatePassword());
                setEmail("");
                setCreatedEmployee(null);
                formRef.current?.reset();
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Add Another
            </button>
          </div>
        </div>
      ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="space-y-6 text-xs"
        >
          {/* A. Personal Information */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">A. Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Employee ID</label>
                <input type="text" value="Auto Generated" readOnly className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
                <input type="text" name="name" required placeholder="Saman Kumara" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">NIC Number *</label>
                <input type="text" name="nic" required placeholder="199212345678" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Joining Date *</label>
                <input type="date" name="joiningDate" required className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                <input type="tel" name="phone" required placeholder="0771234567" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">WhatsApp Number</label>
                <input type="tel" name="whatsapp" placeholder="0771234567" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email</label>
                <input type="email" name="contactEmail" placeholder="saman@microfinance.lk" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Residential Address</label>
                <input type="text" name="address" placeholder="Bandarawela" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
          </section>

          {/* C. Salary & D. Documents */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">Salary Details & Documents</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Basic Salary (Rs.)</label>
                <input type="number" name="basicSalary" defaultValue={25000} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Bank</label>
                <input type="text" name="bankName" placeholder="e.g., Commercial Bank" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Branch</label>
                <input type="text" name="bankBranch" placeholder="e.g., Colombo Main" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Account Number</label>
                <input type="text" name="bankAccount" placeholder="e.g., 10023456" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
          </section>

          {/* E. Login Account */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">E. Login Account</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="saman@microfinance.lk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Temporary Password (Auto-generated)</label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                  <button
                    type="button"
                    onClick={regeneratePassword}
                    className="px-2 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700"
                    title="Regenerate password"
                  >
                    🔄
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Auto-generated or manually editable. Employee will use email & password to log in
                </p>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Account Status</label>
                <select name="status" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-3">
            <Link href="/admin/employees" className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 font-semibold text-slate-700">
              Cancel
            </Link>
            <button type="submit" disabled={loading} className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green text-white font-semibold disabled:opacity-50">
              {loading ? "Registering..." : "Register Employee"}
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
