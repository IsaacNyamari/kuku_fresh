import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, InlineError } from '@/components/ui';
import { rememberGuestOrder } from '@/storage/guestOrders';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Guests track an order with the order number and the tracking code shown at checkout. */
export default function TrackScreen() {
  const [orderNumber, setOrderNumber] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    if (orderNumber.trim().length < 3 || code.trim().length < 10) {
      setError(t('Enter the order number and tracking code from your checkout confirmation.'));
      return;
    }
    setError(null);
    try {
      await rememberGuestOrder({ orderNumber: orderNumber.trim(), trackingToken: code.trim() });
      router.replace(`/guest-order/${orderNumber.trim()}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not open this order.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Track an order') }} />
      <Text style={styles.body}>{t(t('Signed in? Open your orders from the Account tab instead.'))}</Text>
      <Field label={t(t('Order number'))} input={{ value: orderNumber, onChangeText: setOrderNumber, autoCapitalize: 'characters' }} />
      <Field label={t(t('Tracking code'))} input={{ value: code, onChangeText: setCode, autoCapitalize: 'none' }} />
      <InlineError message={error} />
      <Button label={t(t('Track order'))} onPress={() => void open()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  body: { fontSize: 15, color: colors.charcoal },
});
