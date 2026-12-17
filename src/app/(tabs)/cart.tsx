import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import type { CartLine } from '@/api/types';
import { Button, Card, EmptyState, ErrorState, InlineError, LoadingState } from '@/components/ui';
import {
  useApplyCoupon,
  useCart,
  useRemoveCartItem,
  useRemoveCoupon,
  useUpdateCartItem,
} from '@/features/cart/hooks';
import { formatKes, formatKg } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function CartScreen() {
  const cart = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const applyCoupon = useApplyCoupon();
  const removeCoupon = useRemoveCoupon();
  const [couponInput, setCouponInput] = useState('');

  if (cart.isPending) return <LoadingState />;
  if (cart.isError) return <ErrorState message={cart.error.message} onRetry={() => cart.refetch()} />;

  const { lines, totals } = cart.data;
  const mutationError =
    (updateItem.error ?? removeItem.error ?? applyCoupon.error ?? removeCoupon.error) as ApiError | null;

  if (lines.length === 0) {
    return (
      <EmptyState
        title={t(t('Your cart is empty'))}
        body={t(t('Browse the shop and add something fresh.'))}
      />
    );
  }

  const changeQuantity = (line: CartLine, delta: number) => {
    if (line.is_variable_weight) {
      const step = line.weight_step_grams ?? 500;
      const next = (line.requested_weight_grams ?? 0) + delta * step;
      const min = line.weight_min_grams ?? step;
      const max = line.weight_max_grams ?? Number.MAX_SAFE_INTEGER;
      if (next < min || next > max) return;
      updateItem.mutate({ itemId: line.item_id, requested_weight_grams: next });
    } else {
      const next = line.quantity + delta;
      if (next < 1 || next > 999) return;
      updateItem.mutate({ itemId: line.item_id, quantity: next });
    }
  };

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={lines}
      keyExtractor={(line) => String(line.item_id)}
      ListHeaderComponent={<Text style={styles.title}>{t(t('Cart'))}</Text>}
      renderItem={({ item }) => (
        <Card>
          <View style={styles.lineRow}>
            <Image accessibilityLabel={item.product_name} source={item.image_url ? { uri: item.image_url } : undefined} style={styles.thumb} contentFit="cover" />
            <View style={styles.lineBody}>
              <Text style={styles.lineName}>{item.product_name}</Text>
              {item.variant_name ? <Text style={styles.muted}>{item.variant_name}</Text> : null}
              <Text style={styles.muted}>
                {item.is_variable_weight
                  ? `${formatKes(item.unit_price_cents)} per kg`
                  : `${formatKes(item.unit_price_cents)} each`}
              </Text>
              <Text style={styles.lineTotal}>{formatKes(item.estimated_line_cents)}</Text>
              {item.is_variable_weight ? (
                <Text style={styles.hint}>{t(t('Estimate. Final amount is set after weighing.'))}</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.lineActions}>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(t('Decrease quantity'))}
                onPress={() => changeQuantity(item, -1)}
                style={styles.stepBtn}
              >
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.stepValue}>
                {item.is_variable_weight ? formatKg(item.requested_weight_grams) : String(item.quantity)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(t('Increase quantity'))}
                onPress={() => changeQuantity(item, 1)}
                style={styles.stepBtn}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.product_name}`}
              onPress={() => removeItem.mutate(item.item_id)}
            >
              <Text style={styles.remove}>{t(t('Remove'))}</Text>
            </Pressable>
          </View>
        </Card>
      )}
      ListFooterComponent={
        <View style={styles.footer}>
          <Card>
            <Text style={styles.label}>{t(t('Coupon'))}</Text>
            <View style={styles.couponRow}>
              <TextInput
                accessibilityLabel={t(t('Coupon code'))}
                autoCapitalize="characters"
                autoCorrect={false}
                value={couponInput}
                onChangeText={setCouponInput}
                placeholder={t(t('Enter code'))}
                placeholderTextColor={colors.muted}
                style={styles.couponInput}
              />
              <Button
                label={t(t('Apply'))}
                loading={applyCoupon.isPending}
                disabled={!couponInput.trim()}
                onPress={() =>
                  applyCoupon.mutate(couponInput.trim(), { onSuccess: () => setCouponInput('') })
                }
              />
            </View>
            {totals.coupon_code ? (
              <Pressable onPress={() => removeCoupon.mutate()} accessibilityRole="button">
                <Text style={styles.remove}>Remove {totals.coupon_code}</Text>
              </Pressable>
            ) : null}
            {totals.coupon_error ? <Text style={styles.muted}>{totals.coupon_error}</Text> : null}
          </Card>

          <Card>
            <Row label={t(t('Subtotal'))} value={formatKes(totals.subtotal_cents)} />
            {totals.discount_cents > 0 ? (
              <Row label={t(t('Discount'))} value={`-${formatKes(totals.discount_cents)}`} />
            ) : null}
            <Row
              label={t(t('Delivery'))}
              value={
                totals.delivery_fee_cents === null
                  ? 'Chosen at checkout'
                  : formatKes(totals.delivery_fee_cents)
              }
            />
            <View style={styles.totalDivider} />
            <Row label={t(t('Estimated total'))} value={formatKes(totals.estimated_total_cents)} strong />
            {totals.has_variable_weight ? (
              <Text style={styles.hint}>
                {t('This order includes weight-based items. The final amount is confirmed after weighing and may change.')}
              </Text>
            ) : null}
          </Card>

          <InlineError message={mutationError?.message} />
          <Button label={t(t('Checkout'))} onPress={() => router.push('/checkout')} />
        </View>
      }
    />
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
  title: { fontSize: 22, fontWeight: '700', color: colors.charcoal, marginBottom: spacing.sm },
  lineRow: { flexDirection: 'row', gap: spacing.md },
  thumb: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.cream },
  lineBody: { flex: 1, gap: 2 },
  lineName: { fontSize: 16, fontWeight: '600', color: colors.charcoal },
  lineTotal: { fontSize: 15, fontWeight: '700', color: colors.forest, marginTop: 2 },
  lineActions: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { color: colors.white, fontSize: 20, fontWeight: '700' },
  stepValue: { minWidth: 64, textAlign: 'center', fontSize: 16, fontWeight: '600', color: colors.charcoal },
  remove: { color: colors.danger, fontWeight: '600' },
  footer: { gap: spacing.md, marginTop: spacing.md },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: spacing.sm, textTransform: 'uppercase' },
  couponRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  couponInput: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.charcoal,
    backgroundColor: colors.offWhite,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { color: colors.muted, fontSize: 15 },
  rowValue: { color: colors.charcoal, fontSize: 15 },
  strong: { fontWeight: '700', color: colors.charcoal, fontSize: 16 },
  totalDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
  muted: { color: colors.muted, fontSize: 13 },
  hint: { marginTop: spacing.sm, fontSize: 13, color: colors.muted },
});
