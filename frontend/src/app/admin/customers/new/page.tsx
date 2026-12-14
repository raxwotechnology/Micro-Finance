"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { customerService, type CreateCustomerInput } from "@/lib/services/customerService";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Customer Hub", href: "/admin/modules/customer-management", icon: "👥" },
  { label: "All Customers", href: "/admin/customers", icon: "📋" },
  { label: "Add Customer", href: "/admin/customers/new", icon: "➕" },
  { label: "Reports", href: "/admin/reports", icon: "📑" },
];

const EXISTING_NICS = ["198812345678", "199256789012", "198534567890", "199587654321", "198011223344"];

const generatePassword = (): string => {
  const length = 12;
  const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
};

export default function AddCustomerPage() {
  const [customerId, setCustomerId] = useState("CUS-NEW");
  const [fullName, setFullName] = useState("");
  const [nic, setNic] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [occupation, setOccupation] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessContact, setBusinessContact] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPassword(generatePassword());
  }, []);



  const isDuplicateNic = nic.trim().length >= 9 && EXISTING_NICS.includes(nic.trim());

  const copyToClipboard = async (text: string, label: string = "Copied") => {
    try {
      await navigator.clipboard?.writeText(text);
      toast.success(`${label}: ${text}`);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const regeneratePassword = () => {
    setPassword(generatePassword());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDuplicateNic) return;
    
    setLoading(true);
    const customerData: CreateCustomerInput = {
      fullName,
      nic,
      phone,
      address,
      email: email || undefined,
      password: email ? password : undefined,
      occupation: occupation || undefined,
      monthlyIncome: monthlyIncome ? parseFloat(monthlyIncome) : undefined,
      businessName: businessName || undefined,
      businessType: businessType || undefined,
      businessAddress: businessAddress || undefined,
      businessContact: businessContact || undefined,
    };

    try {
      const result = await customerService.create(customerData);

      if (result.data) {
        const createdId = (result.data as any).customer?.customerId;
        if (createdId) setCustomerId(createdId);
        toast.success("Customer registered successfully!");
        setSubmitted(true);
      } else if (result.error) {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to register customer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardShell
      title="Add Customer"
      subtitle="Register a new customer with KYC & business verification"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={customerBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Customer Management", href: "/admin/modules/customer-management" },
        { label: "Add Customer" },
      ]}
    >
      {submitted ? (
        <div className="bg-white border border-emerald-200 rounded-3xl p-8 text-center shadow-xs max-w-xl mx-auto">
          <div className="text-4xl mb-3">✅</div>
          <h2 className="text-xl font-extrabold text-deep-green">
            Customer Registered Successfully!
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Customer ID <strong>{customerId}</strong> has been created and assigned.
          </p>
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-600">Customer ID</p>
                <p className="text-sm font-bold text-slate-900">{customerId}</p>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(customerId, "Customer ID")}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Copy
              </button>
            </div>
            {email && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-600">Email</p>
                    <p className="text-sm font-bold text-slate-900">{email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(email, "Email")}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Copy
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-600">Password</p>
                    <p className="text-sm font-bold text-slate-900">{password}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(password, "Password")}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Copy
                  </button>
                </div>
              </>
            )}
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/admin/customers"
              className="px-4 py-2 rounded-xl bg-primary-green text-white text-sm font-semibold"
            >
              View All Customers
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setPassword(generatePassword());
                setFullName("");
                setEmail("");
                setNic("");
                setPhone("");
                setAddress("");
                setOccupation("");
                setMonthlyIncome("");
                setBusinessName("");
                setBusinessType("");
                setBusinessAddress("");
                setBusinessContact("");
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold"
            >
              Register Another
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 01 – Personal Information */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">
              Section 01 – Personal Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Customer ID (Auto Generated)
                </label>
                <input
                  type="text"
                  value={customerId}
                  readOnly
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nimal Perera"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  NIC Number *
                </label>
                <input
                  type="text"
                  required
                  value={nic}
                  onChange={(e) => setNic(e.target.value)}
                  placeholder="e.g. 199012345678"
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 ${
                    isDuplicateNic
                      ? "border-rose-400 focus:ring-rose-500 bg-rose-50"
                      : "border-slate-200 focus:ring-primary-green"
                  }`}
                />
                {isDuplicateNic && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                    ⚠️ Duplicate NIC detected! This NIC is already registered.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Date of Birth *
                </label>
                <input
                  type="date"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Gender
                </label>
                <select className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary-green">
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0771234567"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  placeholder="0771234567"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email Address
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(email, "Email")}
                    disabled={!email}
                    className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-50"
                    title="Copy email"
                  >
                    📋
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Password (Auto Generated)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter or auto-generate password"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-green"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(password, "Password")}
                    className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                    title="Copy password"
                  >
                    📋
                  </button>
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
                  Customer will use email & password to log in
                </p>
              </div>

            </div>
          </section>

          {/* Section 02 – Address & Location */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">
              Section 02 – Address & Location
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Permanent Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="No. 12, Galle Road"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Current Address
                </label>
                <input
                  type="text"
                  placeholder="Same as permanent or enter current"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Province
                </label>
                <input
                  type="text"
                  placeholder="Western"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  District
                </label>
                <input
                  type="text"
                  placeholder="Bandarawela"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  City
                </label>
                <input
                  type="text"
                  placeholder="Dehiwala"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Postal Code
                </label>
                <input
                  type="text"
                  placeholder="10350"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
            </div>
          </section>

          {/* Section 03 – Employment & Business Details */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">
              Section 03 – Employment & Business Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Occupation
                </label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="Shop Owner"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Monthly Income (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  placeholder="85000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Perera Stores"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Business Type
                </label>
                <input
                  type="text"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  placeholder="Retail"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Shop / Business Address
                </label>
                <input
                  type="text"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  placeholder="Market Road, Dehiwala"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Business Contact Number
                </label>
                <input
                  type="tel"
                  value={businessContact}
                  onChange={(e) => setBusinessContact(e.target.value)}
                  placeholder="0112345678"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Business Photograph
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-deep-green file:font-semibold"
                />
              </div>
            </div>
          </section>

          {/* Section 04 – Customer Verification */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-bold text-deep-green mb-4">
              Section 04 – Customer Verification
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  NIC Front Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-deep-green file:font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  NIC Back Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-deep-green file:font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Customer Signature
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-deep-green file:font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Registered By
                </label>
                <input
                  type="text"
                  defaultValue="Admin"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
                />
              </div>
            </div>
          </section>

          <div className="flex items-center justify-end gap-3">
            <Link
              href="/admin/customers"
              className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isDuplicateNic || loading}
              className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              {loading ? "Registering..." : "Register Customer"}
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
