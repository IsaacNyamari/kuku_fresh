import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';
import { t } from '@/i18n';

export default function OrdersLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: colors.forest, contentStyle: { backgroundColor: colors.offWhite } }}>
      <Stack.Screen name="index" options={{ title: t('My orders') }} />
      <Stack.Screen name="[orderNumber]" options={{ title: t('Order') }} />
    </Stack>
  );
}
