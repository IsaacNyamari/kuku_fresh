import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { accountApi } from '@/api/commerce';
import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, InlineError } from '@/components/ui';
import { spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function ChangePasswordScreen() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const next: Record<string, string> = {};
    if (!current) next.current = 'Enter your current password.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    if (password !== confirm) next.confirm = t('Passwords do not match.');
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setServerError(null);
    try {
      await accountApi.changePassword({ current_password: current, password, password_confirmation: confirm });
      router.back();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors({ current: error.fieldError('current_password') ?? '', password: error.fieldError('password') ?? '' });
        if (!error.fieldError('current_password') && !error.fieldError('password')) setServerError(error.message);
      } else {
        setServerError('Could not change the password. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Change password') }} />
      <Field label={t(t('Current password'))} error={errors.current || undefined} input={{ value: current, onChangeText: setCurrent, secureTextEntry: true, textContentType: 'password' }} />
      <Field label={t(t('New password'))} error={errors.password || undefined} input={{ value: password, onChangeText: setPassword, secureTextEntry: true, textContentType: 'newPassword' }} />
      <Field label={t(t('Confirm new password'))} error={errors.confirm || undefined} input={{ value: confirm, onChangeText: setConfirm, secureTextEntry: true, textContentType: 'newPassword' }} />
      <InlineError message={serverError} />
      <Button label={t(t('Update password'))} loading={saving} onPress={() => void save()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
});
