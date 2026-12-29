import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { renderWithClient } from '@/lib/test-utils';

import { MatchScreen } from './match-screen';
import { detail, mockApi, staticData } from '../../../test/fixtures';

const routes = {
  '/static/champions': { body: staticData },
  '/matches/na1/NA1_1': { body: detail },
};

describe('MatchScreen', () => {
  it('shows the result from the viewed player’s side and compares the teams', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ platform: 'na1', id: 'NA1_1', focus: 'puuid-1' });
    mockApi(routes);
    await renderWithClient(<MatchScreen />);

    expect(await screen.findByTestId(TEST_IDS.match.resultText)).toHaveTextContent('Victory');
    expect(screen.getByLabelText('Kills: 30 – 18')).toBeOnTheScreen();
    expect(screen.getByLabelText('Gold: 60k – 48k')).toBeOnTheScreen();
  });

  it('names the winning side when nobody is in focus', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_1' });
    mockApi(routes);
    await renderWithClient(<MatchScreen />);

    expect(await screen.findByTestId(TEST_IDS.match.resultText)).toHaveTextContent('Blue team');
  });

  it('opens a player from the scoreboard', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_1' });
    mockApi(routes);
    await renderWithClient(<MatchScreen />);

    await fireEvent.press(await screen.findByTestId(testIdFor(TEST_IDS.match.playerItem, 6)));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/player/[platform]/[puuid]',
      params: { platform: 'na1', puuid: 'other-200-1' },
    });
  });

  it('shows not found for a match that does not exist', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_404' });
    mockApi({});
    await renderWithClient(<MatchScreen />);

    expect(await screen.findByText('Not found')).toBeOnTheScreen();
  });
});
