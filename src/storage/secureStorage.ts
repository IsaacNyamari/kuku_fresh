import * as SecureStore from 'expo-secure-store';

/** Sanctum tokens and guest cart tokens are credentials, so they only go to the device keychain/keystore. */
export const SECURE_KEYS = {
  token: 'kfz.auth.token',
  cartToken: 'kfz.cart.token',
} as const;

export async function readSecure(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export async function writeSecure(key: string, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value);
}

export async function deleteSecure(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(key);
}
