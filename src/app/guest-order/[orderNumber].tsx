import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import { guestApi } from '@/api/commerce';
import { Button, Card, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { isOpenPayment, orderStatusLabel, paymentRecordLabel, paymentStatusLabel } from '@/features/orders/labels';
import { formatKes } from '@/format/money';
import { guestTokenFor } from '@/storage/guestOrders';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Guest order view: tracking, timeline and M-Pesa payment, all authorised by the tracking code. */
export default function GuestOrderScreen() {
  const { orderNumber } = useLocalSearchParams<{ orderNumber: string }>();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [reference, setReference] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    void guestTokenFor(orderNumber).then((t) => setToken(t));
  }, [orderNumber]);

  const track = useQuery({
    queryKey: ['guest', 'track', orderNumber, token],
    queryFn: () => guestApi.track(orderNumber, token as string),
    enabled: Boolean(token),
    refetchInterval: 15_000,
  });

  const payment = useQuery({
    queryKey: ['guest', 'payment', orderNumber, reference],
    queryFn: () => guestApi.paymentStatus(orderNumber, token as string, reference as string),
    enabled: Boolean(reference && token),
    refetchInterval: (q) => (isOpenPayment(q.state.data?.status) ? 5_000 : false),
  });

  const start = useMutation({
    mutationFn: () => guestApi.startPayment(orderNumber, token as string, phone.trim()),
    onSuccess: (p) => setReference(p.reference),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not send the M-Pesa prompt.'),
  });

  useEffect(() => {
    if (payment.data?.status === 'successful') {
      void queryClient.invalidateQueries({ queryKey: ['guest', 'track', orderNumber] });
    }
  }, [payment.data?.status, orderNumber, queryClient]);

  if (token === undefined) return <LoadingState />;
  if (!token) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Stack.Screen options={{ title: orderNumber }} />
        <Text style={styles.body}>{t(t('This order is not linked to this device. Use the tracking code from your checkout confirmation.'))}</Text>
      </ScrollView>
    );
  }
  if (track.isPending) return <LoadingState />;
  if (track.isError) return <ErrorState message={track.error.message} onRetry={() => track.refetch()} />;

  const o = track.data;
  const payable = o.status === 'awaiting_payment' && o.amount_due_cents > 0;
  const inFlight = payment.data ? isOpenPayment(payment.data.status) : false;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: o.order_number }} />
      <Card>
        <Text style={styles.status}>{orderStatusLabel(o.status)}</Text>
        <Text style={styles.muted}>Payment: {paymentStatusLabel(o.payment_status)}</Text>
        <Text style={styles.body}>Total {formatKes(o.final_total_cents ?? o.estimated_total_cents)} · Due {formatKes(o.amount_due_cents)}</Text>
      </Card>

      {payable ? (
        <Card>
          <Text style={styles.label}>{t(t('Pay with M-Pesa'))}</Text>
          <TextInput
            accessibilityLabel={t(t('M-Pesa phone number'))}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="07xx xxx xxx"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          {reference && payment.data ? <Text style={styles.body}>{paymentRecordLabel(payment.data.status)}</Text> : null}
          <InlineError message={error} />
          <Button
            label={inFlight ? 'Waiting for M-Pesa…' : 'Send M-Pesa prompt'}
            loading={start.isPending}
            disabled={inFlight || phone.replace(/\D/g, '').length < 9}
            onPress={() => {
              setError(null);
              start.mutate();
            }}
          />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.label}>{t(t('Progress'))}</Text>
        {o.timeline.map((step, i) => (
          <View key={`${step.status}-${i}`} style={styles.step}>
            <View style={styles.dot} />
            <Text style={styles.body}>{orderStatusLabel(step.status)}</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  status: { fontSize: 20, fontWeight: '700', color: colors.forest },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: spacing.sm },
  body: { fontSize: 15, color: colors.charcoal, marginTop: 4 },
  muted: { fontSize: 13, color: colors.muted, marginTop: 2 },
  input: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, fontSize: 16, color: colors.charcoal, backgroundColor: colors.offWhite, marginBottom: spacing.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.forest },
});
