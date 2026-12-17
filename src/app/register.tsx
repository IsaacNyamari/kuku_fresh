import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { z } from 'zod';

import { ApiError } from '@/api/client';
import { Button, InlineError } from '@/components/ui';
import { useRegister } from '@/features/auth/hooks';
import { spacing, colors } from '@/theme/colors';
import { Field } from '@/components/Field';
import { t } from '@/i18n';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name.').max(120),
    email: z.string().trim().email(t('Enter a valid email address.')),
    phone: z
      .string()
      .trim()
      .min(9, 'Enter a valid Kenyan phone number.')
      .max(20),
    password: z.string().min(8, 'Use at least 8 characters.'),
    password_confirmation: z.string(),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: t('Passwords do not match.'),
  });

type FormValues = z.infer<typeof schema>;

const FIELDS = ['name', 'email', 'phone', 'password', 'password_confirmation'] as const;

export default function RegisterScreen() {
  const register = useRegister();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', password_confirmation: '' },
  });

  const onSubmit = handleSubmit((values) => {
    register.mutate(values, {
      onSuccess: () => (router.canDismiss() ? router.dismiss() : router.replace('/(tabs)/account')),
      onError: (error) => {
        // Show backend validation messages (e.g. duplicate email, invalid phone) on the right field.
        if (error instanceof ApiError) {
          for (const field of FIELDS) {
            const message = error.fieldError(field);
            if (message) setError(field, { message });
          }
        }
      },
    });
  });

  const serverError =
    register.error instanceof ApiError && !FIELDS.some((f) => register.error instanceof ApiError && register.error.fieldError(f))
      ? register.error.message
      : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field label={t(t('Full name'))} error={errors.name?.message} input={{ value, onChangeText: onChange, onBlur, autoComplete: 'name', textContentType: 'name' }} />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label={t(t('Email'))}
              error={errors.email?.message}
              input={{ value, onChangeText: onChange, onBlur, autoCapitalize: 'none', keyboardType: 'email-address', autoComplete: 'email', textContentType: 'emailAddress' }}
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label={t(t('Phone (M-Pesa number)'))}
              error={errors.phone?.message}
              input={{ value, onChangeText: onChange, onBlur, keyboardType: 'phone-pad', autoComplete: 'tel', textContentType: 'telephoneNumber' }}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field label={t(t('Password'))} error={errors.password?.message} input={{ value, onChangeText: onChange, onBlur, secureTextEntry: true, textContentType: 'newPassword' }} />
          )}
        />
        <Controller
          control={control}
          name="password_confirmation"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label={t(t('Confirm password'))}
              error={errors.password_confirmation?.message}
              input={{ value, onChangeText: onChange, onBlur, secureTextEntry: true, textContentType: 'newPassword' }}
            />
          )}
        />

        <InlineError message={serverError} />

        <Button label={t(t('Create account'))} loading={register.isPending} onPress={() => void onSubmit()} />
        <Pressable onPress={() => router.replace('/login')} accessibilityRole="link">
          <Text style={styles.link}>{t(t('Already have an account? Sign in'))}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  link: { color: colors.forest, textAlign: 'center', fontWeight: '600', padding: spacing.sm },
});
