import api from "../api";

export interface Employee {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "employee";
  isActive: boolean;
  assignedCustomers?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export const employeeService = {
  getAll: async () => {
    const result = await api.get<{ employees: Employee[] }>("/employees");
    return result.data ? { data: result.data.employees } : result;
  },

  getById: async (id: string) => {
    const result = await api.get<{ employee: Employee }>(`/employees/${id}`);
    return result.data ? { data: result.data.employee } : result;
  },

  create: async (data: CreateEmployeeInput) => {
    const result = await api.post<{ employee: Employee }>("/employees", data);
    return result.data ? { data: result.data.employee } : result;
  },

  update: async (id: string, data: Partial<Employee>) => {
    const result = await api.patch<{ employee: Employee }>(`/employees/${id}`, data);
    return result.data ? { data: result.data.employee } : result;
  },

  delete: (id: string) => api.delete(`/employees/${id}`),
};
