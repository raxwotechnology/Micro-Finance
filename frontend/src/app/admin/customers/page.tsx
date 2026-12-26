"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { downloadCsv } from "@/lib/exportCsv";
import { customerService, type Customer } from "@/lib/services/customerService";
import { employeeService, type Employee } from "@/lib/services/employeeService";
import { toSLDate } from "@/lib/dates";

const customerBottomNav: BottomNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "🏠" },
  { label: "Customer Hub", href: "/admin/modules/customer-management", icon: "👥" },
  { label: "All Customers", href: "/admin/customers", icon: "📋" },
  { label: "Add Customer", href: "/admin/customers/new", icon: "➕" },
];

type LoanStatus = "Active" | "No Loan" | "Completed";
type CustomerStatus = "Active" | "Inactive" | "Suspended" | "Blacklisted";

interface CustomerRow {
  id: string;
  _id: string;
  fullName: string;
  nic: string;
  phone: string;
  assignedEmployee: string;
  loanStatus: LoanStatus;
  status: CustomerStatus;
  registeredDate: string;
}

const mapCustomerToRow = (customer: Customer): CustomerRow => {
  // assignedEmployeeId can be:
  // - undefined/null (no employee assigned)
  // - an object (when populated from backend)
  let assignedEmployee = "Not Assigned";

  if (customer.assignedEmployeeId && typeof customer.assignedEmployeeId === 'object') {
    assignedEmployee = customer.assignedEmployeeId.name || "Not Assigned";
  }

  const statusMap: Record<string, CustomerStatus> = {
    active: "Active",
    inactive: "Inactive",
    restricted: "Suspended",
    suspended: "Suspended",
    blacklisted: "Blacklisted",
  };
  const parsedDate = customer.createdAt ? new Date(customer.createdAt) : null;
  const registeredDate =
    parsedDate && !isNaN(parsedDate.getTime())
      ? toSLDate(parsedDate)
      : "-";

  return {
    id: customer.customerId || customer._id,
    _id: customer._id,
    fullName: customer.fullName,
    nic: customer.nic,
    phone: customer.phone,
    assignedEmployee,
    loanStatus: (customer as any).loanStatus || "No Loan",
    status: statusMap[String(customer.accountStatus || "active").toLowerCase()] || "Active",
    registeredDate,
  };
};

const loanStatusTone: Record<LoanStatus, BadgeTone> = {
  Active: "emerald",
  "No Loan": "slate",
  Completed: "sky",
};

const customerStatusTone: Record<CustomerStatus, BadgeTone> = {
  Active: "emerald",
  Inactive: "amber",
  Suspended: "amber",
  Blacklisted: "rose",
};

