import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { reportsApi } from '@/api/commerce';
import { Field } from '@/components/Field';
import { Button, Card, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { downloadAndShare } from '@/features/files/downloadAndShare';
import { formatKes } from '@/format/money';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export default function ReportsScreen() {
  const token = useSessionStore((s) => s.token);
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(daysAgo(0));
  const [applied, setApplied] = useState({ from, to });
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  const report = useQuery({
    queryKey: ['staff', 'reports', applied.from, applied.to],
    queryFn: () => reportsApi.summary(applied.from, applied.to),
  });

  const apply = () => {
    setError(null);
    if (!DATE.test(from) || !DATE.test(to)) return setError(t('Use dates in the form YYYY-MM-DD.'));
    if (from > to) return setError(t('The start date must be on or before the end date.'));
    setApplied({ from, to });
  };

  const exportCsv = async (kind: 'orders' | 'payments') => {
    if (!token) return;
    setExporting(kind);
    setError(null);
    try {
      await downloadAndShare(
        `/staff/reports/export?report=${kind}&from=${applied.from}&to=${applied.to}`,
        token,
        `${kind}-${applied.from}-to-${applied.to}.csv`,
        'text/csv',
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not export the report.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Reports') }} />
      <Card>
        <Field label={t(t('From (YYYY-MM-DD)'))} input={{ value: from, onChangeText: setFrom, autoCapitalize: 'none' }} />
        <Field label={t(t('To (YYYY-MM-DD)'))} input={{ value: to, onChangeText: setTo, autoCapitalize: 'none' }} />
        <Button label={t(t('Show report'))} variant="secondary" onPress={apply} />
      </Card>
      <InlineError message={error} />

      {report.isPending ? <LoadingState /> : null}
      {report.isError ? <ErrorState message={report.error.message} onRetry={() => report.refetch()} /> : null}

      {report.data ? (
        <>
          <Card>
            <Text style={styles.heading}>
              {report.data.from} to {report.data.to}
            </Text>
            <Row label={t(t('Orders placed'))} value={String(report.data.totals.orders)} />
            <Row label={t(t('Completed'))} value={String(report.data.totals.completed)} />
            <Row label={t(t('Cancelled'))} value={String(report.data.totals.cancelled)} />
            <Row label={t(t('Gross value'))} value={formatKes(report.data.totals.gross_cents)} />
            <Row label={t(t('Paid'))} value={formatKes(report.data.totals.paid_cents)} />
          </Card>

          <Card>
            <Text style={styles.heading}>{t(t('Daily'))}</Text>
            {report.data.daily.length === 0 ? <Text style={styles.muted}>{t(t('No orders in this period.'))}</Text> : null}
            {report.data.daily.map((d) => (
              <Row key={d.day} label={d.day} value={`${d.orders} · ${formatKes(d.gross_cents)}`} />
            ))}
          </Card>

          <Button label={t(t('Export orders (CSV)'))} variant="secondary" loading={exporting === 'orders'} onPress={() => void exportCsv('orders')} />
          <Button label={t(t('Export payments (CSV)'))} variant="secondary" loading={exporting === 'payments'} onPress={() => void exportCsv('payments')} />
        </>
      ) : null}
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  heading: { fontSize: 16, fontWeight: '700', color: colors.charcoal, marginBottom: spacing.sm },
  muted: { color: colors.muted },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  label: { color: colors.muted, fontSize: 15 },
  value: { color: colors.charcoal, fontSize: 15, fontWeight: '600' },
});
