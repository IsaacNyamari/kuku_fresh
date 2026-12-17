import { deleteSecure, readSecure, writeSecure } from './secureStorage';

const KEY = 'kfz.guest.orders';

/** Tracking tokens for guest orders placed on this device. Stored in the keychain/keystore like other credentials. */
export interface GuestOrderRef {
  orderNumber: string;
  trackingToken: string;
}

export async function listGuestOrders(): Promise<GuestOrderRef[]> {
  const raw = await readSecure(KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as GuestOrderRef[];
  } catch {
    return [];
  }
}

export async function rememberGuestOrder(ref: GuestOrderRef): Promise<void> {
  const current = (await listGuestOrders()).filter((r) => r.orderNumber !== ref.orderNumber);
  await writeSecure(KEY, JSON.stringify([ref, ...current].slice(0, 20)));
}

export async function guestTokenFor(orderNumber: string): Promise<string | null> {
  const found = (await listGuestOrders()).find((r) => r.orderNumber === orderNumber);
  return found?.trackingToken ?? null;
}

export async function forgetGuestOrders(): Promise<void> {
  await deleteSecure(KEY);
}
