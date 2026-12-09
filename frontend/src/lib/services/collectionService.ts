import api from "../api";

export interface Collection {
  _id: string;
  customerId: string;
  employeeId: string;
  amount: number;
  date: string;
  status: "collected" | "missed" | "pending";
  notes?: string;
  createdAt: string;
}

export interface CreateCollectionInput {
  customerId: string;
  employeeId: string;
  amount: number;
  date: string;
  notes?: string;
}

export const collectionService = {
  getAll: () => api.get<Collection[]>("/collections"),
  
  getByEmployee: (employeeId: string) => 
    api.get<Collection[]>(`/collections?employeeId=${employeeId}`),
  
  getByCustomer: (customerId: string) => 
    api.get<Collection[]>(`/collections?customerId=${customerId}`),
  
  create: (data: CreateCollectionInput) => 
    api.post<Collection>("/collections", data),
  
  getMissed: () => api.get<Collection[]>("/collections/missed"),
};
