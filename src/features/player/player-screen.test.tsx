import { onlineManager } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { childTestId, TEST_IDS, testIdFor } from '@/lib/test-ids';
import { makeTestClient, renderWithClient } from '@/lib/test-utils';
import { profileOptions } from '@/queries/riot';
import { getAppState, useAppStore } from '@/store/app-store';

import { PlayerScreen } from './player-screen';
import { match, mockApi, profile, staticData } from '../../../test/fixtures';

const initial = getAppState();
const games = [8, 7, 6, 5, 4, 3, 2, 1].map((n) => match(n));

const routes = {
  '/static/champions': { body: staticData },
  '/puuid-1/matches': { body: { items: games, nextStart: null } },
  '/puuid-1/mastery': {
    body: [{ championId: 22, level: 12, points: 240000, lastPlayedAt: 1_700_000_000_000 }],
  },
  '/puuid-1/challenges': {
    body: {
      total: { level: 'GOLD', current: 5000, max: 25000, percentile: 0.2 },
      categories: [{ key: 'COMBAT', level: 'GOLD', current: 900, max: 5000, percentile: 0.2 }],
      top: [
        {
          id: 1,
          name: 'Flame Horizon',
          description: 'Lead by 100 CS',
          level: 'MASTER',
          value: 12,
          nextValue: 20,
          percentile: 0.02,
        },
      ],
    },
  },
  '/players/na1/puuid-1': { body: profile },
};

beforeEach(() => {
  useAppStore.setState(initial, true);
  jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', puuid: 'puuid-1' });
});

describe('PlayerScreen', () => {
  it('shows the profile and its matches, and opens the tapped match', async () => {
    mockApi(routes);
    await renderWithClient(<PlayerScreen />);

    expect(await screen.findByTestId(TEST_IDS.player.nameText)).toHaveTextContent('Mossglow #NA1');
    expect(screen.getByText('Gold II')).toBeOnTheScreen();
    await fireEvent.press(await screen.findByTestId(testIdFor(TEST_IDS.player.matchItem, 0)));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/match/[platform]/[id]',
      params: { platform: 'na1', id: 'NA1_8', focus: 'puuid-1' },
    });
    // Reaching a profile by any route makes it the newest recent.
    expect(getAppState().players.recents[0]).toMatchObject({
      puuid: 'puuid-1',
      gameName: 'Mossglow',
    });
  });

  it('computes trends from the matches already loaded', async () => {
    mockApi(routes);
    await renderWithClient(<PlayerScreen />);
    await screen.findByTestId(testIdFor(TEST_IDS.player.matchItem, 0));

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.player.segment, 1)));

    expect(await screen.findByText('Last 8 games')).toBeOnTheScreen();
    expect(screen.getByText('50% wins')).toBeOnTheScreen();
    expect(screen.getByText('CS per minute')).toBeOnTheScreen();
  });

  it('loads mastery and challenges only when their tab is opened', async () => {
    mockApi(routes);
    await renderWithClient(<PlayerScreen />);
    await screen.findByTestId(testIdFor(TEST_IDS.player.matchItem, 0));
    const asked = (part: string) =>
      jest.mocked(fetch).mock.calls.some(([url]) => String(url).includes(part));
    expect(asked('/mastery')).toBe(false);
    expect(asked('/challenges')).toBe(false);

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.player.segment, 2)));
    expect(await screen.findByTestId(testIdFor(TEST_IDS.player.masteryItem, 0))).toBeOnTheScreen();
    expect(screen.getByText('Ashe')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.player.segment, 3)));
    expect(await screen.findByText('Flame Horizon')).toBeOnTheScreen();
    expect(screen.getByText('Top 2%')).toBeOnTheScreen();
  });

  it('keeps the profile when only the matches fail, with a retry for that section', async () => {
    mockApi({ ...routes, '/puuid-1/matches': { body: {}, status: 503 } });
    await renderWithClient(<PlayerScreen />);

    expect(await screen.findByTestId(TEST_IDS.player.nameText)).toBeOnTheScreen();
    expect(await screen.findByTestId(TEST_IDS.player.sectionRetryButton)).toBeOnTheScreen();
  });

  it('says not found for a player that does not exist, with no retry', async () => {
    mockApi({ '/static/champions': { body: staticData } });
    await renderWithClient(<PlayerScreen />);

    expect(await screen.findByText('Not found')).toBeOnTheScreen();
    expect(
      screen.queryByTestId(childTestId(TEST_IDS.player.errorScreen, 'retry-button') ?? ''),
    ).toBeNull();
  });

  it('says so when offline with nothing saved', async () => {
    onlineManager.setOnline(false);
    try {
      await renderWithClient(<PlayerScreen />);
      expect(await screen.findByText("You're offline")).toBeOnTheScreen();
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('keeps the profile on screen when a refresh fails', async () => {
    const client = makeTestClient();
    mockApi(routes);
    await renderWithClient(<PlayerScreen />, client);
    await screen.findByTestId(TEST_IDS.player.nameText);

    mockApi({});
    jest.mocked(fetch).mockResolvedValue({ ok: false, status: 503 } as Response);
    await client.refetchQueries({ queryKey: profileOptions('na1', 'puuid-1').queryKey });

    expect(await screen.findByTestId(TEST_IDS.player.freshnessText)).toHaveTextContent(
      "Couldn't refresh · showing saved data",
    );
    expect(screen.getByTestId(TEST_IDS.player.nameText)).toBeOnTheScreen();
  });
});
