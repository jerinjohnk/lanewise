// The QueryClient and the three things around it: defaults for every query, which queries
// are saved to disk for a cold start, and how Query learns that the device went offline
// or the app went to the background. React Native has no browser events for either.
import NetInfo from '@react-native-community/netinfo';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import { AppState, Platform } from 'react-native';

import { kvStorage } from '@/lib/storage';

import { autoRetryInterval, canRecover } from './auto-retry';
import { PERSIST_MAX_AGE } from './cache-time';

// Lets `meta: { persist: true }` type-check on any query or mutation.
declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { persist?: boolean };
    mutationMeta: { persist?: boolean };
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Two quick tries, and only for a failure that can pass on its own: not a 404, a
      // 400 or a response of the wrong shape.
      retry: (count, error) => canRecover(error) && count < 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchInterval: autoRetryInterval,
    },
    // Writes fail fast by default. A write that is safe to send later opts in to
    // `networkMode: 'online'`; register its defaults here with setMutationDefaults so a
    // queued write restored from disk gets its function back.
    mutations: { networkMode: 'always', retry: 0 },
  },
});

// Writes to disk at most once a second, however often the cache changes.
const persister = createSyncStoragePersister({
  storage: kvStorage,
  key: 'app:query-cache',
  throttleTime: 1000,
});

// Bump `buster` when a saved shape changes, so old caches are dropped instead of misread.
const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  maxAge: PERSIST_MAX_AGE,
  buster: 'v3',
  hydrateOptions: { defaultOptions: { queries: { gcTime: PERSIST_MAX_AGE } } },
  dehydrateOptions: {
    // "Has data", not "last fetch succeeded": a failed refresh keeps its data in memory,
    // and must keep it on disk too or the next cold start has nothing to show.
    shouldDehydrateQuery: (query) => query.state.data !== undefined && Boolean(query.meta?.persist),
    shouldDehydrateMutation: (mutation) =>
      mutation.state.isPaused && Boolean(mutation.meta?.persist),
  },
};

const startQueryManagers = () => {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      // null means "not checked yet", so it stays online until we know. Deliberately not
      // `isInternetReachable`: its probe is blocked on some corporate and captive
      // networks, and every query would then pause for good. A dead connection shows up
      // as failed requests, which retry.
      setOnline(state.isConnected !== false);
    }),
  );

  // On web Query's own listener (tab visibility) already works; replacing it would lose it.
  if (Platform.OS !== 'web') {
    focusManager.setEventListener((setFocused) => {
      const sub = AppState.addEventListener('change', (status) => setFocused(status === 'active'));
      return () => sub.remove();
    });
  }
};

// Everything that belonged to the signed-in user. Call from logout, with the user slices.
const clearUserData = async () => {
  queryClient.getMutationCache().clear();
  queryClient.clear();
  await persister.removeClient();
};

export { clearUserData, persistOptions, queryClient, startQueryManagers };
