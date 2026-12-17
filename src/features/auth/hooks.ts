import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authApi } from '@/api/endpoints';
import { unregisterPush } from '@/notifications/push';
import { useSessionStore } from '@/store/session';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: async ({ token, user }) => {
      await useSessionStore.getState().signIn(token, user);
      // The server merged the guest cart into the account cart; refresh it.
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: async ({ token, user }) => {
      await useSessionStore.getState().signIn(token, user);
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await unregisterPush().catch(() => undefined);
        await authApi.logout();
      } finally {
        // Clear locally even if the server call fails (e.g. the token was already revoked).
        await useSessionStore.getState().signOut();
      }
    },
    onSettled: () => {
      queryClient.clear();
    },
  });
}
