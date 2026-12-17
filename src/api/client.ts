import axios, { type AxiosError } from 'axios';

import { API_URL } from '@/config/env';
import { useSessionStore } from '@/store/session';

export class ApiError extends Error {
  readonly status: number;
  readonly errors: Record<string, string[]>;

  constructor(message: string, status: number, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  /** First validation message for a field, if the backend returned one. */
  fieldError(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const { token, cartToken } = useSessionStore.getState();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (cartToken) {
    config.headers['X-Cart-Token'] = cartToken;
  }

  return config;
});

api.interceptors.response.use(
  (response) => {
    // Guest carts are created server-side; keep the token the server hands back.
    const returnedCartToken = response.data?.cart_token;
    if (typeof returnedCartToken === 'string' && returnedCartToken !== useSessionStore.getState().cartToken) {
      void useSessionStore.getState().setCartToken(returnedCartToken);
    }

    return response;
  },
  (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;

    if (status === 401 && useSessionStore.getState().token) {
      // Expired or revoked token: drop the session so the UI returns to signed-out state.
      void useSessionStore.getState().signOut();
    }

    throw new ApiError(friendlyMessage(status, body?.message), status, body?.errors ?? {});
  },
);

function friendlyMessage(status: number, backendMessage?: string): string {
  if (status === 0) return 'No connection. Check your network and try again.';
  if (status === 401) return 'Your session has ended. Please sign in again.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'That item could not be found.';
  if (status === 409) return backendMessage ?? 'This conflicts with a recent change. Refresh and try again.';
  if (status === 422) return backendMessage ?? 'Please check the highlighted fields.';
  if (status === 429) return 'Too many requests. Please wait a moment.';
  if (status >= 500) return 'Something went wrong on our side. Please try again shortly.';

  return backendMessage ?? 'Something went wrong. Please try again.';
}
