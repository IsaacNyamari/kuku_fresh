import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { cartApi } from '@/api/endpoints';
import type { CartPayload } from '@/api/types';
import { useSessionStore } from '@/store/session';

export const CART_KEY = ['cart'] as const;

export function useCart() {
  const hydrated = useSessionStore((s) => s.hydrated);
  const token = useSessionStore((s) => s.token);

  return useQuery({
    // Keyed by sign-in state so a guest cart and an account cart never share cache entries.
    queryKey: [...CART_KEY, token ? 'account' : 'guest'],
    queryFn: cartApi.show,
    enabled: hydrated,
  });
}

/** Every cart endpoint returns the full cart, so write the response straight into the cache. */
function useCartMutation<TVars>(mutationFn: (vars: TVars) => Promise<CartPayload>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (payload) => {
      queryClient.setQueriesData<CartPayload>({ queryKey: CART_KEY }, payload);
    },
  });
}

export function useAddToCart() {
  return useCartMutation(cartApi.addItem);
}

export function useUpdateCartItem() {
  return useCartMutation(({ itemId, ...body }: { itemId: number; quantity?: number; requested_weight_grams?: number }) =>
    cartApi.updateItem(itemId, body),
  );
}

export function useRemoveCartItem() {
  return useCartMutation((itemId: number) => cartApi.removeItem(itemId));
}

export function useApplyCoupon() {
  return useCartMutation((code: string) => cartApi.applyCoupon(code));
}

export function useRemoveCoupon() {
  return useCartMutation(() => cartApi.removeCoupon());
}
