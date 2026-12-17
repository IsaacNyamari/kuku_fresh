import { useInfiniteQuery } from '@tanstack/react-query';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { accountApi } from '@/api/commerce';
import type { PaymentHistoryItem } from '@/api/types';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { paymentRecordLabel } from '@/features/orders/labels';
import { formatKes } from '@/format/money';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function PaymentsScreen() {
  const payments = useInfiniteQuery({
    queryKey: ['payments', 'history'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => accountApi.payments(pageParam),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });

  if (payments.isPending) return <LoadingState />;
  if (payments.isError) return <ErrorState message={payments.error.message} onRetry={() => payments.refetch()} />;

  const items = payments.data.pages.flatMap((p) => p.data);

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={items}
      keyExtractor={(p: PaymentHistoryItem) => p.reference}
      ListEmptyComponent={<EmptyState title={t(t('No payments yet'))} body={t(t('M-Pesa payments you make appear here.'))} />}
      onEndReached={() => {
        if (payments.hasNextPage && !payments.isFetchingNextPage) void payments.fetchNextPage();
      }}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.ref}>{item.reference}</Text>
            <Text style={styles.muted}>{paymentRecordLabel(item.status)}</Text>
            {item.mpesa_receipt_number ? <Text style={styles.muted}>M-Pesa receipt {item.mpesa_receipt_number}</Text> : null}
            {item.created_at ? <Text style={styles.muted}>{new Date(item.created_at).toLocaleString()}</Text> : null}
          </View>
          <Text style={styles.amount}>{formatKes(item.amount_cents)}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md, backgroundColor: colors.white, padding: spacing.md, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  ref: { fontSize: 15, fontWeight: '600', color: colors.charcoal },
  muted: { fontSize: 13, color: colors.muted },
  amount: { fontSize: 15, fontWeight: '700', color: colors.forest },
});
