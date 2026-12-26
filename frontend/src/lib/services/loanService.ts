import api from "../api";

export interface Loan {
  _id: string;
  loanId: string;
  customerId: {
    _id: string;
    customerId: string;
    fullName: string;
    phone: string;
  };
  loanProductId: {
    _id: string;
    name: string;
    durationDays: number;
  };
  assignedEmployeeId?: {
    _id: string;
    name: string;
    email: string;
  };
  principalAmount: number;
  approvedAmount?: number;
  approvedBy?: string;
  approvedAt?: string;
  approvalNotes?: string;
  durationDays: number;
  dailyInterestRate: number;
  arrearsInterestRate: number;
  documentChargePercent: number;
  dailyInstallment: number;
  totalInterestAmount?: number;
  totalPayable: number;
  remainingBalance: number;
  documentChargePaid: boolean;
  isOverdue?: boolean;
  status: "pending" | "approved" | "rejected" | "active" | "overdue" | "completed" | "settled" | "cancelled";
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLoanInput {
  customerId: string;
  loanProductId: string;
  principalAmount: number;
  duration: number;
}

export const loanService = {
  getAll: (params?: { customerId?: string; status?: string }) => {
    const queryString = params
      ? `?${new URLSearchParams(params as any).toString()}`
      : "";
    return api.get<Loan[]>(`/loans${queryString}`);
  },

  getById: (id: string) => api.get<{ loan: Loan }>(`/loans/${id}`),

  create: (data: CreateLoanInput) =>
    api.post<Loan>("/loans", data),

  disburse: (id: string) =>
    api.post<Loan>(`/loans/disburse`, { loanId: id }),

  settle: (id: string) =>
    api.post<Loan>(`/loans/settle`, { loanId: id }),

  getSchedule: (id: string) =>
    api.get(`/loans/${id}/schedule`),
};
