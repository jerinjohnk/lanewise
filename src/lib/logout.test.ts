import { queryClient } from '@/queries/query-client';
import { getAppState } from '@/store/app-store';

import { logout } from './logout';
import { setAuthToken } from './secure-store';

describe('logout', () => {
  it('removes the token, the cache and the user slices, and keeps device settings', async () => {
    queryClient.setQueryData(['mine'], 1);
    getAppState().players.actions.viewed({
      puuid: 'p1',
      platform: 'na1',
      gameName: 'Someone',
      tagLine: 'NA1',
      profileIconId: 1,
    });
    getAppState().settings.actions.themeChosen('dark');

    await logout();

    expect(setAuthToken).toHaveBeenCalledWith(null);
    expect(queryClient.getQueryData(['mine'])).toBeUndefined();
    expect(getAppState().players.recents).toEqual([]);
    expect(getAppState().settings.theme).toBe('dark');
    getAppState().settings.actions.themeChosen('system');
  });
});
