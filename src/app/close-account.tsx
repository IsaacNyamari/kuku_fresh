import { useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { ApiError } from '@/api/client';
import { closureApi } from '@/api/commerce';
import { Field } from '@/components/Field';
import { Button, Card, InlineError } from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Closing the account signs you out everywhere. Order and payment records are kept for accounting. */
export default function CloseAccountScreen() {
  const signOut = useSessionStore((s) => s.signOut);
  const queryClient = useQueryClient();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = async () => {
    setError(null);
    if (!password) return setError(t('Enter your password to continue.'));
    if (confirm !== 'CLOSE') return setError(t('Type CLOSE in capitals to confirm.'));

    setBusy(true);
    try {
      await closureApi.close({ password, confirm });
      await signOut();
      queryClient.clear();
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof ApiError ? (e.fieldError('account') ?? e.fieldError('password') ?? e.message) : 'Could not close the account. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('Close account') }} />
      <Card>
        <Text style={styles.title}>{t(t('Close your account'))}</Text>
        <Text style={styles.body}>
          {t('You will be signed out on every device and will not be able to sign in again. Your past orders and payments are kept for our accounting records. Orders in progress must finish first.')}
        </Text>
      </Card>
      <Field label={t(t('Password'))} input={{ value: password, onChangeText: setPassword, secureTextEntry: true, textContentType: 'password' }} />
      <Field label='Type CLOSE to confirm' input={{ value: confirm, onChangeText: setConfirm, autoCapitalize: 'characters' }} />
      <InlineError message={error} />
      <Button label={t(t('Close my account'))} loading={busy} onPress={() => void close()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  title: { fontSize: 18, fontWeight: '700', color: colors.danger },
  body: { fontSize: 15, color: colors.charcoal, marginTop: spacing.sm, lineHeight: 22 },
});
