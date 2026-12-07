import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type Order } from '../api/client';

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => apiClient<Order[]>('/orders'),
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { customerId: number; productId: number; quantity: number }) =>
      apiClient<Order>('/orders', { method: 'POST', body: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
