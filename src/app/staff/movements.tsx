import { useInfiniteQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { type MovementRow, stockApi } from '@/api/commerce';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const TYPE_LABELS: Record<string, string> = {
  receipt: 'Received',
  adjustment: 'Adjustment',
  waste: 'Waste',
  sale: 'Sold',
  reservation: 'Reserved',
  release: 'Released',
  consumption: 'Used',
};

export default function MovementsScreen() {
  const { variant } = useLocalSearchParams<{ variant?: string }>();
  const variantId = variant ? Number(variant) : undefined;

  const list = useInfiniteQuery({
    queryKey: ['staff', 'movements', variantId ?? 'all'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => stockApi.movements(pageParam, variantId),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });

  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState message={list.error.message} onRetry={() => list.refetch()} />;

  const rows = list.data.pages.flatMap((p) => p.data);

  return (
    <>
      <Stack.Screen options={{ title: t('Movements') }} />
      <FlatList
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(m: MovementRow) => String(m.id)}
        ListEmptyComponent={<EmptyState title={t(t('No movements yet'))} />}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.forest} /> : undefined}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.title}>
              {t(TYPE_LABELS[item.type ?? ''] ?? item.type ?? 'Movement')} · {item.quantity > 0 ? `+${item.quantity}` : item.quantity}
            </Text>
            <Text style={styles.muted}>
              On hand after: {item.on_hand_after}
              {item.reason ? ` · ${item.reason}` : ''}
            </Text>
            <Text style={styles.muted}>
              {item.user_name ?? 'System'}
              {item.created_at ? ` · ${new Date(item.created_at).toLocaleString()}` : ''}
            </Text>
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.sm },
  row: { backgroundColor: colors.white, borderRadius: 12, padding: spacing.md, gap: 2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  title: { fontSize: 15, fontWeight: '700', color: colors.charcoal },
  muted: { fontSize: 13, color: colors.muted },
});
