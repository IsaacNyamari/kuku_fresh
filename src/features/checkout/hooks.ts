import { useQuery } from '@tanstack/react-query';

import { addressApi, checkoutApi, type CheckoutSummaryBody } from '@/api/commerce';
import { useSessionStore } from '@/store/session';

export function useDeliveryZones(enabled: boolean) {
  return useQuery({ queryKey: ['checkout', 'zones'], queryFn: checkoutApi.deliveryZones, enabled });
}

export function useDeliverySlots(zoneId: number | null) {
  return useQuery({
    queryKey: ['checkout', 'zone-slots', zoneId],
    queryFn: () => checkoutApi.deliverySlots(zoneId as number),
    enabled: zoneId !== null,
  });
}

export function usePickupLocations(enabled: boolean) {
  return useQuery({ queryKey: ['checkout', 'pickups'], queryFn: checkoutApi.pickupLocations, enabled });
}

export function usePickupSlots(locationId: number | null) {
  return useQuery({
    queryKey: ['checkout', 'pickup-slots', locationId],
    queryFn: () => checkoutApi.pickupSlots(locationId as number),
    enabled: locationId !== null,
  });
}

export function useAddresses() {
  const hasToken = useSessionStore((s) => Boolean(s.token));
  return useQuery({ queryKey: ['addresses'], queryFn: addressApi.list, enabled: hasToken });
}

/** Authoritative totals for the chosen fulfilment. Recalculated by Laravel on every change. */
export function useCheckoutSummary(body: CheckoutSummaryBody | null) {
  return useQuery({
    queryKey: ['checkout', 'summary', body],
    queryFn: () => checkoutApi.summary(body as CheckoutSummaryBody),
    enabled: body !== null,
    retry: false,
  });
}
