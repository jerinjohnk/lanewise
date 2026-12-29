import { getAppState, useAppStore } from './app-store';
import type { RecentPlayer } from './app-store';

const initial = getAppState();

const player = (n: number): RecentPlayer => ({
  puuid: `p${n}`,
  platform: 'na1',
  gameName: `Player ${n}`,
  tagLine: 'NA1',
  profileIconId: n,
});

beforeEach(() => useAppStore.setState(initial, true));

describe('players', () => {
  it('keeps recents newest first, without duplicates, capped at eight', () => {
    const { viewed } = getAppState().players.actions;
    for (let n = 1; n <= 9; n++) viewed(player(n));
    viewed(player(5));
    const ids = getAppState().players.recents.map((r) => r.puuid);
    expect(ids).toEqual(['p5', 'p9', 'p8', 'p7', 'p6', 'p4', 'p3', 'p2']);
  });

  it('updates a recent whose name or icon changed', () => {
    const { viewed } = getAppState().players.actions;
    viewed(player(1));
    viewed({ ...player(1), gameName: 'Renamed' });
    expect(getAppState().players.recents).toEqual([{ ...player(1), gameName: 'Renamed' }]);
  });

  it('removes one recent', () => {
    const { viewed, removed } = getAppState().players.actions;
    viewed(player(1));
    viewed(player(2));
    removed('p1');
    expect(getAppState().players.recents.map((r) => r.puuid)).toEqual(['p2']);
  });

  it('a no-op action keeps the same state object, so no subscriber re-renders', () => {
    getAppState().players.actions.viewed(player(1));
    const listener = jest.fn();
    const stop = useAppStore.subscribe(listener);
    getAppState().players.actions.viewed(player(1));
    getAppState().players.actions.removed('nobody');
    getAppState().players.actions.platformChosen(getAppState().players.platform);
    getAppState().settings.actions.themeChosen('system');
    stop();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('persistence', () => {
  it('saves data only: no actions, nothing that is not a user choice', () => {
    getAppState().players.actions.viewed(player(3));
    const partialize = useAppStore.persist.getOptions().partialize;
    expect(partialize?.(getAppState())).toEqual({
      settings: { theme: 'system', locale: null },
      players: { platform: 'na1', recents: [player(3)] },
    });
  });

  it('rehydrating keeps each slice its actions', async () => {
    getAppState().players.actions.viewed(player(3));
    await useAppStore.persist.rehydrate();
    expect(getAppState().players.recents).toEqual([player(3)]);
    expect(typeof getAppState().players.actions.viewed).toBe('function');
  });
});
