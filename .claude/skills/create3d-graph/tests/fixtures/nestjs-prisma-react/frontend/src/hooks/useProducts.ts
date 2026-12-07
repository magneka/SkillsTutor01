import { useQuery } from '@tanstack/react-query';
import { apiClient, type Product } from '../api/client';

export const useProducts = () =>
  useQuery({
    queryKey: ['products'],
    queryFn: () => apiClient<Product[]>('/products'),
  });
