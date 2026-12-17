import { useQuery } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { contentApi } from '@/api/commerce';
import { Button, Card, ErrorState, LoadingState } from '@/components/ui';
import { colors, spacing } from '@/theme/colors';

export default function ContactScreen() {
  const brand = useQuery({ queryKey: ['content', 'brand'], queryFn: contentApi.brand });

  if (brand.isPending) return <LoadingState />;
  if (brand.isError) return <ErrorState message={brand.error.message} onRetry={() => brand.refetch()} />;

  const b = brand.data;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.title}>{b.name}</Text>
        <Text style={styles.body}>{b.tagline}</Text>
      </Card>
      <Button label={`Call ${b.support_phone}`} onPress={() => void Linking.openURL(`tel:${b.support_phone}`)} />
      <Button label={`Email ${b.support_email}`} variant="secondary" onPress={() => void Linking.openURL(`mailto:${b.support_email}`)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 20, fontWeight: '700', color: colors.forest },
  body: { fontSize: 15, color: colors.charcoal, marginTop: 4 },
});
