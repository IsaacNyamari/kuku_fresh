import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorState, InlineError, LoadingState, Button, Card } from '@/components/ui';
import { useAddToCart } from '@/features/cart/hooks';
import { ReviewsSection } from '@/features/reviews/ReviewsSection';
import { useProduct } from '@/features/catalogue/hooks';
import { formatKes, formatKg } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function ProductScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const product = useProduct(slug);
  const addToCart = useAddToCart();

  const [variantId, setVariantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [grams, setGrams] = useState<number | null>(null);
  const [added, setAdded] = useState(false);

  if (product.isPending) return <LoadingState />;
  if (product.isError) return <ErrorState message={product.error.message} onRetry={() => product.refetch()} />;

  const p = product.data;
  const isWeight = p.pricing_model === 'weight_based';
  const selectedVariant = variantId ?? p.variants[0]?.id ?? null;
  const minGrams = p.weight.min_grams ?? 1000;
  const maxGrams = p.weight.max_grams ?? 20000;
  const stepGrams = Math.max(1, p.weight.step_grams ?? 500);
  const currentGrams = grams ?? minGrams;
  const hasPromo = p.promo_price_cents !== null && p.promo_price_cents < p.base_price_cents;

  const submit = () => {
    if (selectedVariant === null) return;
    setAdded(false);
    addToCart.mutate(
      isWeight
        ? { product_variant_id: selectedVariant, quantity: 1, requested_weight_grams: currentGrams }
        : { product_variant_id: selectedVariant, quantity },
      { onSuccess: () => setAdded(true) },
    );
  };

  const error = addToCart.error instanceof ApiError ? addToCart.error : null;

  return (
    <>
      <Stack.Screen options={{ title: p.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          accessibilityLabel={p.name}
          source={p.image_url ? { uri: p.image_url } : undefined}
          style={styles.image}
          contentFit="cover"
          transition={150}
        />

        <View style={styles.header}>
          {p.category ? <Text style={styles.category}>{p.category.name}</Text> : null}
          <Text style={styles.name}>{p.name}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatKes(p.promo_price_cents ?? p.base_price_cents)}</Text>
            {hasPromo ? <Text style={styles.strike}>{formatKes(p.base_price_cents)}</Text> : null}
            <Text style={styles.unit}>{isWeight ? 'per kg' : 'per pack'}</Text>
          </View>
        </View>

        {p.description ? (
          <Card>
            <Text style={styles.body}>{p.description}</Text>
          </Card>
        ) : null}

        {p.variants.length > 1 ? (
          <Card>
            <Text style={styles.label}>{t(t('Option'))}</Text>
            <View style={styles.optionRow}>
              {p.variants.map((v) => (
                <Pressable
                  key={v.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: v.id === selectedVariant }}
                  onPress={() => setVariantId(v.id)}
                  style={[styles.option, v.id === selectedVariant && styles.optionActive]}
                >
                  <Text style={[styles.optionText, v.id === selectedVariant && styles.optionTextActive]}>{v.name}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        ) : null}

        <Card>
          {isWeight ? (
            <>
              <Text style={styles.label}>{t(t('Weight'))}</Text>
              <Stepper
                value={formatKg(currentGrams)}
                onMinus={() => setGrams(Math.max(minGrams, currentGrams - stepGrams))}
                onPlus={() => setGrams(Math.min(maxGrams, currentGrams + stepGrams))}
                minusDisabled={currentGrams <= minGrams}
                plusDisabled={currentGrams >= maxGrams}
              />
              <Text style={styles.hint}>
                Minimum {formatKg(minGrams)}. The final amount is confirmed after our team weighs your order, and may
                change slightly.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.label}>{t(t('Quantity'))}</Text>
              <Stepper
                value={String(quantity)}
                onMinus={() => setQuantity((q) => Math.max(1, q - 1))}
                onPlus={() => setQuantity((q) => Math.min(999, q + 1))}
                minusDisabled={quantity <= 1}
                plusDisabled={quantity >= 999}
              />
            </>
          )}
        </Card>

        <InlineError message={error?.message} />
        {added ? <Text style={styles.success}>{t(t('Added to your cart.'))}</Text> : null}

        <Button
          label={t(t('Add to cart'))}
          loading={addToCart.isPending}
          disabled={selectedVariant === null}
          onPress={submit}
        />
        {added ? <Button label={t(t('View cart'))} variant="secondary" onPress={() => router.navigate('/cart')} /> : null}

        <ReviewsSection slug={slug} />

        {p.storage_instructions ? (
          <Card>
            <Text style={styles.label}>{t(t('Storage'))}</Text>
            <Text style={styles.body}>{p.storage_instructions}</Text>
          </Card>
        ) : null}
        {p.preparation_suggestions ? (
          <Card>
            <Text style={styles.label}>{t(t('Preparation'))}</Text>
            <Text style={styles.body}>{p.preparation_suggestions}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </>
  );
}

function Stepper({
  value,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
}: {
  value: string;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled: boolean;
  plusDisabled: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(t('Decrease'))}
        disabled={minusDisabled}
        onPress={onMinus}
        style={[styles.stepBtn, minusDisabled && styles.stepDisabled]}
      >
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(t('Increase'))}
        disabled={plusDisabled}
        onPress={onPlus}
        style={[styles.stepBtn, plusDisabled && styles.stepDisabled]}
      >
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  image: { width: '100%', aspectRatio: 1.2, borderRadius: radius.lg, backgroundColor: colors.cream },
  header: { gap: spacing.xs },
  category: { color: colors.gold, fontWeight: '700', textTransform: 'uppercase', fontSize: 12 },
  name: { fontSize: 24, fontWeight: '700', color: colors.charcoal },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, flexWrap: 'wrap' },
  price: { fontSize: 20, fontWeight: '700', color: colors.forest },
  strike: { color: colors.muted, textDecorationLine: 'line-through' },
  unit: { color: colors.muted },
  body: { fontSize: 15, lineHeight: 22, color: colors.charcoal },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: spacing.sm, textTransform: 'uppercase' },
  hint: { marginTop: spacing.sm, fontSize: 13, color: colors.muted },
  success: { color: colors.success, fontWeight: '600', textAlign: 'center' },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  optionText: { color: colors.forest, fontWeight: '600' },
  optionTextActive: { color: colors.white },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.4 },
  stepText: { color: colors.white, fontSize: 24, fontWeight: '700' },
  stepValue: { fontSize: 20, fontWeight: '700', color: colors.charcoal },
});
