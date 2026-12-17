import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';
import { t } from '@/i18n';

export default function AddressesLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: colors.forest, contentStyle: { backgroundColor: colors.offWhite } }}>
      <Stack.Screen name="index" options={{ title: t('Addresses') }} />
      <Stack.Screen name="edit" options={{ title: t('Address'), presentation: 'modal' }} />
    </Stack>
  );
}
