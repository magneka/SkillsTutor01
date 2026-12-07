export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: init?.cache ?? 'no-store',
  });

  if (!res.ok) {
    throw new ApiError(res.status, `Request to ${path} failed with ${res.status}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export type Customer = { id: number; name: string; email: string };

export type Order = {
  id: number;
  status: 'NEW' | 'PAID' | 'SHIPPED' | 'CANCELLED';
  placedAt: string;
};

export type OrderItem = { id: number; productName: string; quantity: number; unitPrice: number };

export type OrderDetails = { order: Order; items: OrderItem[] };

export type CustomerRevenue = { customerId: number; customerName: string; revenue: number };
