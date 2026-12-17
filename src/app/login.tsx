import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, Pressable } from 'react-native';
import { z } from 'zod';

import { ApiError } from '@/api/client';
import { Button, InlineError } from '@/components/ui';
import { Field } from '@/components/Field';
import { useLogin } from '@/features/auth/hooks';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const schema = z.object({
  email: z.string().trim().email(t('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginScreen() {
  const login = useLogin();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: () => (router.canDismiss() ? router.dismiss() : router.replace('/(tabs)/account')),
      onError: (error) => {
        if (error instanceof ApiError && error.fieldError('email')) {
          setError('email', { message: error.fieldError('email') });
        }
      },
    });
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label={t(t('Email'))}
              error={errors.email?.message}
              input={{
                value,
                onChangeText: onChange,
                onBlur,
                autoCapitalize: 'none',
                autoComplete: 'email',
                keyboardType: 'email-address',
                textContentType: 'emailAddress',
              }}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label={t(t('Password'))}
              error={errors.password?.message}
              input={{
                value,
                onChangeText: onChange,
                onBlur,
                secureTextEntry: true,
                autoComplete: 'password',
                textContentType: 'password',
              }}
            />
          )}
        />

        <InlineError message={login.error instanceof ApiError && !login.error.fieldError('email') ? login.error.message : null} />

        <Button label={t(t('Sign in'))} loading={login.isPending} onPress={() => void onSubmit()} />
        <Pressable onPress={() => router.push('/forgot-password')} accessibilityRole="link">
          <Text style={styles.link}>{t(t('Forgot your password?'))}</Text>
        </Pressable>
        <Pressable onPress={() => router.replace('/register')} accessibilityRole="link">
          <Text style={styles.link}>{t(t('New here? Create an account'))}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.charcoal,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 13 },
  link: { color: colors.forest, textAlign: 'center', fontWeight: '600', padding: spacing.sm },
});
