import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { staffApi } from '@/api/commerce';
import type { StaffQueue } from '@/api/types';
import { Button, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const QUEUE_LABELS: Record<StaffQueue, string> = {
  preparation: 'Preparation',
  weighing: 'Weighing',
  payment: 'Awaiting payment',
  dispatch: 'Deliveries',
  collection: 'Pickup collection',
};

export default function StaffDashboardScreen() {
  const dashboard = useQuery({ queryKey: ['staff', 'dashboard'], queryFn: staffApi.dashboard });

  if (dashboard.isPending) return <LoadingState />;
  if (dashboard.isError) return <ErrorState message={dashboard.error.message} onRetry={() => dashboard.refetch()} />;

  const entries = (Object.keys(QUEUE_LABELS) as StaffQueue[]).filter((q) => dashboard.data.queues[q] !== null);

  const d = dashboard.data;
  if (entries.length === 0 && d.low_stock_count === null && !d.can_view_reports && !d.can_manage_inventory) {
    return <EmptyState title={t(t('No staff tasks for your role'))} body={t(t('Ask an administrator if you expected access.'))} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.role}>{dashboard.data.role.replace(/_/g, ' ')}</Text>
      <View style={styles.grid}>
        {entries.map((queue) => (
          <Pressable
            key={queue}
            accessibilityRole="button"
            accessibilityLabel={`${t(QUEUE_LABELS[queue])}, ${dashboard.data.queues[queue]} orders`}
            onPress={() => router.push({ pathname: '/staff/queue', params: { queue } })}
            style={styles.tile}
          >
            <Text style={styles.count}>{dashboard.data.queues[queue]}</Text>
            <Text style={styles.tileLabel}>{t(QUEUE_LABELS[queue])}</Text>
          </Pressable>
        ))}
      </View>
      {d.can_view_reports ? (
        <Button label={t(t('Reports'))} variant="secondary" onPress={() => router.push('/staff/reports')} />
      ) : null}
      {d.can_manage_inventory ? (
        <Button label={t(t('Purchasing and suppliers'))} variant="secondary" onPress={() => router.push('/staff/purchasing')} />
      ) : null}
      {dashboard.data.low_stock_count !== null ? (
        <Pressable onPress={() => router.push('/staff/stock')} accessibilityRole="button">
          <Card>
            <Text style={styles.tileLabel}>{t(t('Low stock items'))}</Text>
            <Text style={styles.count}>{dashboard.data.low_stock_count}</Text>
          </Card>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  role: { fontSize: 13, fontWeight: '700', color: colors.gold, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    width: '47%',
    backgroundColor: colors.forest,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  count: { fontSize: 28, fontWeight: '800', color: colors.cream },
  tileLabel: { fontSize: 14, fontWeight: '600', color: colors.cream },
});
