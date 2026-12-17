import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { purchasingApi } from '@/api/commerce';
import type { GoodsReceivedRow } from '@/api/types';
import { Field } from '@/components/Field';
import { Button, Card, EmptyState, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Suppliers and goods-received history. Purchase orders are not part of the backend, so they are not offered. */
export default function PurchasingScreen() {
  const queryClient = useQueryClient();
  const suppliers = useQuery({ queryKey: ['staff', 'suppliers'], queryFn: purchasingApi.suppliers });
  const received = useInfiniteQuery({
    queryKey: ['staff', 'goods-received'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => purchasingApi.goodsReceived(pageParam),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const saveSupplier = async () => {
    setError(null);
    if (name.trim().length < 2) return setError(t('Enter the supplier name.'));
    setSaving(true);
    try {
      await purchasingApi.createSupplier({
        name: name.trim(),
        contact_person: contact.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      setName('');
      setContact('');
      setPhone('');
      setEmail('');
      setAdding(false);
      void queryClient.invalidateQueries({ queryKey: ['staff', 'suppliers'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save the supplier.');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View style={styles.header}>
      <Button label={t(t('Receive goods'))} onPress={() => router.push('/staff/receive')} />
      <Card>
        <Text style={styles.heading}>{t(t('Suppliers'))}</Text>
        {suppliers.isPending ? <LoadingState /> : null}
        {suppliers.isError ? <ErrorState message={suppliers.error.message} onRetry={() => suppliers.refetch()} /> : null}
        {suppliers.data?.length === 0 ? <Text style={styles.muted}>{t(t('No suppliers yet.'))}</Text> : null}
        {suppliers.data?.map((s) => (
          <View key={s.id} style={styles.item}>
            <Text style={styles.title}>{s.name}</Text>
            {s.contact_person || s.phone || s.email ? (
              <Text style={styles.muted}>{[s.contact_person, s.phone, s.email].filter(Boolean).join(' · ')}</Text>
            ) : null}
          </View>
        ))}
        {adding ? (
          <View style={styles.form}>
            <Field label={t(t('Supplier name'))} input={{ value: name, onChangeText: setName }} />
            <Field label={t(t('Contact person'))} input={{ value: contact, onChangeText: setContact }} />
            <Field label={t(t('Phone'))} input={{ value: phone, onChangeText: setPhone, keyboardType: 'phone-pad' }} />
            <Field label={t(t('Email'))} input={{ value: email, onChangeText: setEmail, autoCapitalize: 'none', keyboardType: 'email-address' }} />
            <InlineError message={error} />
            <Button label={t(t('Save supplier'))} loading={saving} onPress={() => void saveSupplier()} />
          </View>
        ) : (
          <Button label={t(t('Add supplier'))} variant="secondary" onPress={() => setAdding(true)} />
        )}
      </Card>
      <Text style={styles.heading}>{t(t('Goods received'))}</Text>
      {received.isPending ? <LoadingState /> : null}
      {received.isError ? <ErrorState message={received.error.message} onRetry={() => received.refetch()} /> : null}
    </View>
  );

  const rows = received.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <>
      <Stack.Screen options={{ title: t('Purchasing') }} />
      <FlatList
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(r: GoodsReceivedRow) => String(r.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={received.isSuccess ? <EmptyState title={t(t('No goods received yet'))} body={t(t('Goods you record appear here.'))} /> : undefined}
        ListFooterComponent={received.isFetchingNextPage ? <ActivityIndicator color={colors.forest} /> : undefined}
        onEndReached={() => {
          if (received.hasNextPage && !received.isFetchingNextPage) void received.fetchNextPage();
        }}
        renderItem={({ item }) => (
          <Card>
            <Text style={styles.title}>{item.reference ?? `Receipt ${item.id}`}</Text>
            <Text style={styles.muted}>
              {item.supplier_name ?? 'No supplier'}
              {item.received_at ? ` · ${new Date(item.received_at).toLocaleDateString()}` : ''}
            </Text>
            <Text style={styles.muted}>
              {item.batches} batch(es) · {item.quantity_received} units
            </Text>
          </Card>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
  header: { gap: spacing.md },
  heading: { fontSize: 16, fontWeight: '700', color: colors.charcoal, marginBottom: spacing.sm },
  item: { paddingVertical: spacing.xs },
  title: { fontSize: 15, fontWeight: '600', color: colors.charcoal },
  muted: { fontSize: 13, color: colors.muted },
  form: { gap: spacing.sm, marginTop: spacing.sm },
});
