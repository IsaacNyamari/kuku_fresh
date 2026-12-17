import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { z } from 'zod';

import { authApi } from '@/api/endpoints';
import { ApiError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button, InlineError } from '@/components/ui';
import { spacing, colors } from '@/theme/colors';
import { t } from '@/i18n';

const schema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters.'),
    password_confirmation: z.string(),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: t('Passwords do not match.'),
  });

/** Opened from the reset email link: kukufresh://reset-password?token=…&email=… */
export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const [done, setDone] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: '', password_confirmation: '' },
  });

  if (!params.token || !params.email) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Stack.Screen options={{ title: t('Reset password') }} />
        <Text style={styles.body}>{t(t('This reset link is incomplete. Request a new link from the sign-in screen.'))}</Text>
        <Button label={t(t('Request a new link'))} onPress={() => router.replace('/forgot-password')} />
      </ScrollView>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setSaving(true);
    setServerError(null);
    try {
      setDone(
        await authApi.resetPassword({
          token: params.token as string,
          email: params.email as string,
          password: values.password,
          password_confirmation: values.password_confirmation,
        }),
      );
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : 'Could not reset the password. Please try again.');
    } finally {
      setSaving(false);
    }
  });

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Reset password') }} />
      {done ? (
        <>
          <Text style={styles.success}>{done}</Text>
          <Button label={t(t('Sign in'))} onPress={() => router.replace('/login')} />
        </>
      ) : (
        <>
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Field label={t(t('New password'))} error={errors.password?.message} input={{ value, onChangeText: onChange, onBlur, secureTextEntry: true, textContentType: 'newPassword' }} />
            )}
          />
          <Controller
            control={control}
            name="password_confirmation"
            render={({ field: { onChange, onBlur, value } }) => (
              <Field label={t(t('Confirm new password'))} error={errors.password_confirmation?.message} input={{ value, onChangeText: onChange, onBlur, secureTextEntry: true, textContentType: 'newPassword' }} />
            )}
          />
          <InlineError message={serverError} />
          <Button label={t(t('Set new password'))} loading={saving} onPress={() => void onSubmit()} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  body: { fontSize: 15, color: colors.charcoal },
  success: { color: colors.success, fontWeight: '600', fontSize: 15 },
});
