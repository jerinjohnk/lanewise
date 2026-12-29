import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { renderWithClient } from '@/lib/test-utils';
import { getAppState, useAppStore } from '@/store/app-store';

import { LadderScreen } from './ladder-screen';
import { mockApi } from '../../../test/fixtures';

const initial = getAppState();
beforeEach(() => useAppStore.setState(initial, true));

const entry = (position: number, gameName: string) => ({
  position,
  puuid: `ladder-${position}`,
  gameName,
  tagLine: 'EUW',
  lp: 2000 - position * 10,
  wins: 300,
  losses: 200,
  hotStreak: position === 1,
});

describe('LadderScreen', () => {
  it('lists the ladder for the chosen server and opens a player', async () => {
    getAppState().players.actions.platformChosen('euw1');
    mockApi({
      '/platform/euw1/ladder/solo': {
        body: { tier: 'CHALLENGER', entries: [entry(1, 'Alpha'), entry(2, '')] },
      },
    });
    await renderWithClient(<LadderScreen />);

    // The server could not resolve a name: the row still renders.
    expect(await screen.findByText(/Unknown player/)).toBeOnTheScreen();
    expect(screen.getByText('Top of Challenger on EUW')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.ladder.item, 0)));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/player/[platform]/[puuid]',
      params: { platform: 'euw1', puuid: 'ladder-1' },
    });
  });

  it('switches queue', async () => {
    mockApi({
      '/ladder/solo': { body: { tier: 'CHALLENGER', entries: [entry(1, 'Solo King')] } },
      '/ladder/flex': { body: { tier: 'CHALLENGER', entries: [entry(1, 'Flex King')] } },
    });
    await renderWithClient(<LadderScreen />);
    await screen.findByText(/Solo King/);

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.ladder.segment, 1)));

    expect(await screen.findByText(/Flex King/)).toBeOnTheScreen();
  });

  it('shows the error with the title still in place', async () => {
    mockApi({ '/ladder/': { body: {}, status: 503 } });
    await renderWithClient(<LadderScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
    expect(screen.getByText('Ladder')).toBeOnTheScreen();
  });
});
