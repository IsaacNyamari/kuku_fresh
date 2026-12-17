import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { contentApi } from '@/api/commerce';
import { ProductCard } from '@/components/ProductCard';
import { ErrorState, LoadingState } from '@/components/ui';
import { useCategories, useFeaturedProducts } from '@/features/catalogue/hooks';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function HomeScreen() {
  const featured = useFeaturedProducts();
  const categories = useCategories();
  const banners = useQuery({ queryKey: ['content', 'banners', 'homepage_hero'], queryFn: () => contentApi.banners() });
  const testimonials = useQuery({ queryKey: ['content', 'testimonials'], queryFn: contentApi.testimonials });

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {banners.data?.map((b) => (
        <Pressable
          key={b.id}
          accessibilityRole={b.cta_url ? 'link' : 'none'}
          onPress={() => (b.cta_url ? void Linking.openURL(b.cta_url) : undefined)}
          style={styles.hero}
        >
          {b.image_url ? <Image accessibilityLabel={b.title} source={{ uri: b.image_url }} style={styles.heroImage} contentFit="cover" /> : null}
          <Text style={styles.heroTitle}>{b.title}</Text>
          {b.subtitle ? <Text style={styles.heroBody}>{b.subtitle}</Text> : null}
          {b.cta_label ? <Text style={styles.heroCta}>{b.cta_label}</Text> : null}
        </Pressable>
      ))}

      <Text style={styles.sectionTitle}>{t(t('Categories'))}</Text>
      {categories.isPending ? (
        <LoadingState />
      ) : categories.isError ? (
        <ErrorState message={categories.error.message} onRetry={() => categories.refetch()} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {categories.data.map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityLabel={`Browse ${category.name}`}
              onPress={() => router.navigate({ pathname: '/shop', params: { category: category.slug } })}
              style={styles.chip}
            >
              <Text style={styles.chipText}>{category.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Text style={styles.sectionTitle}>{t(t('Featured'))}</Text>
      {featured.isPending ? (
        <LoadingState />
      ) : featured.isError ? (
        <ErrorState message={featured.error.message} onRetry={() => featured.refetch()} />
      ) : (
        <FlatList
          data={featured.data}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <ProductCard product={item} onPress={() => router.push(`/product/${item.slug}`)} />
          )}
        />
      )}

      {testimonials.data && testimonials.data.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>{t(t('What customers say'))}</Text>
          {testimonials.data.slice(0, 5).map((item) => (
            <View key={item.id} style={styles.testimonial}>
              <Text style={styles.stars} accessibilityLabel={`${item.rating} out of 5 stars`}>
                {'★'.repeat(item.rating)}
              </Text>
              <Text style={styles.testimonialBody}>{item.body}</Text>
              <Text style={styles.testimonialName}>{item.customer_name}{item.customer_role ? `, ${item.customer_role}` : ''}</Text>
            </View>
          ))}
        </>
      ) : null}

      <View style={styles.links}>
        <Pressable accessibilityRole="link" onPress={() => router.push('/contact')}>
          <Text style={styles.link}>{t(t('Contact us'))}</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => router.push('/track')}>
          <Text style={styles.link}>{t(t('Track a guest order'))}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  hero: {
    backgroundColor: colors.forest,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.35 },
  heroTitle: { color: colors.cream, fontSize: 22, fontWeight: '700' },
  heroBody: { color: colors.cream, opacity: 0.85, fontSize: 14 },
  heroCta: { color: colors.gold, fontWeight: '700', marginTop: spacing.xs },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.charcoal, marginTop: spacing.sm },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { color: colors.forest, fontWeight: '600' },
  testimonial: { backgroundColor: colors.white, borderRadius: radius.md, padding: spacing.md, gap: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  stars: { color: colors.gold },
  testimonialBody: { color: colors.charcoal, fontSize: 14, lineHeight: 20 },
  testimonialName: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  links: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.md },
  link: { color: colors.forest, fontWeight: '700', padding: spacing.sm },
});
