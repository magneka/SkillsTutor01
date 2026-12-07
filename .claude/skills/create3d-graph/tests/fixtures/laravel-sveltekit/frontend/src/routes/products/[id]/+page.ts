import { getProduct } from '$lib/api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  const product = await getProduct(fetch, params.id);
  return { product };
};
