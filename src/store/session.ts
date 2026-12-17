import { Platform } from 'react-native';
import { create } from 'zustand';

import { deleteSecure, readSecure, SECURE_KEYS, writeSecure } from '@/storage/secureStorage';
import type { User } from '@/api/types';

interface SessionState {
  hydrated: boolean;
  token: string | null;
  cartToken: string | null;
  user: User | null;
  hydrate: () => Promise<void>;
  signIn: (token: string, user: User) => Promise<void>;
  setUser: (user: User) => void;
  setCartToken: (cartToken: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const DEVICE_NAME = `${Platform.OS}-app`;

export const useSessionStore = create<SessionState>((set) => ({
  hydrated: false,
  token: null,
  cartToken: null,
  user: null,

  hydrate: async () => {
    const [token, cartToken] = await Promise.all([readSecure(SECURE_KEYS.token), readSecure(SECURE_KEYS.cartToken)]);
    set({ token, cartToken, hydrated: true });
  },

  signIn: async (token, user) => {
    await writeSecure(SECURE_KEYS.token, token);
    set({ token, user });
  },

  setUser: (user) => set({ user }),

  setCartToken: async (cartToken) => {
    await writeSecure(SECURE_KEYS.cartToken, cartToken);
    set({ cartToken });
  },

  signOut: async () => {
    await deleteSecure(SECURE_KEYS.token);
    // Forget the cart credential too so the next guest session starts clean.
    await deleteSecure(SECURE_KEYS.cartToken);
    set({ token: null, user: null, cartToken: null });
  },
}));
