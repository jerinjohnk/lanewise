import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Dimensions } from 'react-native';

import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { renderWithClient } from '@/lib/test-utils';

import { ChampionScreen } from './champion-screen';
import { SkinViewer } from './skin-viewer';
import { championFile, mockApi, staticData } from '../../../test/fixtures';

jest.mock('@/lib/share-image', () => ({ shareImage: jest.fn() }));
const { shareImage } = jest.requireMock<typeof import('@/lib/share-image')>('@/lib/share-image');

const routes = {
  '/static/champions': { body: staticData },
  '/champion/Ashe.json': { body: championFile },
};

describe('ChampionScreen', () => {
  it('shows the champion and explains the ability that is picked', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ key: '22' });
    mockApi(routes);
    await renderWithClient(<ChampionScreen />);

    expect(await screen.findByTestId(TEST_IDS.champion.nameText)).toHaveTextContent('Ashe');
    expect(screen.getByText('the Frost Archer')).toBeOnTheScreen();
    expect(screen.getByLabelText('Attack: 7 out of 10')).toBeOnTheScreen();
    expect(screen.getByTestId(TEST_IDS.champion.abilityText)).toHaveTextContent('Frost Shot');

    await fireEvent.press(screen.getByLabelText('W: Volley'));

    expect(screen.getByTestId(TEST_IDS.champion.abilityText)).toHaveTextContent('Volley');
    expect(
      screen.getByText('Cooldown 18/14.5/11/7.5/4s  ·  Cost 75/70/65/60/55 Mana'),
    ).toBeOnTheScreen();
  });

  it('strips markup from descriptions', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ key: '22' });
    mockApi(routes);
    await renderWithClient(<ChampionScreen />);

    await fireEvent.press(await screen.findByLabelText("Q: Ranger's Focus"));

    expect(screen.getByText('Ashe builds Focus.\n\nThen fires.')).toBeOnTheScreen();
  });

  it('opens the artwork viewer on the skin that was pressed', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ key: '22' });
    mockApi(routes);
    await renderWithClient(<ChampionScreen />);

    await fireEvent.press(await screen.findByTestId(testIdFor(TEST_IDS.champion.skinItem, 1)));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/champion/[key]/skins',
      params: { key: '22', skin: '1' },
    });
  });

  it('says not found for a champion that does not exist', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ key: '99999' });
    mockApi(routes);
    await renderWithClient(<ChampionScreen />);

    expect(await screen.findByText('Not found')).toBeOnTheScreen();
  });
});

describe('SkinViewer', () => {
  const windowOf = (width: number, height: number) =>
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height, scale: 2, fontScale: 1 });

  beforeEach(() => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ key: '22', skin: '1' });
    mockApi(routes);
    windowOf(390, 844);
  });

  afterEach(() => jest.restoreAllMocks());

  it('opens on the wide painting when the window is tablet sized', async () => {
    windowOf(820, 1180);
    await renderWithClient(<SkinViewer />);

    expect(await screen.findByTestId(TEST_IDS.skins.shapeButton.wide)).toBeSelected();
  });

  it('starts on the chosen skin in its tall art and shares that', async () => {
    await renderWithClient(<SkinViewer />);

    expect(await screen.findByTestId(TEST_IDS.skins.nameText)).toHaveTextContent('Freljord Ashe');
    expect(screen.getByText('2 / 3')).toBeOnTheScreen();
    expect(screen.getByTestId(TEST_IDS.skins.shapeButton.tall)).toBeSelected();

    await fireEvent.press(screen.getByTestId(TEST_IDS.skins.shareButton));

    expect(shareImage).toHaveBeenCalledWith(
      'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/Ashe_1.jpg',
      'Ashe_1_tall.jpg',
    );
  });

  it('switches to the wide painting and shares that instead', async () => {
    await renderWithClient(<SkinViewer />);

    await fireEvent.press(await screen.findByTestId(TEST_IDS.skins.shapeButton.wide));
    expect(screen.getByTestId(TEST_IDS.skins.shapeButton.wide)).toBeSelected();
    await fireEvent.press(screen.getByTestId(TEST_IDS.skins.shareButton));

    expect(shareImage).toHaveBeenCalledWith(
      'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ashe_1.jpg',
      'Ashe_1.jpg',
    );
  });

  it('says so when the picture could not be prepared', async () => {
    jest.mocked(shareImage).mockRejectedValueOnce(new Error('offline'));
    await renderWithClient(<SkinViewer />);

    await fireEvent.press(await screen.findByTestId(TEST_IDS.skins.shareButton));

    expect(await screen.findByTestId(TEST_IDS.skins.errorText)).toBeOnTheScreen();
  });

  it('frames the painting behind a lock screen and shares only that part', async () => {
    await renderWithClient(<SkinViewer />);

    await fireEvent.press(await screen.findByTestId(TEST_IDS.skins.previewButton));
    expect(screen.getByText('Drag sideways to choose the part to keep')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TEST_IDS.skins.shareButton));

    expect(shareImage).toHaveBeenCalledWith(
      'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ashe_1.jpg',
      'Ashe_1.jpg',
      { left: expect.any(Number), width: expect.any(Number) },
    );
  });

  it('leaves the lock screen with Cancel', async () => {
    await renderWithClient(<SkinViewer />);

    await fireEvent.press(await screen.findByTestId(TEST_IDS.skins.previewButton));
    await fireEvent.press(screen.getByTestId(TEST_IDS.skins.cancelButton));

    expect(screen.getByTestId(TEST_IDS.skins.previewButton)).toBeOnTheScreen();
    expect(screen.queryByTestId(TEST_IDS.skins.cancelButton)).not.toBeOnTheScreen();
  });
});
