import api from "../api";

export interface AssignedEmployee {
  _id: string;
  name: string;
  email: string;
}

export interface Customer {
  _id: string;
  customerId: string;
  fullName: string;
  nic: string;
  dateOfBirth?: string;
  gender?: string;
  phone: string;
  whatsappNumber?: string;
  address?: string;
  currentAddress?: string;
  province?: string;
  district?: string;
  city?: string;
  postalCode?: string;
  email?: string;
  occupation?: string;
  monthlyIncome?: number;
  businessName?: string;
  businessType?: string;
  businessAddress?: string;
  businessContact?: string;
  businessPhone?: string;
  assignedEmployeeId?: string | AssignedEmployee;
  accountStatus: string;
  verificationStatus: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerInput {
  fullName: string;
  nic: string;
  dateOfBirth?: string;
  gender?: string;
  phone: string;
  address: string;
  email?: string;
  password?: string;
  occupation?: string;
  monthlyIncome?: number;
  businessName?: string;
  businessType?: string;
  businessAddress?: string;
  businessContact?: string;
  businessPhone?: string;
  assignedEmployeeId?: string;
}

export const customerService = {
  getAll: async () => {
    const result = await api.get<{ customers: Customer[] }>("/customers");
    return result.data ? { data: result.data.customers } : result;
  },
  
  getById: (id: string) => api.get<Customer>(`/customers/${id}`),
  
  create: (data: CreateCustomerInput) => 
    api.post<{ customer: Customer }>("/customers", data),
  
  update: (id: string, data: Partial<Customer>) => 
    api.patch<{ customer: Customer }>("/customers", { id, ...data }),
  
  delete: (id: string) => api.delete(`/customers/${id}`),
  
  assignEmployee: (customerId: string, employeeId: string) =>
    api.post(`/customers/assign`, { customerIds: [customerId], employeeId }),
};
