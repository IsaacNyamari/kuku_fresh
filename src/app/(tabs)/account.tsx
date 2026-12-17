import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { useLogout } from '@/features/auth/hooks';
import { APP_ENV } from '@/config/env';
import { LOCALE_NAMES, type Locale } from '@/i18n/messages';
import { t, useTranslation } from '@/i18n';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme/colors';

export default function AccountScreen() {
  const user = useSessionStore((s) => s.user);
  const token = useSessionStore((s) => s.token);
  const logout = useLogout();
  const { t, locale, setLocale } = useTranslation();

  const languagePicker = (
    <Card>
      <Text style={styles.label}>{t('account.language')}</Text>
      <View style={styles.langRow}>
        {(Object.keys(LOCALE_NAMES) as Locale[]).map((code) => (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityState={{ selected: locale === code }}
            onPress={() => setLocale(code)}
            style={[styles.langBtn, locale === code && styles.langActive]}
          >
            <Text style={[styles.langText, locale === code && styles.langTextActive]}>{LOCALE_NAMES[code]}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );

  if (!token || !user) {
    return (
      <ScrollView contentContainerStyle={styles.center}>
        <Text style={styles.title}>{t('account.signedOutTitle')}</Text>
        <Text style={styles.body}>{t('account.signedOutBody')}</Text>
        <Button label={t('common.signIn')} onPress={() => router.push('/login')} />
        <Button label={t('common.createAccount')} variant="secondary" onPress={() => router.push('/register')} />
        <Button label={t('account.contact')} variant="secondary" onPress={() => router.push('/contact')} />
        <Button label={t(t('Track a guest order'))} variant="secondary" onPress={() => router.push('/track')} />
        {languagePicker}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.body}>{user.email}</Text>
        {user.phone ? <Text style={styles.body}>{user.phone}</Text> : null}
        {user.customer_type === 'business' ? <Text style={styles.badge}>{t('account.businessBadge')}</Text> : null}
      </Card>

      <Button label={t('account.myOrders')} variant="secondary" onPress={() => router.push('/orders')} />
      <Button label={t('account.addresses')} variant="secondary" onPress={() => router.push('/addresses')} />
      <Button label={t('account.yourDetails')} variant="secondary" onPress={() => router.push('/profile')} />
      <Button label={t('account.changePassword')} variant="secondary" onPress={() => router.push('/change-password')} />
      <Button label={t('account.payments')} variant="secondary" onPress={() => router.push('/payments')} />
      <Button label={t('account.notifications')} variant="secondary" onPress={() => router.push('/notifications')} />
      <Button label={t('account.notificationSettings')} variant="secondary" onPress={() => router.push('/notification-settings')} />
      <Button label={t('account.business')} variant="secondary" onPress={() => router.push('/business')} />
      {user.is_staff ? <Button label={t('account.staffArea')} variant="secondary" onPress={() => router.push('/staff')} /> : null}
      <Button label={t('account.contact')} variant="secondary" onPress={() => router.push('/contact')} />

      {languagePicker}

      <Button label={t('common.signOut')} variant="secondary" loading={logout.isPending} onPress={() => logout.mutate()} />
      <Button label={t('account.closeAccount')} variant="secondary" onPress={() => router.push('/close-account')} />

      <Text style={styles.footer}>Version 1.0.0 · {APP_ENV}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, padding: spacing.xl, justifyContent: 'center', gap: spacing.md },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 22, fontWeight: '700', color: colors.charcoal },
  body: { fontSize: 15, color: colors.muted },
  name: { fontSize: 18, fontWeight: '700', color: colors.charcoal },
  badge: { marginTop: spacing.sm, color: colors.gold, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: spacing.sm, textTransform: 'uppercase' },
  langRow: { flexDirection: 'row', gap: spacing.sm },
  langBtn: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.forest, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  langActive: { backgroundColor: colors.forest },
  langText: { color: colors.forest, fontWeight: '700' },
  langTextActive: { color: colors.white },
  footer: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: spacing.lg },
});
