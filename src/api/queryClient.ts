import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // Never retry client errors (validation, auth, not found). Retry network/server failures once.
        const status = (error as { status?: number }).status ?? 0;
        if (status >= 400 && status < 500) return false;
        return failureCount < 1;
      },
    },
    // Mutations (cart edits, login, orders) are never retried automatically.
    mutations: { retry: false },
  },
});
