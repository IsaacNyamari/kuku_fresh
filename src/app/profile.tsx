import { useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { accountApi } from '@/api/commerce';
import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, InlineError } from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function ProfileScreen() {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Enter your name.';
    if (phone.replace(/\D/g, '').length < 9) next.phone = 'Enter a valid phone number.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setServerError(null);
    setSaved(false);
    try {
      const { user: updated } = await accountApi.updateProfile({ name: name.trim(), phone: phone.trim() });
      setUser(updated);
      void queryClient.invalidateQueries({ queryKey: ['business'] });
      setSaved(true);
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors = { name: error.fieldError('name') ?? '', phone: error.fieldError('phone') ?? '' };
        setErrors(fieldErrors);
        if (!fieldErrors.name && !fieldErrors.phone) setServerError(error.message);
      } else {
        setServerError('Could not save your details. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Your details') }} />
      <Field label={t(t('Full name'))} error={errors.name || undefined} input={{ value: name, onChangeText: setName, autoComplete: 'name' }} />
      <Field label={t(t('Phone'))} error={errors.phone || undefined} input={{ value: phone, onChangeText: setPhone, keyboardType: 'phone-pad' }} />
      <Field label={t(t('Email (contact support to change)'))} input={{ value: user?.email ?? '', editable: false }} />
      <InlineError message={serverError} />
      {saved ? <Text style={styles.success}>{t(t('Your details are saved.'))}</Text> : null}
      <Button label={t(t('Save changes'))} loading={saving} onPress={() => void save()} />
      <Button label={t(t('Close my account'))} variant="secondary" onPress={() => router.push('/close-account')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  success: { color: colors.success, fontWeight: '600' },
});
