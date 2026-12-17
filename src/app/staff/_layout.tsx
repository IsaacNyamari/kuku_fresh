import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';
import { t } from '@/i18n';

export default function StaffLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: colors.forest, contentStyle: { backgroundColor: colors.offWhite } }}>
      <Stack.Screen name="index" options={{ title: t('Staff') }} />
      <Stack.Screen name="queue" options={{ title: t('Queue') }} />
      <Stack.Screen name="stock" options={{ title: t('Low stock') }} />
      <Stack.Screen name="receive" options={{ title: t('Receive goods') }} />
      <Stack.Screen name="purchasing" options={{ title: t('Purchasing') }} />
      <Stack.Screen name="reports" options={{ title: t('Reports') }} />
      <Stack.Screen name="adjust/[variantId]" options={{ title: t('Adjust stock') }} />
      <Stack.Screen name="movements" options={{ title: t('Movements') }} />
      <Stack.Screen name="order/[orderNumber]" options={{ title: t('Order') }} />
    </Stack>
  );
}
