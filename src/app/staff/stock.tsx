import { useInfiniteQuery } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { type InventoryRow, stockApi } from '@/api/commerce';
import { Button, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { formatKes } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Stock on hand with valuation. Tap a line to adjust it or see its movements. */
export default function StockScreen() {
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const stock = useInfiniteQuery({
    queryKey: ['staff', 'stock', search, lowOnly],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => stockApi.list(pageParam, search.trim(), lowOnly),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });

  const rows = stock.data?.pages.flatMap((p) => p.data) ?? [];
  const totalValue = stock.data?.pages[0]?.total_valuation_cents;

  return (
    <>
      <Stack.Screen options={{ title: t('Stock') }} />
      <FlatList
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(r: InventoryRow) => String(r.variant_id)}
        ListHeaderComponent={
          <View style={styles.header}>
            <Button label={t(t('Receive goods'))} onPress={() => router.push('/staff/receive')} />
            <Button label={t(t('Movement history'))} variant="secondary" onPress={() => router.push('/staff/movements')} />
            <TextInput
              accessibilityLabel={t(t('Search stock by product, variant or SKU'))}
              placeholder={t(t('Search product, variant or SKU'))}
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              style={styles.search}
            />
            <View style={styles.switchRow}>
              <Text style={styles.label}>{t(t('Low stock only'))}</Text>
              <Switch
                accessibilityLabel={t(t('Show low stock only'))}
                value={lowOnly}
                onValueChange={setLowOnly}
                trackColor={{ true: colors.forest }}
              />
            </View>
            {totalValue !== undefined ? (
              <Card>
                <Text style={styles.label}>{t(t('Stock value at cost'))}</Text>
                <Text style={styles.total}>{formatKes(totalValue)}</Text>
              </Card>
            ) : null}
            {stock.isPending ? <LoadingState /> : null}
            {stock.isError ? <ErrorState message={stock.error.message} onRetry={() => stock.refetch()} /> : null}
          </View>
        }
        ListEmptyComponent={
          stock.isSuccess ? <EmptyState title={t(t('No stock lines'))} body={t(t('Nothing matches this search.'))} /> : undefined
        }
        ListFooterComponent={stock.isFetchingNextPage ? <ActivityIndicator color={colors.forest} /> : undefined}
        onEndReached={() => {
          if (stock.hasNextPage && !stock.isFetchingNextPage) void stock.fetchNextPage();
        }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.product_name ?? ''} ${item.variant_name ?? ''}, ${item.available} available${item.low ? ', low stock' : ''}`}
            onPress={() => router.push(`/staff/adjust/${item.variant_id}`)}
            style={[styles.row, item.low && styles.lowRow]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {item.product_name}
                {item.variant_name ? ` · ${item.variant_name}` : ''}
              </Text>
              <Text style={styles.muted}>
                {item.sku ? `SKU ${item.sku} · ` : ''}On hand {item.on_hand} · Reserved {item.reserved} · Available {item.available}
              </Text>
              {item.low ? <Text style={styles.warn}>Low stock (threshold {item.low_stock_threshold})</Text> : null}
            </View>
            <Text style={styles.value}>{formatKes(item.valuation_cents)}</Text>
          </Pressable>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.sm },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  search: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, fontSize: 16, color: colors.charcoal, backgroundColor: colors.white },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  total: { fontSize: 20, fontWeight: '700', color: colors.forest },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, padding: spacing.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  lowRow: { borderLeftWidth: 4, borderLeftColor: colors.gold },
  name: { fontSize: 15, fontWeight: '600', color: colors.charcoal },
  muted: { fontSize: 13, color: colors.muted, marginTop: 2 },
  warn: { fontSize: 13, fontWeight: '700', color: colors.danger, marginTop: 2 },
  value: { fontSize: 14, fontWeight: '700', color: colors.forest },
});
