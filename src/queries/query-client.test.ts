import { QueryClient } from '@tanstack/react-query';

import { HttpError } from '@/api/client';
import { kvStorage } from '@/lib/storage';

import { clearUserData, persistOptions, queryClient } from './query-client';

describe('what is saved to disk', () => {
  it('saves queries that asked for it, and keeps one whose refresh failed', () => {
    const client = new QueryClient();
    client.setQueryData(['kept'], 1);
    client.setQueryData(['refresh-failed'], 2);
    client.setQueryData(['not-asked'], 3);
    const cache = client.getQueryCache();
    cache.find({ queryKey: ['kept'] })?.setOptions({ meta: { persist: true } });
    const failed = cache.find({ queryKey: ['refresh-failed'] });
    failed?.setOptions({ meta: { persist: true } });
    failed?.setState({ status: 'error', error: new Error('offline') });
    const shouldSave = persistOptions.dehydrateOptions?.shouldDehydrateQuery;

    const saved = cache
      .getAll()
      .filter((query) => shouldSave?.(query))
      .map((query) => query.queryKey);

    expect(saved).toEqual([['kept'], ['refresh-failed']]);
    client.clear();
  });
});

describe('retries', () => {
  it('does not retry a failure that cannot pass on its own', () => {
    const retry = queryClient.getDefaultOptions().queries?.retry;
    const decide = (error: Error) => (typeof retry === 'function' ? retry(0, error) : retry);

    expect(decide(new HttpError(404))).toBe(false);
    expect(decide(new HttpError(503))).toBe(true);
  });
});

describe('logout', () => {
  it('empties the cache in memory and its saved copy', async () => {
    queryClient.setQueryData(['mine'], { secret: true });
    kvStorage.setItem('app:query-cache', '{"clientState":{}}');

    await clearUserData();

    expect(queryClient.getQueryData(['mine'])).toBeUndefined();
    expect(kvStorage.getItem('app:query-cache')).toBeNull();
  });
});
