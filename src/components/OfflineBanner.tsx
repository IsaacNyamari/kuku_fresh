import { StyleSheet, Text, View } from 'react-native';

import { useOnline } from '@/features/network/useOnline';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;

  return (
    <View accessibilityRole="alert" style={styles.banner}>
      <Text style={styles.text}>{t(t('You are offline. Showing saved catalogue data. Orders and payments need a connection.'))}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.charcoal, padding: spacing.md },
  text: { color: colors.cream, textAlign: 'center', fontSize: 13 },
});
