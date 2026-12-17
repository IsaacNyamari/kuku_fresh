import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { contentApi } from '@/api/commerce';
import { ErrorState, LoadingState } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';
import { t } from '@/i18n';

/** Information pages (about, FAQ, delivery, returns, privacy, terms) managed in the website admin. */
export default function InfoPageScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const page = useQuery({ queryKey: ['content', 'page', slug], queryFn: () => contentApi.page(slug), enabled: Boolean(slug) });

  if (page.isPending) return <LoadingState />;
  if (page.isError) return <ErrorState message={t(t('This page is not available right now.'))} onRetry={() => page.refetch()} />;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: page.data.title }} />
      <Text style={styles.title}>{page.data.title}</Text>
      <Text style={styles.body}>{page.data.body}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 22, fontWeight: '700', color: colors.charcoal },
  body: { fontSize: 15, lineHeight: 23, color: colors.charcoal },
});
