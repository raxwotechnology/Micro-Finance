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
  getAll: () => api.get<Employee[]>("/employees"),
  
  getById: (id: string) => api.get<Employee>(`/employees/${id}`),
  
  create: (data: CreateEmployeeInput) => 
    api.post<Employee>("/employees", data),
  
  update: (id: string, data: Partial<Employee>) => 
    api.put<Employee>(`/employees/${id}`, data),
  
  delete: (id: string) => api.delete(`/employees/${id}`),
};
