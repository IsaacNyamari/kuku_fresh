import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import type { OrderSummary } from '@/api/types';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { useOrders } from '@/features/orders/hooks';
import { orderStatusLabel } from '@/features/orders/labels';
import { formatKes } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function OrdersScreen() {
  const orders = useOrders();
  const items = orders.data?.pages.flatMap((p) => p.data) ?? [];

  if (orders.isPending) return <LoadingState />;
  if (orders.isError) return <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />;
  if (items.length === 0) {
    return <EmptyState title={t(t('No orders yet'))} body={t(t('Your orders will appear here once you check out.'))} />;
  }

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={items}
      keyExtractor={(o: OrderSummary) => o.order_number}
      onEndReached={() => {
        if (orders.hasNextPage && !orders.isFetchingNextPage) void orders.fetchNextPage();
      }}
      ListFooterComponent={orders.isFetchingNextPage ? <ActivityIndicator color={colors.forest} /> : undefined}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Order ${item.order_number}`}
          onPress={() => router.push(`/orders/${item.order_number}`)}
          style={styles.card}
        >
          <View style={styles.row}>
            <Text style={styles.number}>{item.order_number}</Text>
            <Text style={styles.total}>{formatKes(item.final_total_cents ?? item.estimated_total_cents)}</Text>
          </View>
          <Text style={styles.status}>{orderStatusLabel(item.status)}</Text>
          <Text style={styles.muted}>
            {item.fulfilment_method === 'pickup' ? 'Pickup' : 'Delivery'}
            {item.placed_at ? ` · ${new Date(item.placed_at).toLocaleDateString()}` : ''}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  number: { fontSize: 16, fontWeight: '700', color: colors.charcoal },
  total: { fontSize: 15, fontWeight: '700', color: colors.forest },
  status: { fontSize: 14, color: colors.forest, fontWeight: '600' },
  muted: { fontSize: 13, color: colors.muted },
});
