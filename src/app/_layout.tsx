import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { queryClient } from '@/api/queryClient';
import { OfflineBanner } from '@/components/OfflineBanner';
import { LoadingState } from '@/components/ui';
import { RealtimeProvider } from '@/realtime/RealtimeProvider';
import { persistOptions } from '@/query/persist';
import { useLocaleStore } from '@/i18n';
import { useSessionStore } from '@/store/session';
import { colors } from '@/theme/colors';
import { t } from '@/i18n';

const client: QueryClient = queryClient;

export default function RootLayout() {
  useLocaleStore((s) => s.locale); // re-render the navigator when the language changes
  const hydrated = useSessionStore((s) => s.hydrated);
  const hydrate = useSessionStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <PersistQueryClientProvider client={client} persistOptions={persistOptions}>
      <StatusBar style="dark" />
      <RealtimeProvider />
      <OfflineBanner />
      {hydrated ? (
        <Stack
          screenOptions={{
            headerTintColor: colors.forest,
            contentStyle: { backgroundColor: colors.offWhite },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="product/[slug]" options={{ title: t('Product') }} />
          <Stack.Screen name="products/[slug]" options={{ title: t('Product') }} />
          <Stack.Screen name="login" options={{ presentation: 'modal', title: t('Sign in') }} />
          <Stack.Screen name="register" options={{ presentation: 'modal', title: t('Create account') }} />
          <Stack.Screen name="checkout" options={{ title: t('Checkout') }} />
          <Stack.Screen name="orders" options={{ headerShown: false }} />
          <Stack.Screen name="addresses" options={{ headerShown: false }} />
          <Stack.Screen name="staff" options={{ headerShown: false }} />
          <Stack.Screen name="business" options={{ title: t('Business account') }} />
          <Stack.Screen name="profile" options={{ title: t('Your details') }} />
          <Stack.Screen name="close-account" options={{ title: t('Close account') }} />
          <Stack.Screen name="change-password" options={{ title: t('Change password') }} />
          <Stack.Screen name="payments" options={{ title: t('Payments') }} />
          <Stack.Screen name="notification-settings" options={{ title: t('Notification settings') }} />
          <Stack.Screen name="notifications" options={{ title: t('Notifications') }} />
          <Stack.Screen name="pages/[slug]" options={{ title: t('Information') }} />
          <Stack.Screen name="contact" options={{ title: t('Contact us') }} />
          <Stack.Screen name="track" options={{ title: t('Track an order') }} />
          <Stack.Screen name="guest-order/[orderNumber]" options={{ title: t('Your order') }} />
          <Stack.Screen name="forgot-password" options={{ presentation: 'modal', title: t('Forgot password') }} />
          <Stack.Screen name="reset-password" options={{ title: t('Reset password') }} />
        </Stack>
      ) : (
        <LoadingState />
      )}
    </PersistQueryClientProvider>
  );
}
