import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, Pressable } from 'react-native';

import { ApiError } from '@/api/client';
import { staffApi } from '@/api/commerce';
import type { StaffOrderDetail, StaffOrderItem } from '@/api/types';
import { Button, Card, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { orderStatusLabel } from '@/features/orders/labels';
import { StaffDocuments } from '@/features/orders/StaffDocuments';
import { formatKes, formatKg } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const ACTION_LABELS: Record<string, string> = {
  start_preparation: 'Start preparing',
  ready: 'Mark ready',
  out_for_delivery: 'Out for delivery',
  delivered: 'Mark delivered',
  failed_delivery: 'Delivery failed',
};

export default function StaffOrderScreen() {
  const { orderNumber } = useLocalSearchParams<{ orderNumber: string }>();
  const queryClient = useQueryClient();
  const detail = useQuery({
    queryKey: ['staff', 'order', orderNumber],
    queryFn: () => staffApi.order(orderNumber),
    enabled: Boolean(orderNumber),
  });

  const [error, setError] = useState<string | null>(null);

  const applied = (updated: StaffOrderDetail) => {
    queryClient.setQueryData(['staff', 'order', orderNumber], updated);
    void queryClient.invalidateQueries({ queryKey: ['staff'] });
    setError(null);
  };

  const run = useMutation({
    mutationFn: (job: () => Promise<StaffOrderDetail>) => job(),
    onSuccess: applied,
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'),
  });

  if (detail.isPending) return <LoadingState />;
  if (detail.isError) return <ErrorState message={detail.error.message} onRetry={() => detail.refetch()} />;

  const o = detail.data;
  const actions = o.available_actions;
  const busy = run.isPending;

  const simpleAction = (action: string) => run.mutate(() => staffApi.fulfilment(orderNumber, action));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: o.order_number }} />

      <StaffDocuments orderNumber={o.order_number} />

      <Card>
        <Text style={styles.status}>{orderStatusLabel(o.status)}</Text>
        <Text style={styles.muted}>
          {o.fulfilment_method === 'pickup' ? 'Pickup' : 'Delivery'} · {o.scheduled_date ?? ''} {o.scheduled_slot_label ?? ''}
        </Text>
        <Text style={styles.body}>{o.customer_name}{o.customer_phone ? ` · ${o.customer_phone}` : ''}</Text>
        {o.delivery_address ? (
          <Text style={styles.body}>
            {[o.delivery_address.line1, o.delivery_address.area, o.delivery_address.city].filter(Boolean).join(', ')}
          </Text>
        ) : null}
        {o.delivery_instructions ? <Text style={styles.body}>Instructions: {o.delivery_instructions}</Text> : null}
        {o.customer_notes ? <Text style={styles.body}>Customer note: {o.customer_notes}</Text> : null}
        {o.pickup_reference ? <Text style={styles.body}>Pickup reference: {o.pickup_reference}</Text> : null}
        <Text style={styles.body}>Amount due: {formatKes(o.amount_due_cents)}</Text>
      </Card>

      <Card>
        <Text style={styles.label}>{t(t('Items'))}</Text>
        {o.items.map((item) => (
          <ItemLine key={item.item_id} item={item} />
        ))}
      </Card>

      <InlineError message={error} />

      {actions.includes('start_preparation') || actions.includes('ready') ? (
        <>
          {actions.includes('start_preparation') ? (
            <Button label={t(ACTION_LABELS.start_preparation)} loading={busy} onPress={() => simpleAction('start_preparation')} />
          ) : null}
          {actions.includes('ready') ? (
            <Button label={o.fulfilment_method === 'pickup' ? 'Ready for collection' : 'Ready for dispatch'} loading={busy} onPress={() => simpleAction('ready')} />
          ) : null}
        </>
      ) : null}

      {actions.includes('record_weights') ? (
        <WeighingForm
          order={o}
          busy={busy}
          onSubmit={(weights, reasons) => run.mutate(() => staffApi.recordWeights(orderNumber, weights, reasons))}
        />
      ) : null}
      {actions.includes('finalize_weights') ? (
        <Button label={t(t('Finalize final amounts'))} loading={busy} onPress={() => run.mutate(() => staffApi.finalizeWeights(orderNumber))} />
      ) : null}

      {actions.includes('assign_rider') ? <RiderPicker orderNumber={orderNumber} onAssigned={applied} /> : null}

      {actions.includes('out_for_delivery') ? (
        <Button label={t(ACTION_LABELS.out_for_delivery)} loading={busy} onPress={() => simpleAction('out_for_delivery')} />
      ) : null}
      {actions.includes('delivered') ? (
        <Button label={t(ACTION_LABELS.delivered)} loading={busy} onPress={() => simpleAction('delivered')} />
      ) : null}
      {actions.includes('failed_delivery') ? (
        <Button label={t(ACTION_LABELS.failed_delivery)} variant="secondary" loading={busy} onPress={() => simpleAction('failed_delivery')} />
      ) : null}

      {actions.includes('collect') ? (
        <CollectForm busy={busy} onSubmit={(body) => run.mutate(() => staffApi.collect(orderNumber, body))} />
      ) : null}

      {actions.length === 0 ? <Text style={styles.muted}>{t(t('No actions are available for this order at its current step.'))}</Text> : null}
    </ScrollView>
  );
}

