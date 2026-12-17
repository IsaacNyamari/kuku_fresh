import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { inboxApi } from '@/api/commerce';
import type { InboxItem } from '@/api/types';
import { Button, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function NotificationsScreen() {
  const queryClient = useQueryClient();
  const inbox = useInfiniteQuery({
    queryKey: ['inbox'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => inboxApi.list(pageParam),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['inbox'] });
    void queryClient.invalidateQueries({ queryKey: ['inbox-unread'] });
  };

  if (inbox.isPending) return <LoadingState />;
  if (inbox.isError) return <ErrorState message={inbox.error.message} onRetry={() => inbox.refetch()} />;

  const items = inbox.data.pages.flatMap((p) => p.data);

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={items}
      keyExtractor={(n: InboxItem) => n.id}
      ListHeaderComponent={
        <Button
          label={t(t('Mark all as read'))}
          variant="secondary"
          onPress={() => void inboxApi.markAllRead().then(refreshAll)}
        />
      }
      ListEmptyComponent={<EmptyState title={t(t('No notifications'))} body={t(t('Order updates appear here.'))} />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (!item.read_at) void inboxApi.markRead(item.id).then(refreshAll);
            if (item.order_id) router.push('/orders');
          }}
          style={[styles.card, !item.read_at && styles.unread]}
        >
          <Text style={styles.title}>{item.title ?? 'Update'}</Text>
          {item.message ? <Text style={styles.body}>{item.message}</Text> : null}
          {item.created_at ? <Text style={styles.muted}>{new Date(item.created_at).toLocaleString()}</Text> : null}
        </Pressable>
      )}
      onEndReached={() => {
        if (inbox.hasNextPage && !inbox.isFetchingNextPage) void inbox.fetchNextPage();
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.sm },
  card: { backgroundColor: colors.white, borderRadius: 12, padding: spacing.md, gap: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  unread: { borderLeftWidth: 4, borderLeftColor: colors.gold },
  title: { fontSize: 15, fontWeight: '700', color: colors.charcoal },
  body: { fontSize: 14, color: colors.charcoal },
  muted: { fontSize: 12, color: colors.muted },
});
