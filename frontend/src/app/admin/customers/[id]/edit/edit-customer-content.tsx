"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { getAuthHeaders } from "@/lib/api";
import { customerService } from "@/lib/services/customerService";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Customer Hub", href: "/admin/modules/customer-management", icon: "👥" },
  { label: "All Customers", href: "/admin/customers", icon: "📋" },
  { label: "Add Customer", href: "/admin/customers/new", icon: "➕" },
  { label: "Reports", href: "/admin/reports", icon: "📑" },
];

export default function EditCustomerContent({ customerId }: { customerId: string }) {
  const router = useRouter();

  const [customerMongoId, setCustomerMongoId] = useState("");
  const [customerIdDisplay, setCustomerIdDisplay] = useState("");
  const [fullName, setFullName] = useState("");
  const [nic, setNic] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [currentAddress, setCurrentAddress] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [occupation, setOccupation] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessContact, setBusinessContact] = useState("");
  const [registeredBy, setRegisteredBy] = useState("Admin");
  const [assignedEmployee, setAssignedEmployee] = useState("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    async function fetchCustomer() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const response = await fetch(`${apiUrl}/customers/${customerId}`, {
          headers: getAuthHeaders(),
        });
        const data = await response.json();

        if (data.customer) {
          setCustomerMongoId(data.customer._id || "");
          setCustomerIdDisplay(data.customer.customerId || "");
          setFullName(data.customer.fullName || "");
          setNic(data.customer.nic || "");
          setDateOfBirth(data.customer.dateOfBirth || "");
          setGender(data.customer.gender || "");
          setPhone(data.customer.phone || "");
          setWhatsappNumber(data.customer.whatsappNumber || "");
          setEmail(data.customer.email || "");
          setAddress(data.customer.address || "");
          setCurrentAddress(data.customer.currentAddress || "");
          setProvince(data.customer.province || "");
          setDistrict(data.customer.district || "");
          setCity(data.customer.city || "");
          setPostalCode(data.customer.postalCode || "");
          setOccupation(data.customer.occupation || "");
          setMonthlyIncome(data.customer.monthlyIncome?.toString() || "");
          setBusinessName(data.customer.businessName || "");
          setBusinessType(data.customer.businessType || "");
          setBusinessAddress(data.customer.businessAddress || "");
          setBusinessContact(data.customer.businessPhone || "");
          if (data.customer.assignedEmployeeId?._id) {
            setAssignedEmployee(data.customer.assignedEmployeeId._id);
          }
        }
      } catch (error) {
        console.error("Failed to fetch customer:", error);
        toast.error("Failed to load customer data");
      } finally {
        setLoading(false);
      }
    }

    if (customerId) {
      fetchCustomer();
    }
  }, [customerId]);

  useEffect(() => {
    async function fetchEmployees() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const response = await fetch(`${apiUrl}/employees`, {
          headers: getAuthHeaders(),
        });
        const data = await response.json();
        if (data.employees) {
          setEmployees(data.employees);
        }
      } catch (error) {
        console.error("Failed to fetch employees:", error);
      }
    }
    fetchEmployees();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (newPassword) {
      if (newPassword.length < 6) {
        toast.error("New password must be at least 6 characters");
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error("Passwords do not match");
        return;
      }
    }

    if (!customerMongoId) {
      toast.error("Customer not loaded");
      return;
    }

    setSaving(true);

    try {
      const response = await customerService.update(customerMongoId, {
        fullName,
        nic,
        dateOfBirth,
        gender,
        phone,
        whatsappNumber,
        email,
        address,
        currentAddress,
        province,
        district,
        city,
        postalCode,
        occupation,
        monthlyIncome: monthlyIncome ? Number(monthlyIncome) : undefined,
        businessName,
        businessType,
        businessAddress,
        businessPhone: businessContact,
        assignedEmployeeId: assignedEmployee || undefined,
        ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {}),
      });

      if (response.error) {
        toast.error(response.error);
      } else {
        toast.success("Customer updated successfully!");
        router.push(`/admin/customers/${customerId}`);
      }
    } catch (error) {
      console.error("Failed to update customer:", error);
      toast.error("Failed to update customer");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell
        title="Edit Customer"
        subtitle="Loading customer information..."
        roleLabel="Admin"
        homeHref="/admin"
        bottomNavItems={customerBottomNav}
        showBack
        breadcrumbs={[
          { label: "Admin Dashboard", href: "/admin" },
          { label: "Customer Management", href: "/admin/modules/customer-management" },
          { label: "All Customers", href: "/admin/customers" },
          { label: customerId },
          { label: "Edit" },
        ]}
      >
        <div className="min-h-[400px] flex items-center justify-center">
          <p className="text-sm text-slate-500">Loading customer data...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Edit Customer"
      subtitle={`Edit customer information for ${customerIdDisplay}`}
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={customerBottomNav}
      showBack
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        { label: "Customer Management", href: "/admin/modules/customer-management" },
        { label: "All Customers", href: "/admin/customers" },
        { label: customerIdDisplay },
        { label: "Edit" },
      ]}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 01 – Personal Information */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
          <h3 className="text-base font-bold text-deep-green mb-4">
            Section 01 – Personal Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Customer ID
              </label>
              <input
                type="text"
                value={customerIdDisplay}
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
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Date of Birth *
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary-green"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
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
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="0771234567"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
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
                value={currentAddress}
                onChange={(e) => setCurrentAddress(e.target.value)}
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
                value={province}
                onChange={(e) => setProvince(e.target.value)}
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
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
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
                value={city}
                onChange={(e) => setCity(e.target.value)}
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
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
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
                value={registeredBy}
                onChange={(e) => setRegisteredBy(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
          </div>
        </section>

        {/* Password Reset */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-semibold text-deep-green">Password Reset (Optional)</h2>
            <span className="text-[11px] text-slate-400">Encrypted in database — leave blank to keep current password</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 6 characters)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link
            href={`/admin/customers/${customerId}`}
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-primary-green hover:bg-deep-green disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </DashboardShell>
  );
}
