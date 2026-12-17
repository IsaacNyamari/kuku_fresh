import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { accountApi } from '@/api/commerce';
import { ApiError } from '@/api/client';
import { Button, Card, ErrorState, InlineError, LoadingState } from '@/components/ui';
import type { NotificationPrefs } from '@/api/types';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

const CHANNELS: { key: keyof NotificationPrefs['order_updates']; label: string }[] = [
  { key: 'in_app', label: 'In the app' },
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
  { key: 'whatsapp', label: 'WhatsApp' },
];

export default function NotificationSettingsScreen() {
  const prefs = useQuery({ queryKey: ['account', 'notification-prefs'], queryFn: accountApi.notificationPrefs });
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<NotificationPrefs | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefs.data && !draft) setDraft(prefs.data);
  }, [prefs.data, draft]);

  if (prefs.isPending || !draft) return prefs.isError ? <ErrorState message={prefs.error.message} onRetry={() => prefs.refetch()} /> : <LoadingState />;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const saved = await accountApi.saveNotificationPrefs(draft);
      queryClient.setQueryData(['account', 'notification-prefs'], saved);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save your preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('Notification settings') }} />
      <Card>
        <Text style={styles.label}>{t(t('Order updates'))}</Text>
        {CHANNELS.map((c) => (
          <View key={c.key} style={styles.row}>
            <Text style={styles.body}>{t(c.label)}</Text>
            <Switch
              accessibilityLabel={`Order updates by ${t(c.label)}`}
              value={draft.order_updates[c.key]}
              onValueChange={(v) => setDraft({ ...draft, order_updates: { ...draft.order_updates, [c.key]: v } })}
              trackColor={{ true: colors.forest }}
            />
          </View>
        ))}
      </Card>
      <Card>
        <View style={styles.row}>
          <Text style={styles.body}>{t(t('Offers and news'))}</Text>
          <Switch
            accessibilityLabel={t(t('Marketing messages'))}
            value={draft.marketing_opt_in}
            onValueChange={(v) => setDraft({ ...draft, marketing_opt_in: v })}
            trackColor={{ true: colors.forest }}
          />
        </View>
      </Card>
      <InlineError message={error} />
      <Button label={t(t('Save preferences'))} loading={saving} onPress={() => void save()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  body: { fontSize: 15, color: colors.charcoal },
});