export default function AllCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [nameQuery, setNameQuery] = useState("");
  const [nicQuery, setNicQuery] = useState("");
  const [phoneQuery, setPhoneQuery] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [loanStatusFilter, setLoanStatusFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) setNameQuery(q);
    }
    async function fetchData() {
      setLoading(true);
      try {
        const [customersResult, employeesResult] = await Promise.all([
          customerService.getAll(),
          employeeService.getAll(),
        ]);
        if (customersResult.data) {
          const list = Array.isArray(customersResult.data)
            ? customersResult.data
            : customersResult.data.customers;
          setCustomers(list.map(mapCustomerToRow));
        } else if ("error" in customersResult && customersResult.error) {
          toast.error(customersResult.error);
        }
        if (employeesResult.data) {
          const empList = Array.isArray(employeesResult.data)
            ? employeesResult.data
            : (employeesResult.data as any).employees || [];
          setEmployees(empList);
        } else if ("error" in employeesResult && employeesResult.error) {
          toast.error(employeesResult.error);
        }
      } catch {
        toast.error("Failed to load customers");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const employeeOptions = useMemo(
    () => [
      "All",
      ...Array.from(new Set(customers.map((c) => c.assignedEmployee))),
    ],
    [customers]
  );

  const hasActiveFilters =
    nameQuery ||
    nicQuery ||
    phoneQuery ||
    employeeFilter !== "All" ||
    loanStatusFilter !== "All" ||
    statusFilter !== "All" ||
    dateFrom ||
    dateTo;

  const resetFilters = () => {
    setNameQuery("");
    setNicQuery("");
    setPhoneQuery("");
    setEmployeeFilter("All");
    setLoanStatusFilter("All");
    setStatusFilter("All");
    setDateFrom("");
    setDateTo("");
  };

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (
        nameQuery &&
        !c.fullName.toLowerCase().includes(nameQuery.toLowerCase()) &&
        !c.id.toLowerCase().includes(nameQuery.toLowerCase())
      ) {
        return false;
      }
      if (nicQuery && !c.nic.toLowerCase().includes(nicQuery.toLowerCase())) {
        return false;
      }
      if (phoneQuery && !c.phone.includes(phoneQuery)) {
        return false;
      }
      if (
        employeeFilter !== "All" &&
        c.assignedEmployee !== employeeFilter
      ) {
        return false;
      }
      if (loanStatusFilter !== "All" && c.loanStatus !== loanStatusFilter) {
        return false;
      }
      if (statusFilter !== "All" && c.status !== statusFilter) {
        return false;
      }
      if (dateFrom && c.registeredDate < dateFrom) {
        return false;
      }
      if (dateTo && c.registeredDate > dateTo) {
        return false;
      }
      return true;
    });
  }, [
    customers,
    nameQuery,
    nicQuery,
    phoneQuery,
    employeeFilter,
    loanStatusFilter,
    statusFilter,
    dateFrom,
    dateTo,
  ]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(`${label} copied: ${text}`);
  };

  const openAssignModal = (customer: CustomerRow) => {
    setSelectedCustomer(customer);
    setSelectedEmployee("");
    if (!Array.isArray(employees) || employees.length === 0) {
      toast.error("No employees available. Please add employees first.");
    }
    setAssignModalOpen(true);
  };

  const handleAssignEmployee = async () => {
    if (!selectedCustomer || !selectedEmployee) return;
    setAssigning(true);
    try {
      const result = await customerService.assignEmployee(
        selectedCustomer._id,
        selectedEmployee
      );
      if (result.data) {
        toast.success(`Employee assigned to ${selectedCustomer.fullName}`);
        // Refresh customers to show updated assignment
        const customersResult = await customerService.getAll();
        if (customersResult.data) {
          const list = Array.isArray(customersResult.data)
            ? customersResult.data
            : customersResult.data.customers;
          setCustomers(list.map(mapCustomerToRow));
        }
        setAssignModalOpen(false);
      } else if (result.error) {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to assign employee");
    } finally {
      setAssigning(false);
    }
  };

  return (
    <DashboardShell
      title="All Customers"
      subtitle="View, filter, and manage registered customers"
      roleLabel="Admin"
      homeHref="/admin"
      bottomNavItems={customerBottomNav}
      showBack
      isAdmin
      breadcrumbs={[
        { label: "Admin Dashboard", href: "/admin" },
        {
          label: "Customer Management",
          href: "/admin/modules/customer-management",
        },
        { label: "All Customers" },
      ]}
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Customer Directory{" "}
            <span className="text-sm font-semibold text-slate-400 tabular-nums">
              ({filtered.length})
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            Filter by name, NIC, phone, employee, loan status, or date range
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            onClick={() => {
              downloadCsv(
                "customers-directory.csv",
                ["Customer ID", "Full Name", "NIC", "Phone", "Assigned Officer", "Loan Status", "Status", "Registered Date"],
                filtered.map((c) => [
                  c.id,
                  c.fullName,
                  c.nic,
                  c.phone,
                  c.assignedEmployee,
                  c.loanStatus,
                  c.status,
                  c.registeredDate,
                ])
              );
              toast.success("Downloaded customers-directory.csv");
            }}
          >
            Export Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-3.5 h-3.5 text-slate-500" />}
            onClick={() => window.print()}
          >
            Export PDF
          </Button>
          <ButtonLink
            href="/admin/customers/new"
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Add Customer
          </ButtonLink>
        </div>
      </div>

      {/* Filters */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-5 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder="Search Name or ID..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <input
            type="text"
            value={nicQuery}
            onChange={(e) => setNicQuery(e.target.value)}
            placeholder="Search by NIC..."
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <input
            type="text"
            value={phoneQuery}
            onChange={(e) => setPhoneQuery(e.target.value)}
            placeholder="Search by Phone..."
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          >
            {employeeOptions.map((emp) => (
              <option key={emp} value={emp}>
                Employee: {emp}
              </option>
            ))}
          </select>
          <select
            value={loanStatusFilter}
            onChange={(e) => setLoanStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          >
            <option value="All">Loan Status: All</option>
            <option value="Active">Active</option>
            <option value="No Loan">No Loan</option>
            <option value="Completed">Completed</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          >
            <option value="All">Customer Status: All</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Suspended">Suspended</option>
            <option value="Blacklisted">Blacklisted</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From Date"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To Date"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                title="Reset filters"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Customers Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">NIC</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Assigned Officer</th>
                <th className="py-3.5 px-4">Loan Status</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-slate-700">Loading customers...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-slate-700">
                      No customers match the selected filters.
                    </p>
                    {hasActiveFilters && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={resetFilters}
                        className="mt-3"
                      >
                        Clear all filters
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const initials = c.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("");
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {c.fullName}
                            </p>
                            <p className="text-[11px] font-medium text-emerald-700 tabular-nums">
                              {c.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          {c.nic}
                          <button
                            type="button"
                            onClick={() => copyText(c.nic, "NIC")}
                            title="Copy NIC"
                            className="p-1 rounded text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                        {c.phone}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {c.assignedEmployee}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={loanStatusTone[c.loanStatus]}>
                          {c.loanStatus}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={customerStatusTone[c.status]}>
                          {c.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <ButtonLink
                            href={`/admin/customers/${c.id}`}
                            variant="soft"
                            size="xs"
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                          >
                            View
                          </ButtonLink>
                          <Button
                            variant="soft"
                            size="xs"
                            leftIcon={<User className="w-3.5 h-3.5" />}
                            onClick={() => openAssignModal(c)}
                          >
                            Assign
                          </Button>
                          <ButtonLink
                            href={`/admin/customers/${c.id}/edit`}
                            variant="secondary"
                            size="xs"
                            leftIcon={<Pencil className="w-3.5 h-3.5" />}
                          >
                            Edit
                          </ButtonLink>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Assign Employee Modal */}
      {assignModalOpen && selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Assign Employee
              </h3>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Customer</p>
                <p className="text-sm font-semibold text-slate-900">
                  {selectedCustomer.fullName}
                </p>
                <p className="text-xs text-slate-600">{selectedCustomer.id}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Select Employee *
                </label>
                <select
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                >
                  <option value="">Choose an employee...</option>
                  {(Array.isArray(employees) && employees.length > 0 ? employees : []).map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name} ({emp.email})
                    </option>
                  ))}
                </select>
                {(!Array.isArray(employees) || employees.length === 0) && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    No employees available. Please add employees first.
                  </p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAssignModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleAssignEmployee}
                  disabled={!selectedEmployee || assigning}
                >
                  {assigning ? "Assigning..." : "Assign Employee"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
