// MMKV behind the getItem / setItem / removeItem shape that both Zustand's persist
// middleware and the TanStack Query persister expect. Synchronous, so the first render
// already has the saved values. Not encrypted: secrets go in `@/lib/secure-store`.
import { createMMKV } from 'react-native-mmkv';

const mmkv = createMMKV({ id: 'app' });

const kvStorage = {
  getItem: (key: string) => mmkv.getString(key) ?? null,
  setItem: (key: string, value: string) => mmkv.set(key, value),
  removeItem: (key: string) => {
    mmkv.remove(key);
  },
};

export { kvStorage, mmkv };
