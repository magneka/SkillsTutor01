import { getCategories } from '$lib/api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({
  categories: await getCategories(fetch),
});
