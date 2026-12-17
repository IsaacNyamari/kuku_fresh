import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { catalogueApi } from '@/api/endpoints';

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: catalogueApi.categories });
}

export function useFeaturedProducts() {
  return useQuery({ queryKey: ['products', 'featured'], queryFn: catalogueApi.featured });
}

export function useProductSearch(search: string, category?: string) {
  return useInfiniteQuery({
    queryKey: ['products', 'list', search, category ?? null],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      catalogueApi.products({ search: search || undefined, category, page: pageParam, per_page: 24 }),
    getNextPageParam: (last) => (last.current_page < last.last_page ? last.current_page + 1 : undefined),
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['products', 'detail', slug],
    queryFn: () => catalogueApi.product(slug),
    enabled: Boolean(slug),
  });
}
