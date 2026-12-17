import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { stockApi } from '@/api/commerce';
import { Field } from '@/components/Field';
import { Button, Card, InlineError } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/**
 * Manual stock adjustment. A positive number adds stock, a negative number removes it. Every change is a
 * movement on the server, with the reason and the user who made it. Waste is recorded separately.
 */
export default function AdjustStockScreen() {
  const { variantId } = useLocalSearchParams<{ variantId: string }>();
  const id = Number(variantId);
  const queryClient = useQueryClient();
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('');
  const [waste, setWaste] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onHand, setOnHand] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    const n = Number(delta);
    if (!Number.isInteger(n) || n === 0) return setError(t('Enter a whole number that is not zero. Use a minus sign to remove stock.'));
    if (reason.trim().length < 3) return setError(t('Give a reason for the change.'));

    setSaving(true);
    try {
      const res = await stockApi.adjust(id, { delta: n, reason: reason.trim(), waste });
      setOnHand(res.on_hand);
      setDelta('');
      setReason('');
      setWaste(false);
      void queryClient.invalidateQueries({ queryKey: ['staff', 'stock'] });
      void queryClient.invalidateQueries({ queryKey: ['staff', 'movements'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save the adjustment. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Adjust stock') }} />
      {onHand !== null ? (
        <Card>
          <Text style={styles.body}>Stock on hand is now {onHand}.</Text>
        </Card>
      ) : null}
      <Field
        label={t(t('Change (e.g. 5 to add, -2 to remove)'))}
        input={{ value: delta, onChangeText: setDelta, keyboardType: 'numbers-and-punctuation' }}
      />
      <Field label={t(t('Reason'))} input={{ value: reason, onChangeText: setReason }} />
      <View style={styles.switchRow}>
        <Text style={styles.body}>{t(t('Record as waste'))}</Text>
        <Switch accessibilityLabel={t(t('Record as waste'))} value={waste} onValueChange={setWaste} trackColor={{ true: colors.forest }} />
      </View>
      <InlineError message={error} />
      <Button label={t(t('Save adjustment'))} loading={saving} onPress={() => void save()} />
      <Button label={t(t('Movement history for this item'))} variant="secondary" onPress={() => router.push(`/staff/movements?variant=${id}`)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  body: { fontSize: 15, color: colors.charcoal },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
