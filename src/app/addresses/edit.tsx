import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { addressBook, type AddressInput } from '@/api/commerce';
import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, ErrorState, InlineError, LoadingState } from '@/components/ui';
import { useAddresses } from '@/features/checkout/hooks';
import { colors, spacing } from '@/theme/colors';
import { useSessionStore } from '@/store/session';
import { t } from '@/i18n';

type Draft = { label: string; recipient_name: string; phone: string; line1: string; line2: string; area: string; landmark: string; city: string; is_default: boolean };

export default function AddressEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = id ? Number(id) : null;
  const addresses = useAddresses();
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();

  const existing = useMemo(() => addresses.data?.find((a) => a.id === editingId), [addresses.data, editingId]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  if (editingId !== null && addresses.isPending) return <LoadingState />;
  if (addresses.isError) return <ErrorState message={addresses.error.message} onRetry={() => addresses.refetch()} />;

  const current: Draft = draft ?? {
    label: existing?.label ?? '',
    recipient_name: existing?.recipient_name ?? user?.name ?? '',
    phone: existing?.phone ?? user?.phone ?? '',
    line1: existing?.line1 ?? '',
    line2: existing?.line2 ?? '',
    area: existing?.area ?? '',
    landmark: existing?.landmark ?? '',
    city: existing?.city ?? '',
    is_default: existing?.is_default ?? false,
  };
  const set = (key: keyof Draft) => (value: string | boolean) => setDraft({ ...current, [key]: value } as Draft);

  const save = async () => {
    const next: Record<string, string> = {};
    if (current.recipient_name.trim().length < 2) next.recipient_name = 'Enter the recipient name.';
    if (current.phone.replace(/\D/g, '').length < 9) next.phone = 'Enter a valid phone number.';
    if (current.line1.trim().length < 3) next.line1 = 'Enter the street address.';
    if (current.area.trim().length < 2) next.area = 'Enter your area or estate.';
    if (current.city.trim().length < 2) next.city = 'Enter your town or city.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body: AddressInput = {
      label: current.label.trim() || null,
      recipient_name: current.recipient_name.trim(),
      phone: current.phone.trim(),
      line1: current.line1.trim(),
      line2: current.line2.trim() || null,
      area: current.area.trim(),
      landmark: current.landmark.trim() || null,
      city: current.city.trim(),
      is_default: current.is_default,
    };

    setSaving(true);
    setServerError(null);
    try {
      if (editingId !== null) {
        await addressBook.update(editingId, body);
      } else {
        await addressBook.create(body);
      }
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      router.back();
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors: Record<string, string> = {};
        for (const key of ['recipient_name', 'phone', 'line1', 'area', 'city']) {
          const message = error.fieldError(key);
          if (message) fieldErrors[key] = message;
        }
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setServerError(error.message);
      } else {
        setServerError('Could not save the address. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editingId ? 'Edit address' : 'New address' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label={t(t('Label (Home, Office…)'))} input={{ value: current.label, onChangeText: set('label') as (v: string) => void }} />
        <Field label={t(t('Recipient name'))} error={errors.recipient_name} input={{ value: current.recipient_name, onChangeText: set('recipient_name') as (v: string) => void }} />
        <Field label={t(t('Phone'))} error={errors.phone} input={{ value: current.phone, onChangeText: set('phone') as (v: string) => void, keyboardType: 'phone-pad' }} />
        <Field label={t(t('Street address'))} error={errors.line1} input={{ value: current.line1, onChangeText: set('line1') as (v: string) => void }} />
        <Field label={t(t('Building or line 2'))} input={{ value: current.line2, onChangeText: set('line2') as (v: string) => void }} />
        <Field label={t(t('Area or estate'))} error={errors.area} input={{ value: current.area, onChangeText: set('area') as (v: string) => void }} />
        <Field label={t(t('Landmark'))} input={{ value: current.landmark, onChangeText: set('landmark') as (v: string) => void }} />
        <Field label={t(t('Town or city'))} error={errors.city} input={{ value: current.city, onChangeText: set('city') as (v: string) => void }} />
        <View style={styles.switchRow}>
          <Text style={styles.body}>{t(t('Use as my default address'))}</Text>
          <Switch accessibilityLabel={t(t('Use as default address'))} value={current.is_default} onValueChange={set('is_default') as (v: boolean) => void} trackColor={{ true: colors.forest }} />
        </View>
        <InlineError message={serverError} />
        <Button label={t(t('Save address'))} loading={saving} onPress={() => void save()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  body: { fontSize: 15, color: colors.charcoal },
});
