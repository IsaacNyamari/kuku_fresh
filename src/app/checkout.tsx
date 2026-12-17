import { useQueryClient, useMutation } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import { checkoutApi, type PlaceOrderBody } from '@/api/commerce';
import type { SlotOption } from '@/api/types';
import { Field } from '@/components/Field';
import { Button, Card, EmptyState, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { useCart } from '@/features/cart/hooks';
import {
  useAddresses,
  useCheckoutSummary,
  useDeliverySlots,
  useDeliveryZones,
  usePickupLocations,
  usePickupSlots,
} from '@/features/checkout/hooks';
import { formatKes } from '@/format/money';
import { rememberGuestOrder } from '@/storage/guestOrders';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

type Fulfilment = 'delivery' | 'pickup';
type AddressChoice = number | 'new' | null;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]} ${d} ${MONTHS[m - 1]}`;
}

export default function CheckoutScreen() {
  const token = useSessionStore((s) => s.token);
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();
  const cart = useCart();
  const addresses = useAddresses();

  const [fulfilment, setFulfilment] = useState<Fulfilment>('delivery');
  const [zoneId, setZoneId] = useState<number | null>(null);
  const [addressChoice, setAddressChoice] = useState<AddressChoice>(null);
  const [pickupId, setPickupId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slotLabel, setSlotLabel] = useState<string | null>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [line1, setLine1] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [landmark, setLandmark] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);
  const guest = !token;
  const [instructions, setInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // One key per checkout attempt. Retrying the same attempt reuses it, so the server cannot create two orders.
  const idempotencyKey = useRef(Crypto.randomUUID()).current;

  const zones = useDeliveryZones(fulfilment === 'delivery');
  const zoneSlots = useDeliverySlots(fulfilment === 'delivery' ? zoneId : null);
  const pickups = usePickupLocations(fulfilment === 'pickup');
  const pickupSlots = usePickupSlots(fulfilment === 'pickup' ? pickupId : null);

  const summaryBody = useMemo(() => {
    if (fulfilment === 'pickup') return { fulfilment: 'pickup' as const };
    if (zoneId === null) return null;
    return { fulfilment: 'delivery' as const, delivery_zone_id: zoneId };
  }, [fulfilment, zoneId]);
  const summary = useCheckoutSummary(summaryBody);

  const place = useMutation({
    mutationFn: (body: PlaceOrderBody) => checkoutApi.placeOrder(body, idempotencyKey),
    onSuccess: async (order) => {
      if (guest && order.tracking_token) {
        await rememberGuestOrder({ orderNumber: order.order_number, trackingToken: order.tracking_token });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['addresses'] }),
      ]);
      if (guest) {
        router.replace(`/guest-order/${order.order_number}`);
      } else {
        router.replace(`/orders/${order.order_number}`);
      }
    },
  });

  if (cart.isPending) return <LoadingState />;
  if (cart.isError) return <ErrorState message={cart.error.message} onRetry={() => cart.refetch()} />;
  if (cart.data.lines.length === 0) {
    return <EmptyState title={t(t('Your cart is empty'))} body={t(t('Add some products before checking out.'))} />;
  }

  const availableSlots: SlotOption[] = (fulfilment === 'delivery' ? zoneSlots.data : pickupSlots.data)?.filter(
    (s) => s.available,
  ) ?? [];
  const dates = [...new Set(availableSlots.map((s) => s.date))];
  const slotsForDate = availableSlots.filter((s) => s.date === selectedDate);

  const pickFulfilment = (next: Fulfilment) => {
    setFulfilment(next);
    setSelectedDate(null);
    setSlotLabel(null);
    setFormError(null);
  };

  const submit = () => {
    setFormError(null);
    if (name.trim().length < 2) return setFormError(t('Enter your name.'));
    if (!email.includes('@')) return setFormError(t('Enter a valid email address.'));
    if (phone.replace(/\D/g, '').length < 9) return setFormError(t('Enter a valid M-Pesa phone number.'));
    if (!selectedDate || !slotLabel) return setFormError(t('Choose a date and time slot.'));

    const base = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      coupon_code: cart.data.totals.coupon_code,
      scheduled_date: selectedDate,
      scheduled_slot_label: slotLabel,
      delivery_instructions: instructions.trim() || undefined,
    };

    if (fulfilment === 'pickup') {
      if (pickupId === null) return setFormError(t('Choose a pickup location.'));
      return place.mutate({ ...base, fulfilment: 'pickup', pickup_location_id: pickupId });
    }

    if (zoneId === null) return setFormError(t('Choose a delivery area.'));
    const choice = guest ? 'new' : addressChoice;
    if (choice === null) return setFormError(t('Choose a delivery address.'));

    if (choice === 'new') {
      if (line1.trim().length < 3) return setFormError(t('Enter the street address.'));
      if (area.trim().length < 2) return setFormError(t('Enter your area or estate.'));
      if (city.trim().length < 2) return setFormError(t('Enter your town or city.'));

      return place.mutate({
        ...base,
        fulfilment: 'delivery',
        delivery_zone_id: zoneId,
        address: {
          recipient_name: name.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          area: area.trim(),
          city: city.trim(),
          landmark: landmark.trim() || undefined,
          save: !guest && saveAddress,
        },
      });
    }

    return place.mutate({ ...base, fulfilment: 'delivery', delivery_zone_id: zoneId, address_id: choice });
  };

  const serverError = place.error instanceof ApiError ? place.error : null;
  const totals = summary.data;
  const summaryError = summary.error instanceof ApiError ? summary.error.message : null;

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Section title={t(t('How do you want it?'))}>
        <View style={styles.segment}>
          <SegmentButton label={t(t('Delivery'))} active={fulfilment === 'delivery'} onPress={() => pickFulfilment('delivery')} />
          <SegmentButton label={t(t('Pickup'))} active={fulfilment === 'pickup'} onPress={() => pickFulfilment('pickup')} />
        </View>
      </Section>

      {fulfilment === 'delivery' ? (
        <Section title={t(t('Delivery area'))}>
          {zones.isPending ? <LoadingState /> : zones.isError ? <InlineError message={zones.error.message} /> : null}
          {zones.data?.map((z) => (
            <OptionRow
              key={z.id}
              selected={zoneId === z.id}
              title={z.name}
              subtitle={`Fee ${formatKes(z.fee_cents)}${z.minimum_order_cents > 0 ? ` · minimum order ${formatKes(z.minimum_order_cents)}` : ''}`}
              onPress={() => {
                setZoneId(z.id);
                setSelectedDate(null);
                setSlotLabel(null);
              }}
            />
          ))}

          {zoneId !== null ? (
            <>
              <Text style={styles.subhead}>{t(t('Address'))}</Text>
              {!guest && addresses.data?.map((a) => (
                <OptionRow
                  key={a.id}
                  selected={addressChoice === a.id}
                  title={a.label ?? a.line1}
                  subtitle={`${a.line1}, ${a.area}, ${a.city}`}
                  onPress={() => setAddressChoice(a.id)}
                />
              ))}
              {!guest ? (
                <OptionRow
                  selected={addressChoice === 'new'}
                  title={t(t('Use a new address'))}
                  onPress={() => setAddressChoice('new')}
                />
              ) : null}
              {guest || addressChoice === 'new' ? (
                <View style={styles.form}>
                  <Field label={t(t('Street address'))} input={{ value: line1, onChangeText: setLine1 }} />
                  <Field label={t(t('Area or estate'))} input={{ value: area, onChangeText: setArea }} />
                  <Field label={t(t('Town or city'))} input={{ value: city, onChangeText: setCity }} />
                  <Field label={t(t('Landmark (optional)'))} input={{ value: landmark, onChangeText: setLandmark }} />
                  {!guest ? (
                    <View style={styles.switchRow}>
                      <Text style={styles.body}>{t(t('Save this address for next time'))}</Text>
                      <Switch accessibilityLabel={t(t('Save this address for next time'))} value={saveAddress} onValueChange={setSaveAddress} trackColor={{ true: colors.forest }} />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </>
          ) : null}
        </Section>
      ) : (
        <Section title={t(t('Pickup location'))}>
          {pickups.isPending ? <LoadingState /> : pickups.isError ? <InlineError message={pickups.error.message} /> : null}
          {pickups.data?.map((p) => (
            <OptionRow
              key={p.id}
              selected={pickupId === p.id}
              title={p.name}
              subtitle={[p.address, p.operating_hours].filter(Boolean).join(' · ')}
              onPress={() => {
                setPickupId(p.id);
                setSelectedDate(null);
                setSlotLabel(null);
              }}
            />
          ))}
        </Section>
      )}

      {(fulfilment === 'delivery' ? zoneId !== null : pickupId !== null) ? (
        <Section title={t(t('Date and time'))}>
          {(fulfilment === 'delivery' ? zoneSlots : pickupSlots).isPending ? <LoadingState /> : null}
          {dates.length === 0 && !(fulfilment === 'delivery' ? zoneSlots : pickupSlots).isPending ? (
            <Text style={styles.body}>{t(t('No slots are available right now. Try another option.'))}</Text>
          ) : null}
          <View style={styles.chipWrap}>
            {dates.map((d) => (
              <Chip
                key={d}
                label={formatDay(d)}
                active={selectedDate === d}
                onPress={() => {
                  setSelectedDate(d);
                  setSlotLabel(null);
                }}
              />
            ))}
          </View>
          {selectedDate ? (
            <View style={styles.chipWrap}>
              {slotsForDate.map((s) => (
                <Chip key={s.label} label={s.label} active={slotLabel === s.label} onPress={() => setSlotLabel(s.label)} />
              ))}
            </View>
          ) : null}
        </Section>
      ) : null}

      <Section title={t(t('Your details'))}>
        {guest ? <Text style={styles.body}>{t(t('Checking out as a guest. Keep your order number and tracking code from the confirmation to follow your order.'))}</Text> : null}
        <Field label={t(t('Full name'))} input={{ value: name, onChangeText: setName, autoComplete: 'name' }} />
        <Field
          label={t(t('Email'))}
          input={{ value: email, onChangeText: setEmail, autoCapitalize: 'none', keyboardType: 'email-address' }}
        />
        <Field
          label={t(t('M-Pesa phone'))}
          input={{ value: phone, onChangeText: setPhone, keyboardType: 'phone-pad' }}
        />
        <Field
          label={t(t('Delivery instructions (optional)'))}
          input={{ value: instructions, onChangeText: setInstructions, multiline: true }}
        />
      </Section>

      <Card>
        <Text style={styles.subhead}>{t(t('Order summary'))}</Text>
        {summary.isFetching && !totals ? <LoadingState /> : null}
        {summaryError ? <Text style={styles.warning}>{summaryError}</Text> : null}
        {!summaryBody ? <Text style={styles.body}>{t(t('Choose a delivery area to see delivery fees.'))}</Text> : null}
        {totals ? (
          <>
            <Row label={t(t('Subtotal'))} value={formatKes(totals.subtotal_cents)} />
            {totals.discount_cents > 0 ? <Row label={t(t('Discount'))} value={`-${formatKes(totals.discount_cents)}`} /> : null}
            <Row
              label={t(t('Delivery'))}
              value={
                fulfilment === 'pickup'
                  ? 'Free (pickup)'
                  : totals.delivery_fee_cents === null
                    ? 'Calculated'
                    : formatKes(totals.delivery_fee_cents)
              }
            />
            <View style={styles.divider} />
            <Row label={t(t('Total'))} value={formatKes(totals.estimated_total_cents)} strong />
            {totals.has_variable_weight ? (
              <Text style={styles.hint}>
                Weight-based items are priced after weighing. The final amount may change slightly and you will be asked
                to pay it.
              </Text>
            ) : null}
          </>
        ) : null}
      </Card>

      <InlineError message={formError ?? serverError?.message ?? null} />
      {serverError?.fieldError('scheduled_slot_label') ? (
        <InlineError message={serverError.fieldError('scheduled_slot_label')} />
      ) : null}

      <Button label={t(t('Place order'))} loading={place.isPending} disabled={!totals} onPress={submit} />
      <Text style={styles.hint}>
        {t('You will confirm payment with M-Pesa on the next screen. Orders are not paid until the M-Pesa prompt is approved.')}
      </Text>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </Card>
  );
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.segmentBtn, active && styles.segmentActive]}
    >
      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
    </Pressable>
  );
}

function OptionRow({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Text style={styles.optionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.optionSubtitle}>{subtitle}</Text> : null}
    </Pressable>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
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
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.charcoal, marginBottom: spacing.sm },
  sectionBody: { gap: spacing.sm },
  subhead: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginTop: spacing.sm },
  body: { fontSize: 14, color: colors.charcoal },
  hint: { fontSize: 13, color: colors.muted, marginTop: spacing.sm },
  warning: { color: colors.danger, fontSize: 14 },
  segment: { flexDirection: 'row', gap: spacing.sm },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  segmentActive: { backgroundColor: colors.forest },
  segmentText: { color: colors.forest, fontWeight: '700' },
  segmentTextActive: { color: colors.white },
  option: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.offWhite,
    gap: 2,
  },
  optionSelected: { borderColor: colors.forest, borderWidth: 2, backgroundColor: colors.white },
  optionTitle: { fontSize: 15, fontWeight: '600', color: colors.charcoal },
  optionSubtitle: { fontSize: 13, color: colors.muted },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  chipText: { color: colors.forest, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  form: { gap: spacing.sm, marginTop: spacing.sm },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { color: colors.muted, fontSize: 15 },
  rowValue: { color: colors.charcoal, fontSize: 15 },
  strong: { fontWeight: '700', color: colors.charcoal, fontSize: 16 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
});
