import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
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

const schema = z.object({ email: z.string().trim().email(t('Enter a valid email address.')) });

export default function ForgotPasswordScreen() {
  const [message, setMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setSending(true);
    setServerError(null);
    try {
      setMessage(await authApi.forgotPassword(email));
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : 'Could not send the link. Please try again.');
    } finally {
      setSending(false);
    }
  });

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.body}>
        {t('Enter the email address on your account. If it exists, we will send a link that opens this app to choose a new password.')}
      </Text>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <Field
            label={t(t('Email'))}
            error={errors.email?.message}
            input={{ value, onChangeText: onChange, onBlur, autoCapitalize: 'none', keyboardType: 'email-address', textContentType: 'emailAddress' }}
          />
        )}
      />
      <InlineError message={serverError} />
      {message ? <Text style={styles.success}>{message}</Text> : null}
      <Button label={t(t('Send reset link'))} loading={sending} onPress={() => void onSubmit()} />
      {message ? <Button label={t(t('Back to sign in'))} variant="secondary" onPress={() => router.replace('/login')} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  body: { fontSize: 15, color: colors.charcoal, lineHeight: 22 },
  success: { color: colors.success, fontWeight: '600' },
});
