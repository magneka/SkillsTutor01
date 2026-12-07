const BASE_URL: string = import.meta.env.VITE_API_URL ?? '/api';

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function apiClient<T>(endpoint: string, { body, ...options }: { body?: unknown } & RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new HttpError(response.status, await response.text());
  }

  return response.status === 204 ? (undefined as T) : response.json();
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface Product {
  id: number;
  title: string;
  price: string;
  stock: number;
}

export interface Order {
  id: number;
  quantity: number;
  status: string;
  createdAt: string;
  customerId: number;
  productId: number;
  customer?: Pick<Customer, 'id' | 'name'>;
  product?: Pick<Product, 'id' | 'title'>;
}
