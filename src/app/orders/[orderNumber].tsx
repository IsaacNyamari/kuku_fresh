import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import { Button, Card, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { InvoiceButton } from '@/features/orders/InvoiceButton';
import { useCancelOrder, useOrder, useOrderTracking, usePayment, useReorder, useStartPayment } from '@/features/orders/hooks';
import { isOpenPayment, isTerminalOrder, orderStatusLabel, paymentRecordLabel, paymentStatusLabel } from '@/features/orders/labels';
import { formatKes, formatKg } from '@/format/money';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const CANCELLABLE = ['pending', 'awaiting_payment'];

export default function OrderDetailScreen() {
  const { orderNumber } = useLocalSearchParams<{ orderNumber: string }>();
  const order = useOrder(orderNumber);
  const tracking = useOrderTracking(orderNumber);
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState(user?.phone ?? '');
  const [paymentRef, setPaymentRef] = useState<string | null>(null);
  const payment = usePayment(paymentRef);
  const startPayment = useStartPayment(orderNumber);
  const cancel = useCancelOrder(orderNumber);
  const reorder = useReorder(orderNumber);

  // When M-Pesa confirms the payment, refresh the order so the paid amounts update.
  const paymentStatus = payment.data?.status;
  useEffect(() => {
    if (paymentStatus === 'successful') {
      void queryClient.invalidateQueries({ queryKey: ['orders', 'detail', orderNumber] });
    }
  }, [paymentStatus, orderNumber, queryClient]);

  if (order.isPending) return <LoadingState />;
  if (order.isError) return <ErrorState message={order.error.message} onRetry={() => order.refetch()} />;

  const o = order.data;
  const isPickup = o.fulfilment_method === 'pickup';
  const payable = o.status === 'awaiting_payment' && o.amount_due_cents > 0;
  const paymentInFlight = payment.data ? isOpenPayment(payment.data.status) : false;
  const startError = startPayment.error instanceof ApiError ? startPayment.error.message : null;
  const cancelError = cancel.error instanceof ApiError ? cancel.error.message : null;
  const reorderError = reorder.error instanceof ApiError ? reorder.error.message : null;

  const confirmCancel = () => {
    Alert.alert(t('Cancel this order?'), 'This cannot be undone.', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => cancel.mutate() },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: o.order_number }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <Text style={styles.status}>{orderStatusLabel(o.status)}</Text>
          <Text style={styles.muted}>
            {isPickup ? 'Pickup' : 'Delivery'} · Payment: {paymentStatusLabel(o.payment_status)}
          </Text>
          {o.pickup_reference ? <Text style={styles.body}>Pickup reference: {o.pickup_reference}</Text> : null}
        </Card>

        <Card>
          <Row label={t(t('Subtotal'))} value={formatKes(o.subtotal_cents)} />
          {o.discount_cents > 0 ? <Row label={t(t('Discount'))} value={`-${formatKes(o.discount_cents)}`} /> : null}
          {o.delivery_fee_cents !== null ? <Row label={t(t('Delivery'))} value={formatKes(o.delivery_fee_cents)} /> : null}
          <View style={styles.divider} />
          <Row label={o.final_total_cents !== null ? 'Final total' : 'Estimated total'} value={formatKes(o.final_total_cents ?? o.estimated_total_cents)} strong />
          <Row label={t(t('Paid'))} value={formatKes(o.amount_paid_cents)} />
          <Row label={t(t('Due'))} value={formatKes(o.amount_due_cents)} />
          {o.has_variable_weight && o.final_total_cents === null ? (
            <Text style={styles.hint}>{t(t('Weight-based items are priced after weighing. The final amount may change.'))}</Text>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.label}>{t(t('Items'))}</Text>
          {o.items.map((item, index) => (
            <View key={index} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>{item.product_name}</Text>
                {item.variant_name ? <Text style={styles.muted}>{item.variant_name}</Text> : null}
                {item.requested_weight_grams ? (
                  <Text style={styles.muted}>
                    Requested {formatKg(item.requested_weight_grams)}
                    {item.actual_weight_grams ? ` · weighed ${formatKg(item.actual_weight_grams)}` : ''}
                  </Text>
                ) : (
                  <Text style={styles.muted}>Qty {item.quantity}</Text>
                )}
              </View>
              <Text style={styles.body}>{formatKes(item.line_cents)}</Text>
            </View>
          ))}
        </Card>

        {payable ? (
          <Card>
            <Text style={styles.label}>{t(t('Pay with M-Pesa'))}</Text>
            <Text style={styles.body}>Amount due: {formatKes(o.amount_due_cents)}</Text>
            <TextInput
              accessibilityLabel={t(t('M-Pesa phone number'))}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="07xx xxx xxx"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <InlineError message={startError} />
            {paymentRef && payment.data ? (
              <Text style={styles.body}>{paymentRecordLabel(payment.data.status)}</Text>
            ) : null}
            {paymentInFlight ? (
              <Text style={styles.hint}>{t(t('Enter your M-Pesa PIN on your phone. We will update this screen automatically.'))}</Text>
            ) : null}
            <Button
              label={paymentInFlight ? 'Waiting for M-Pesa…' : 'Send M-Pesa prompt'}
              loading={startPayment.isPending}
              disabled={paymentInFlight || phone.replace(/\D/g, '').length < 9}
              onPress={() =>
                startPayment.mutate(phone.trim(), {
                  onSuccess: (record) => setPaymentRef(record.reference),
                })
              }
            />
          </Card>
        ) : null}

        <Card>
          <Text style={styles.label}>{t(t('Progress'))}</Text>
          {tracking.isPending ? <LoadingState /> : null}
          {tracking.data?.timeline.map((step, index) => (
            <View key={`${step.status}-${index}`} style={styles.timelineRow}>
              <View style={styles.dot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>{orderStatusLabel(step.status)}</Text>
                {step.at ? <Text style={styles.muted}>{new Date(step.at).toLocaleString()}</Text> : null}
              </View>
            </View>
          ))}
        </Card>

        <InlineError message={cancelError ?? reorderError} />
        {reorder.isSuccess ? (
          <Text style={styles.success}>
            {reorder.data.added} item(s) added to your cart{reorder.data.skipped ? `, ${reorder.data.skipped} no longer available` : ''}.
          </Text>
        ) : null}

        {isTerminalOrder(o.status) ? (
          <Button
            label={t(t('Order these again'))}
            variant="secondary"
            loading={reorder.isPending}
            onPress={() => reorder.mutate(undefined, { onSuccess: (r) => r.added > 0 && router.navigate('/cart') })}
          />
        ) : null}
        <InvoiceButton orderNumber={o.order_number} />

        {CANCELLABLE.includes(o.status) ? (
          <Button label={t(t('Cancel order'))} variant="secondary" loading={cancel.isPending} onPress={confirmCancel} />
        ) : null}
      </ScrollView>
    </>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  status: { fontSize: 20, fontWeight: '700', color: colors.forest },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: spacing.sm },
  body: { fontSize: 15, color: colors.charcoal },
  muted: { fontSize: 13, color: colors.muted },
  hint: { fontSize: 13, color: colors.muted, marginTop: spacing.sm },
  success: { color: colors.success, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  rowLabel: { color: colors.muted, fontSize: 15 },
  rowValue: { color: colors.charcoal, fontSize: 15 },
  strong: { fontWeight: '700', color: colors.charcoal, fontSize: 16 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.charcoal,
    backgroundColor: colors.offWhite,
    marginVertical: spacing.sm,
  },
  timelineRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.forest, marginTop: 6 },
});
