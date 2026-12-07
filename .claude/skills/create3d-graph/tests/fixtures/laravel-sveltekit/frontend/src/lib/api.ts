export type Category = { id: number; name: string; slug: string; products_count?: number };

export type Review = { id: number; author: string; rating: number; body: string | null };

export type Product = {
  id: number;
  category_id: number;
  name: string;
  sku: string;
  price: string;
  is_active: boolean;
  category?: Category;
  reviews?: Review[];
};

export type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number };

type Fetch = typeof fetch;

export async function api<T>(fetchFn: Fetch, path: string, init?: RequestInit): Promise<T> {
  const res = await fetchFn(`/api${path}`, {
    ...init,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    throw new Error(`API ${init?.method ?? 'GET'} ${path} failed: ${res.status}`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const getProduct = (fetchFn: Fetch, id: string | number) =>
  api<Product>(fetchFn, `/products/${id}`);

export const deleteProduct = (id: number) =>
  api<void>(fetch, `/products/${id}`, { method: 'DELETE' });

export const getCategories = (fetchFn: Fetch) => api<Category[]>(fetchFn, '/catalog/categories');
