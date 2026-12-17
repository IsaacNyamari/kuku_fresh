import { useQueryClient, useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';

import { addressBook } from '@/api/commerce';
import { ApiError } from '@/api/client';
import type { Address } from '@/api/types';
import { Button, Card, EmptyState, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { useAddresses } from '@/features/checkout/hooks';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function AddressesScreen() {
  const addresses = useAddresses();
  const queryClient = useQueryClient();

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['addresses'] });

  const setDefault = useMutation({
    mutationFn: (id: number) => addressBook.update(id, { is_default: true }),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: number) => addressBook.remove(id),
    onSuccess: refresh,
  });

  const confirmRemove = (address: Address) => {
    Alert.alert(t('Delete this address?'), address.line1, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(address.id) },
    ]);
  };

  const error = (setDefault.error ?? remove.error) as ApiError | null;

  if (addresses.isPending) return <LoadingState />;
  if (addresses.isError) return <ErrorState message={addresses.error.message} onRetry={() => addresses.refetch()} />;

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={addresses.data}
      keyExtractor={(a) => String(a.id)}
      ListEmptyComponent={<EmptyState title={t(t('No saved addresses'))} body={t(t('Addresses you save at checkout appear here.'))} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Button label={t(t('Add address'))} onPress={() => router.push('/addresses/edit')} />
          <InlineError message={error?.message} />
        </View>
      }
      renderItem={({ item }) => (
        <Card>
          <Text style={styles.title}>{item.label ?? item.recipient_name}{item.is_default ? '  · Default' : ''}</Text>
          <Text style={styles.body}>{[item.line1, item.line2, item.area, item.landmark, item.city].filter(Boolean).join(', ')}</Text>
          <Text style={styles.muted}>{item.phone}</Text>
          <View style={styles.actions}>
            <Button label={t(t('Edit'))} variant="secondary" onPress={() => router.push(`/addresses/edit?id=${item.id}`)} />
            {!item.is_default ? (
              <Button label={t(t('Make default'))} variant="secondary" loading={setDefault.isPending} onPress={() => setDefault.mutate(item.id)} />
            ) : null}
            <Button label={t(t('Delete'))} variant="secondary" onPress={() => confirmRemove(item)} />
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  title: { fontSize: 16, fontWeight: '700', color: colors.charcoal },
  body: { fontSize: 14, color: colors.charcoal, marginTop: 4 },
  muted: { fontSize: 13, color: colors.muted, marginTop: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
});
