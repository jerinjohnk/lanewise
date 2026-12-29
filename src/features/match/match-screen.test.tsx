import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { renderWithClient } from '@/lib/test-utils';

import { MatchScreen } from './match-screen';
import { builds, detail, mockApi, staticData } from '../../../test/fixtures';

const routes = {
  '/static/champions': { body: staticData },
  // Listed first: the match's own path is part of this one.
  '/matches/na1/NA1_1/builds': { body: builds },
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

  it('shows the viewed player’s ability order and shop trips, then another player’s', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ platform: 'na1', id: 'NA1_1', focus: 'puuid-1' });
    mockApi(routes);
    await renderWithClient(<MatchScreen />);

    expect(
      await screen.findByLabelText('Abilities by level: W, Q, E, W, W, R, W, Q, W, Q'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Max order: W, Q, E')).toBeOnTheScreen();
    expect(screen.getByLabelText('At 0:08: 2 items')).toBeOnTheScreen();
    expect(screen.getByLabelText('At 5:00: 1 item')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.match.buildPlayerButton, 1)));

    expect(await screen.findByText('No build data for this player.')).toBeOnTheScreen();
  });

  it('keeps the match on screen when its build cannot be loaded', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_1' });
    mockApi({
      '/static/champions': routes['/static/champions'],
      '/matches/na1/NA1_1': { body: detail },
    });
    await renderWithClient(<MatchScreen />);

    // mockApi matches by substring, so the builds request gets the match body and fails
    // to parse: the same outcome as a broken response.
    expect(await screen.findByTestId(TEST_IDS.match.buildRetryButton)).toBeOnTheScreen();
    expect(screen.getByTestId(TEST_IDS.match.resultText)).toBeOnTheScreen();
  });

  it('replays the game on the map, a minute at a time', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_1' });
    mockApi(routes);
    await renderWithClient(<MatchScreen />);

    expect(await screen.findByTestId(TEST_IDS.match.replayMap)).toBeOnTheScreen();
    expect(screen.getByTestId(TEST_IDS.match.replayTimeText)).toHaveTextContent('0:00');
    expect(screen.getByTestId(TEST_IDS.match.replayLeadText)).toHaveTextContent('Gold even');
    expect(screen.getByText('Nothing fell in this stretch.')).toBeOnTheScreen();

    await fireEvent(screen.getByTestId(TEST_IDS.match.replayTimeline), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });

    expect(screen.getByTestId(TEST_IDS.match.replayTimeText)).toHaveTextContent('1:00');
    expect(screen.getByTestId(TEST_IDS.match.replayLeadText)).toHaveTextContent('Blue +500 gold');
    expect(screen.getByLabelText('1:15: Ashe killed Ashe')).toBeOnTheScreen();
    expect(screen.getByLabelText('1:30: Red took a dragon')).toBeOnTheScreen();
  });

  it('plays and pauses the replay', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_1' });
    mockApi(routes);
    await renderWithClient(<MatchScreen />);

    await fireEvent.press(await screen.findByLabelText('Play'));
    await fireEvent.press(screen.getByLabelText('Pause'));

    expect(screen.getByLabelText('Play')).toBeOnTheScreen();
  });

  it('leaves the replay out on a map it has no picture for', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ platform: 'na1', id: 'NA1_1' });
    mockApi({ ...routes, '/matches/na1/NA1_1': { body: { ...detail, mapId: 12 } } });
    await renderWithClient(<MatchScreen />);

    expect(await screen.findByTestId(TEST_IDS.match.resultText)).toBeOnTheScreen();
    expect(screen.queryByText('Replay')).not.toBeOnTheScreen();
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
