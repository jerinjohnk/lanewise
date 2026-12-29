import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { renderWithClient } from '@/lib/test-utils';

import { ChampionsScreen } from './champions-screen';
import { mockApi, staticData } from '../../../test/fixtures';

const routes = { '/static/champions': { body: staticData } };

describe('ChampionsScreen', () => {
  it('lists every champion by name and opens the one pressed', async () => {
    mockApi(routes);
    await renderWithClient(<ChampionsScreen />);

    expect(await screen.findByLabelText('Ashe')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Garen'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/champion/[key]',
      params: { key: '86' },
    });
  });

  it('narrows the wall by name', async () => {
    mockApi(routes);
    await renderWithClient(<ChampionsScreen />);
    await screen.findByLabelText('Ashe');

    await fireEvent.changeText(screen.getByTestId(TEST_IDS.champions.searchInput), 'gar');

    expect(await screen.findByLabelText('Garen')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Ashe')).not.toBeOnTheScreen();
  });

  it('narrows the wall by role, and says so when nothing matches', async () => {
    mockApi(routes);
    await renderWithClient(<ChampionsScreen />);
    await screen.findByLabelText('Ashe');

    // Roles follow "All": Fighter, Tank, Mage, Assassin, Marksman, Support.
    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.champions.roleButton, 2)));
    expect(screen.getByLabelText('Garen')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Ashe')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(testIdFor(TEST_IDS.champions.roleButton, 3)));
    expect(screen.getByText('No champion matches that.')).toBeOnTheScreen();
  });

  it('explains a failed load instead of showing an empty wall', async () => {
    mockApi({});
    await renderWithClient(<ChampionsScreen />);

    expect(await screen.findByTestId(TEST_IDS.champions.errorScreen)).toBeOnTheScreen();
  });
});
