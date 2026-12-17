import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { orderApi } from '@/api/commerce';
import { isOpenPayment, isTerminalOrder } from './labels';

export function useOrders() {
  return useInfiniteQuery({
    queryKey: ['orders', 'list'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => orderApi.list(pageParam),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });
}

export function useOrder(orderNumber: string) {
  return useQuery({
    queryKey: ['orders', 'detail', orderNumber],
    queryFn: () => orderApi.show(orderNumber),
    enabled: Boolean(orderNumber),
    // Refresh while the order is still moving. The database stays the source of truth.
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && !isTerminalOrder(status) ? 15_000 : false;
    },
  });
}

export function useOrderTracking(orderNumber: string) {
  return useQuery({
    queryKey: ['orders', 'track', orderNumber],
    queryFn: () => orderApi.track(orderNumber),
    enabled: Boolean(orderNumber),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && !isTerminalOrder(status) ? 15_000 : false;
    },
  });
}

export function usePayment(reference: string | null) {
  return useQuery({
    queryKey: ['payments', reference],
    queryFn: () => orderApi.payment(reference as string),
    enabled: Boolean(reference),
    refetchInterval: (query) => (isOpenPayment(query.state.data?.status) ? 5_000 : false),
  });
}

export function useStartPayment(orderNumber: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (phone: string) => orderApi.startPayment(orderNumber, phone),
    // The 202 response means the STK prompt was sent, not that money was received.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders', 'detail', orderNumber] });
    },
  });
}

export function useCancelOrder(orderNumber: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => orderApi.cancel(orderNumber),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useReorder(orderNumber: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => orderApi.reorder(orderNumber),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}
