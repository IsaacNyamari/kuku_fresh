import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';

/**
 * Offline cache for public catalogue and content only. Orders, carts, payments and anything
 * personal are never written to disk by the query cache; they always come from Laravel.
 */
export const cataloguePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'kfz.query-cache.catalogue',
  throttleTime: 1000,
});

const PUBLIC_ROOTS = new Set(['categories', 'products', 'content']);

export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister: cataloguePersister,
  maxAge: 1000 * 60 * 60 * 24,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => {
      const root = query.queryKey[0];
      return typeof root === 'string' && PUBLIC_ROOTS.has(root) && query.state.status === 'success';
    },
  },
};
