import { onlineManager } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { makeTestClient, renderWithClient } from '@/lib/test-utils';
import { profileOptions } from '@/queries/riot';
import { getAppState, useAppStore } from '@/store/app-store';

import { HomeScreen } from './home-screen';
import { parseRiotId } from './use-player-search';
import { mockApi, profile, staticData } from '../../../test/fixtures';

const initial = getAppState();
beforeEach(() => useAppStore.setState(initial, true));

const base = {
  '/static/champions': { body: staticData },
  '/rotation': { body: { freeChampionIds: [22], newPlayerChampionIds: [] } },
  '/status': { body: { name: 'NA', notices: [] } },
};

const search = async (text: string) => {
  await fireEvent.changeText(screen.getByTestId(TEST_IDS.home.searchInput), text);
  await fireEvent.press(screen.getByTestId(TEST_IDS.home.searchButton));
};

describe('parseRiotId', () => {
  it('accepts a name and a tag, trimmed', () => {
    expect(parseRiotId(' Hide on bush #KR1 ')).toEqual({
      gameName: 'Hide on bush',
      tagLine: 'KR1',
    });
  });

  it('rejects a missing tag, a short name and a second #', () => {
    expect(parseRiotId('Mossglow')).toBeNull();
    expect(parseRiotId('ab#NA1')).toBeNull();
    expect(parseRiotId('Mossglow#NA1#x')).toBeNull();
    expect(parseRiotId('Mossglow#toolongtag')).toBeNull();
  });
});

describe('HomeScreen', () => {
  it('opens a free champion from the weekly strip', async () => {
    mockApi(base);
    await renderWithClient(<HomeScreen />);

    await fireEvent.press(await screen.findByTestId(testIdFor(TEST_IDS.home.rotationItem, 0)));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/champion/[key]',
      params: { key: '22' },
    });
  });

  it('finds a player, opens the profile already filled in, and remembers them', async () => {
    mockApi({ ...base, '/by-riot-id/Mossglow/NA1': { body: profile } });
    const client = makeTestClient();
    await renderWithClient(<HomeScreen />, client);

    await search('Mossglow#NA1');

    expect(await screen.findByTestId(testIdFor(TEST_IDS.home.recentItem, 0))).toBeOnTheScreen();
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/player/[platform]/[puuid]',
      params: { platform: 'na1', puuid: 'puuid-1' },
    });
    expect(client.getQueryData(profileOptions('na1', 'puuid-1').queryKey)).toEqual(profile);
  });

  it('explains the format without asking the server', async () => {
    mockApi(base);
    await renderWithClient(<HomeScreen />);

    await search('Mossglow');

    expect(await screen.findByTestId(TEST_IDS.home.searchErrorText)).toHaveTextContent(
      'Enter a Riot ID with its tag, like Name#NA1.',
    );
    expect(jest.mocked(fetch).mock.calls.some(([url]) => String(url).includes('by-riot-id'))).toBe(
      false,
    );
  });

  it('says when no such player exists on the chosen server', async () => {
    mockApi(base);
    await renderWithClient(<HomeScreen />);

    await search('Nobody#NA1');

    expect(await screen.findByTestId(TEST_IDS.home.searchErrorText)).toHaveTextContent(
      'No player with that Riot ID on NA. Check the tag and the region.',
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it('says when Riot is rate-limiting', async () => {
    mockApi({ ...base, '/by-riot-id/': { body: {}, status: 429 } });
    await renderWithClient(<HomeScreen />);

    await search('Mossglow#NA1');

    expect(await screen.findByTestId(TEST_IDS.home.searchErrorText)).toHaveTextContent(
      'Too many requests right now. Try again in a moment.',
    );
  });

  it('does not search while offline', async () => {
    onlineManager.setOnline(false);
    try {
      await renderWithClient(<HomeScreen />);
      await search('Mossglow#NA1');
      expect(await screen.findByTestId(TEST_IDS.home.searchErrorText)).toHaveTextContent(
        "You're offline. Search needs a connection.",
      );
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('removes one recent player and clears them all', async () => {
    mockApi(base);
    const { viewed } = getAppState().players.actions;
    viewed({ puuid: 'a', platform: 'na1', gameName: 'First', tagLine: 'NA1', profileIconId: 1 });
    viewed({ puuid: 'b', platform: 'euw1', gameName: 'Second', tagLine: 'EUW', profileIconId: 2 });
    await renderWithClient(<HomeScreen />);

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.home.recentRemoveButton, 0)));
    expect(getAppState().players.recents.map((r) => r.puuid)).toEqual(['a']);

    await fireEvent.press(screen.getByTestId(TEST_IDS.home.clearRecentsButton));
    expect(getAppState().players.recents).toEqual([]);
    expect(await screen.findByText('Players you look up appear here.')).toBeOnTheScreen();
  });
});