function ItemLine({ item }: { item: StaffOrderItem }) {
  return (
    <View style={styles.itemRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.body}>{item.product_name}{item.variant_name ? ` · ${item.variant_name}` : ''}</Text>
        <Text style={styles.muted}>
          {item.requested_weight_grams
            ? `Requested ${formatKg(item.requested_weight_grams)}${item.actual_weight_grams ? ` · weighed ${formatKg(item.actual_weight_grams)}` : ''}`
            : `Qty ${item.quantity}`}
        </Text>
      </View>
      <Text style={styles.body}>{formatKes(item.line_cents)}</Text>
    </View>
  );
}

function WeighingForm({
  order,
  busy,
  onSubmit,
}: {
  order: StaffOrderDetail;
  busy: boolean;
  onSubmit: (weights: Record<number, number>, reasons: Record<number, string>) => void;
}) {
  const weighable = order.items.filter((i) => i.requested_weight_grams);
  const [grams, setGrams] = useState<Record<number, string>>(
    Object.fromEntries(weighable.map((i) => [i.item_id, String(i.actual_weight_grams ?? i.requested_weight_grams)])),
  );
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = () => {
    const weights: Record<number, number> = {};
    for (const item of weighable) {
      const value = Number(grams[item.item_id]);
      if (!Number.isInteger(value) || value <= 0) {
        setLocalError('Enter the weighed amount in whole grams for every item.');
        return;
      }
      weights[item.item_id] = value;
    }
    setLocalError(null);
    onSubmit(weights, reasons);
  };

  return (
    <Card>
      <Text style={styles.label}>{t(t('Record actual weights (grams)'))}</Text>
      {weighable.map((item) => (
        <View key={item.item_id} style={{ gap: spacing.xs, marginBottom: spacing.md }}>
          <Text style={styles.body}>
            {item.product_name} · requested {formatKg(item.requested_weight_grams)}
          </Text>
          <TextInput
            accessibilityLabel={`Weighed grams for ${item.product_name}`}
            keyboardType="number-pad"
            value={grams[item.item_id]}
            onChangeText={(v) => setGrams((g) => ({ ...g, [item.item_id]: v }))}
            style={styles.input}
          />
          <TextInput
            accessibilityLabel={`Reason for difference, ${item.product_name} (optional)`}
            placeholder={t(t('Reason if different from request (optional)'))}
            placeholderTextColor={colors.muted}
            value={reasons[item.item_id] ?? ''}
            onChangeText={(v) => setReasons((r) => ({ ...r, [item.item_id]: v }))}
            style={styles.input}
          />
        </View>
      ))}
      <InlineError message={localError} />
      <Button label={t(t('Save weights'))} loading={busy} onPress={submit} />
    </Card>
  );
}

function RiderPicker({ orderNumber, onAssigned }: { orderNumber: string; onAssigned: (o: StaffOrderDetail) => void }) {
  const riders = useQuery({ queryKey: ['staff', 'riders'], queryFn: staffApi.riders });
  const assign = useMutation({
    mutationFn: (riderId: number) => staffApi.assignRider(orderNumber, riderId),
    onSuccess: onAssigned,
  });

  return (
    <Card>
      <Text style={styles.label}>{t(t('Assign a rider'))}</Text>
      {riders.isPending ? <LoadingState /> : null}
      {riders.data?.length === 0 ? <Text style={styles.muted}>{t(t('No active delivery staff.'))}</Text> : null}
      {riders.data?.map((r) => (
        <Pressable
          key={r.id}
          accessibilityRole="button"
          onPress={() => assign.mutate(r.id)}
          style={styles.riderRow}
        >
          <Text style={styles.body}>{r.name}</Text>
        </Pressable>
      ))}
      <InlineError message={assign.error instanceof ApiError ? assign.error.message : null} />
    </Card>
  );
}

function CollectForm({ busy, onSubmit }: { busy: boolean; onSubmit: (body: { collected_by_name: string; phone?: string; identification?: string; notes?: string }) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [identification, setIdentification] = useState('');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = () => {
    if (name.trim().length < 2) {
      setLocalError('Enter the name of the person collecting.');
      return;
    }
    setLocalError(null);
    onSubmit({
      collected_by_name: name.trim(),
      phone: phone.trim() || undefined,
      identification: identification.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Card>
      <Text style={styles.label}>{t(t('Confirm collection'))}</Text>
      <TextInput accessibilityLabel={t(t('Collected by'))} placeholder={t(t('Name of collector'))} placeholderTextColor={colors.muted} value={name} onChangeText={setName} style={styles.input} />
      <TextInput accessibilityLabel={t(t('Collector phone'))} placeholder={t(t('Phone (optional)'))} placeholderTextColor={colors.muted} value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={styles.input} />
      <TextInput accessibilityLabel={t(t('ID number'))} placeholder={t(t('ID number (optional)'))} placeholderTextColor={colors.muted} value={identification} onChangeText={setIdentification} style={styles.input} />
      <TextInput accessibilityLabel={t(t('Notes'))} placeholder={t(t('Notes (optional)'))} placeholderTextColor={colors.muted} value={notes} onChangeText={setNotes} style={styles.input} />
      <InlineError message={localError} />
      <Button label={t(t('Confirm collected'))} loading={busy} onPress={submit} />
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  status: { fontSize: 20, fontWeight: '700', color: colors.forest },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: spacing.sm },
  body: { fontSize: 15, color: colors.charcoal, marginTop: 2 },
  muted: { fontSize: 13, color: colors.muted, marginTop: 2 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.charcoal,
    backgroundColor: colors.offWhite,
    marginBottom: spacing.sm,
  },
  riderRow: { paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
