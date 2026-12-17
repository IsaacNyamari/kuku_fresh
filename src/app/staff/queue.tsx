import { useInfiniteQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { staffApi } from '@/api/commerce';
import type { StaffQueue, StaffOrderSummary } from '@/api/types';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { orderStatusLabel } from '@/features/orders/labels';
import { formatKes } from '@/format/money';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const TITLES: Record<StaffQueue, string> = {
  preparation: 'Preparation',
  weighing: 'Weighing',
  payment: 'Awaiting payment',
  dispatch: 'Deliveries',
  collection: 'Pickup collection',
};

export default function StaffQueueScreen() {
  const { queue } = useLocalSearchParams<{ queue: StaffQueue }>();
  const key = (queue ?? 'preparation') as StaffQueue;
  const list = useInfiniteQuery({
    queryKey: ['staff', 'queue', key],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => staffApi.queue(key, pageParam),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });

  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState message={list.error.message} onRetry={() => list.refetch()} />;

  const orders = list.data.pages.flatMap((p) => p.data);

  return (
    <>
      <Stack.Screen options={{ title: t(TITLES[key] ?? 'Queue') }} />
      <FlatList
        contentContainerStyle={styles.list}
        data={orders}
        refreshControl={
          <RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => void list.refetch()} />
        }
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.forest} /> : undefined}
        keyExtractor={(o: StaffOrderSummary) => o.order_number}
        ListEmptyComponent={<EmptyState title={t(t('Nothing waiting'))} body={t(t('New work appears here automatically.'))} />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/staff/order/${item.order_number}`)}
            style={styles.card}
          >
            <View style={styles.row}>
              <Text style={styles.number}>{item.order_number}</Text>
              <Text style={styles.total}>{formatKes(item.final_total_cents ?? item.estimated_total_cents)}</Text>
            </View>
            <Text style={styles.status}>{orderStatusLabel(item.status)}</Text>
            <Text style={styles.muted}>
              {item.fulfilment_method === 'pickup' ? 'Pickup' : 'Delivery'}
              {item.scheduled_date ? ` · ${item.scheduled_date}` : ''}
              {item.scheduled_slot_label ? ` · ${item.scheduled_slot_label}` : ''}
              {item.has_variable_weight ? ' · weigh' : ''}
            </Text>
          </Pressable>
        )}
      />
    </>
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
  status: { fontSize: 14, fontWeight: '600', color: colors.forest },
  muted: { fontSize: 13, color: colors.muted },
});
