export interface SubModule {
  title: string;
  description: string;
  href: string;
  icon: string;
  badge?: string;
}

export interface AdminModule {
  slug: string;
  title: string;
  description: string;
  icon: string;
  accent: string;
  summaryMetric: string;
  subModules: SubModule[];
}

export const ADMIN_MODULES: AdminModule[] = [
  {
    slug: "customer-management",
    title: "Customer Management",
    description: "Customer profiles and registration",
    icon: "👥",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    summaryMetric: "",
    subModules: [
      {
        title: "Customer Directory",
        description: "View, search, and manage all customer profiles",
        href: "/admin/customers",
        icon: "📋",
      },
      {
        title: "New Customer Registration",
        description: "Onboard a new customer with KYC details",
        href: "/admin/customers?action=new",
        icon: "➕",
      },
    ],
  },
  {
    slug: "loan-management",
    title: "Loan Management",
    description: "Loan applications and approvals",
    icon: "💳",
    accent: "bg-sky-50 text-sky-700 border-sky-200",
    summaryMetric: "",
    subModules: [
      {
        title: "All Loans & Applications",
        description: "Review pending approvals, active, and closed loans",
        href: "/admin/loans",
        icon: "📄",
      },
      {
        title: "Arrears Management",
        description: "Track overdue installments and follow-ups",
        href: "/admin/arrears",
        icon: "📅",
      },
    ],
  },
  {
    slug: "daily-collections",
    title: "Daily Collections",
    description: "Payments and collection monitoring",
    icon: "💵",
    accent: "bg-green-50 text-green-700 border-green-200",
    summaryMetric: "",
    subModules: [
      {
        title: "Collection Monitor",
        description: "Track daily field collections and payment receipts",
        href: "/admin/collections",
        icon: "💰",
      },
      {
        title: "Arrears & Recovery",
        description: "Follow up on missed or partial repayments",
        href: "/admin/arrears",
        icon: "⚠️",
      },
    ],
  },
  {
    slug: "company-holidays",
    title: "Company Holidays",
    description: "Non-collection days & schedule shifting",
    icon: "📅",
    accent: "bg-teal-50 text-teal-700 border-teal-200",
    summaryMetric: "",
    subModules: [
      {
        title: "Holiday Calendar & Rules",
        description: "Declare holidays, weekly offs, and shift loan schedules",
        href: "/admin/holidays",
        icon: "📅",
      },
    ],
  },
  {
    slug: "employee-management",
    title: "Employee Management",
    description: "Staff and customer assignments",
    icon: "🧑‍💼",
    accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
    summaryMetric: "",
    subModules: [
      {
        title: "Staff Directory",
        description: "Manage field officers, roles, and branch assignments",
        href: "/admin/employees",
        icon: "👥",
      },
    ],
  },
  {
    slug: "salary-commission",
    title: "Salary & Commission",
    description: "Payroll and commission management",
    icon: "🏅",
    accent: "bg-amber-50 text-amber-700 border-amber-200",
    summaryMetric: "",
    subModules: [
      {
        title: "Generate Payroll",
        description: "Calculate base salaries and collection commissions",
        href: "/admin/employees",
        icon: "🧮",
      },
    ],
  },
  {
    slug: "finance-management",
    title: "Finance Management",
    description: "Income, expenses and accounts",
    icon: "📊",
    accent: "bg-violet-50 text-violet-700 border-violet-200",
    summaryMetric: "",
    subModules: [
      {
        title: "Document Charges",
        description: "Configure and track loan processing fees",
        href: "/admin/document-charges",
        icon: "📄",
      },
      {
        title: "Financial Reports",
        description: "Income, expenses, and ledger summaries",
        href: "/admin/reports",
        icon: "📑",
      },
    ],
  },
  {
    slug: "system-management",
    title: "System Management",
    description: "Security and system configuration",
    icon: "⚙️",
    accent: "bg-slate-100 text-slate-700 border-slate-300",
    summaryMetric: "",
    subModules: [
      {
        title: "System & Account Settings",
        description: "Manage admin profile, security, and app preferences",
        href: "/admin/modules/system-management",
        icon: "🛡️",
      },
    ],
  },
];
