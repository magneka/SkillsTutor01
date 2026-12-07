import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { Accept: 'application/json' },
});

export interface Customer {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  price: string;
  active: boolean;
}

export interface Order {
  id: number;
  customer: number;
  product: number;
  quantity: number;
  status: 'pending' | 'shipped' | 'cancelled';
  created_at: string;
}

export interface CustomerSales {
  id: number;
  name: string;
  order_count: number;
  revenue: string;
}

export const customersApi = {
  list: () => api.get<Customer[]>('/customers/').then((r) => r.data),
  get: (id: number | string) => api.get<Customer>(`/customers/${id}/`).then((r) => r.data),
  orders: (id: number | string) => api.get<Order[]>(`/customers/${id}/orders/`).then((r) => r.data),
  create: (data: Pick<Customer, 'name' | 'email'>) =>
    api.post<Customer>('/customers/', data).then((r) => r.data),
};

export const productsApi = {
  list: () => api.get<Product[]>('/products/').then((r) => r.data),
};

export const ordersApi = {
  list: (status?: Order['status']) =>
    api.get<Order[]>('/orders/', { params: status ? { status } : undefined }).then((r) => r.data),
  create: (data: Pick<Order, 'customer' | 'product' | 'quantity'>) =>
    api.post<Order>('/orders/', data).then((r) => r.data),
  remove: (id: number) => api.delete(`/orders/${id}/`),
};

export async function fetchSalesByCustomer(): Promise<CustomerSales[]> {
  const { data } = await api.get<CustomerSales[]>('/reports/sales-by-customer/');
  return data;
}
