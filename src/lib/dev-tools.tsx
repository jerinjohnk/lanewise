// Rozenite panels inside React Native DevTools: TanStack Query cache, network activity,
// MMKV contents and navigation state. Loaded only behind an inline `__DEV__` check in
// the root layout, so none of this reaches a production bundle.
import { useMMKVDevTools } from '@rozenite/mmkv-plugin';
import { useNetworkActivityDevTools } from '@rozenite/network-activity-plugin';
import { useReactNavigationDevTools } from '@rozenite/react-navigation-plugin';
import { useTanStackQueryDevTools } from '@rozenite/tanstack-query-plugin';
import { useNavigationContainerRef } from 'expo-router';

import { mmkv } from '@/lib/storage';
import { queryClient } from '@/queries/query-client';

// A record of id to instance: MMKV 4 no longer exposes an instance's id, so the plugin
// cannot take an array.
const storages = { app: mmkv };

const DevTools = () => {
  const navigationRef = useNavigationContainerRef();
  useTanStackQueryDevTools(queryClient);
  useNetworkActivityDevTools();
  useMMKVDevTools({ storages });
  useReactNavigationDevTools({ ref: navigationRef });
  return null;
};

export { DevTools };
