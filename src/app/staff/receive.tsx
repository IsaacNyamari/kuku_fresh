import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { goodsApi } from '@/api/commerce';
import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, InlineError } from '@/components/ui';
import { spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Goods received into stock. Every change is recorded by Laravel as a batch and an inventory movement. */
export default function ReceiveGoodsScreen() {
  const { variant } = useLocalSearchParams<{ variant?: string }>();
  const queryClient = useQueryClient();
  const [variantId, setVariantId] = useState(variant ?? '');
  const [quantity, setQuantity] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [expiresOn, setExpiresOn] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const qty = Number(quantity);
    if (!Number.isInteger(Number(variantId)) || Number(variantId) <= 0) return setError(t('Enter the variant id.'));
    if (!Number.isInteger(qty) || qty <= 0) return setError(t('Enter a quantity greater than zero.'));
    if (batchCode.trim().length < 2) return setError(t('Enter the supplier batch code.'));
    if (expiresOn && !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn)) return setError(t('Use the date format YYYY-MM-DD.'));

    setSaving(true);
    setError(null);
    try {
      await goodsApi.receive({
        variant_id: Number(variantId),
        quantity: qty,
        batch_code: batchCode.trim(),
        expires_on: expiresOn || undefined,
        unit_cost_cents: unitCost ? Math.round(Number(unitCost) * 100) : undefined,
      });
      void queryClient.invalidateQueries({ queryKey: ['staff'] });
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not record the goods. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Receive goods') }} />
      <Field label={t(t('Variant id'))} input={{ value: variantId, onChangeText: setVariantId, keyboardType: 'number-pad' }} />
      <Field label={t(t('Quantity received'))} input={{ value: quantity, onChangeText: setQuantity, keyboardType: 'number-pad' }} />
      <Field label={t(t('Supplier batch code'))} input={{ value: batchCode, onChangeText: setBatchCode, autoCapitalize: 'characters' }} />
      <Field label={t(t('Expiry date (YYYY-MM-DD, optional)'))} input={{ value: expiresOn, onChangeText: setExpiresOn }} />
      <Field label={t(t('Unit cost in KES (optional)'))} input={{ value: unitCost, onChangeText: setUnitCost, keyboardType: 'decimal-pad' }} />
      <InlineError message={error} />
      <Button label={t(t('Record goods received'))} loading={saving} onPress={() => void save()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
});
