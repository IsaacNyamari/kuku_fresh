import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ProductSummary } from '@/api/types';
import { formatKes, formatKg } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';

export function ProductCard({ product, onPress }: { product: ProductSummary; onPress: () => void }) {
  const isWeight = product.pricing_model === 'weight_based';
  const hasPromo = product.promo_price_cents !== null && product.promo_price_cents < product.base_price_cents;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatKes(product.promo_price_cents ?? product.base_price_cents)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Image
        accessibilityLabel={product.name}
        source={product.image_url ? { uri: product.image_url } : undefined}
        style={styles.image}
        contentFit="cover"
        transition={150}
        recyclingKey={String(product.id)}
      />
      <View style={styles.body}>
        <Text numberOfLines={2} style={styles.name}>
          {product.name}
        </Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatKes(product.promo_price_cents ?? product.base_price_cents)}</Text>
          {hasPromo ? <Text style={styles.strike}>{formatKes(product.base_price_cents)}</Text> : null}
        </View>
        <Text style={styles.unit}>{isWeight ? `per kg · min ${formatKg(product.weight.min_grams)}` : 'per pack'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.9 },
  image: { width: '100%', aspectRatio: 1, backgroundColor: colors.cream },
  body: { padding: spacing.md, gap: 4 },
  name: { fontSize: 15, fontWeight: '600', color: colors.charcoal },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, flexWrap: 'wrap' },
  price: { fontSize: 15, fontWeight: '700', color: colors.forest },
  strike: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  unit: { fontSize: 12, color: colors.muted },
});
