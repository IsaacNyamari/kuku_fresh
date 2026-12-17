import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ErrorState, EmptyState, LoadingState } from '@/components/ui';
import { ProductCard } from '@/components/ProductCard';
import { useCategories, useProductSearch } from '@/features/catalogue/hooks';
import { colors, radius, spacing } from '@/theme/colors';
import { t } from '@/i18n';

export default function ShopScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<string | undefined>(params.category);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  // Follow category links from the home screen.
  useEffect(() => {
    setCategory(params.category);
  }, [params.category]);

  // Debounce so each keystroke does not hit the API.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const categories = useCategories();
  const products = useProductSearch(search, category);
  const items = products.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <View style={styles.screen}>
      <TextInput
        accessibilityLabel={t(t('Search products'))}
        placeholder={t(t('Search chicken, wings, breast…'))}
        placeholderTextColor={colors.muted}
        value={searchInput}
        onChangeText={setSearchInput}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.search}
      />

      {categories.data ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <FilterChip label={t(t('All'))} active={!category} onPress={() => setCategory(undefined)} />
          {categories.data.map((c) => (
            <FilterChip
              key={c.id}
              label={c.name}
              active={category === c.slug}
              onPress={() => setCategory(c.slug)}
            />
          ))}
        </ScrollView>
      ) : null}

      {products.isPending ? (
        <LoadingState />
      ) : products.isError ? (
        <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title={t(t('No products found'))} body={t(t('Try a different search or category.'))} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.list}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (products.hasNextPage && !products.isFetchingNextPage) {
              void products.fetchNextPage();
            }
          }}
          ListFooterComponent={products.isFetchingNextPage ? <ActivityIndicator color={colors.forest} /> : undefined}
          renderItem={({ item }) => (
            <ProductCard product={item} onPress={() => router.push(`/product/${item.slug}`)} />
          )}
        />
      )}
    </View>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: {
    margin: spacing.lg,
    marginBottom: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    minHeight: 48,
    fontSize: 16,
    color: colors.charcoal,
  },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  chipText: { color: colors.forest, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  list: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xl },
});
