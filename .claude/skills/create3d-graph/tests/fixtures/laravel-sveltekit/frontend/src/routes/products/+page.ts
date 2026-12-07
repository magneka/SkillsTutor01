import { error } from '@sveltejs/kit';
import type { Paginated, Product } from '$lib/api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
  const q = url.searchParams.get('q') ?? '';
  const res = await fetch(`/api/products?q=${encodeURIComponent(q)}`);

  if (!res.ok) {
    error(res.status, 'Could not load products');
  }

  const page: Paginated<Product> = await res.json();
  return { products: page.data, total: page.total, q };
};
