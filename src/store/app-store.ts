// What the user chose, saved to disk: one store, one namespaced slice per feature.
// Never server data, loading flags or derived values (see AGENTS.md, "State").
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_PLATFORM } from '@/lib/platforms';
import { kvStorage } from '@/lib/storage';

type ThemeChoice = 'system' | 'light' | 'dark';

type SettingsSlice = {
  theme: ThemeChoice;
  locale: string | null;
  actions: {
    themeChosen: (theme: ThemeChoice) => void;
    localeChosen: (locale: string | null) => void;
  };
};

// A player the user looked up. Just enough to draw the row and reopen the profile while
// offline; rank, level and matches are server data and stay in the query cache.
type RecentPlayer = {
  puuid: string;
  platform: string;
  gameName: string;
  tagLine: string;
  profileIconId: number;
};

type PlayersSlice = {
  platform: string;
  recents: RecentPlayer[];
  actions: {
    platformChosen: (platform: string) => void;
    viewed: (player: RecentPlayer) => void;
    removed: (puuid: string) => void;
    cleared: () => void;
  };
};

type AppState = { settings: SettingsSlice; players: PlayersSlice };

const MAX_RECENTS = 8;

const sameRecent = (a: RecentPlayer, b: RecentPlayer) =>
  a.puuid === b.puuid &&
  a.platform === b.platform &&
  a.gameName === b.gameName &&
  a.tagLine === b.tagLine &&
  a.profileIconId === b.profileIconId;

const useAppStore = create<AppState>()(
  persist(
    (set) => {
      // Every action goes through here. Returning the slice unchanged returns the same
      // state object, so a no-op re-renders nobody.
      const update = <K extends keyof AppState>(
        key: K,
        fn: (slice: AppState[K]) => AppState[K],
      ) => {
        set((state) => {
          const next = fn(state[key]);
          return next === state[key] ? state : { [key]: next };
        });
      };

      return {
        settings: {
          theme: 'system',
          locale: null,
          actions: {
            themeChosen: (theme) => {
              update('settings', (s) => (s.theme === theme ? s : { ...s, theme }));
            },
            localeChosen: (locale) => {
              update('settings', (s) => (s.locale === locale ? s : { ...s, locale }));
            },
          },
        },
        players: {
          platform: DEFAULT_PLATFORM,
          recents: [],
          actions: {
            platformChosen: (platform) => {
              update('players', (s) => (s.platform === platform ? s : { ...s, platform }));
            },
            viewed: (player) => {
              update('players', (s) => {
                // Opening the player already on top changes nothing.
                if (s.recents[0] && sameRecent(s.recents[0], player)) {
                  return s;
                }
                const rest = s.recents.filter((r) => r.puuid !== player.puuid);
                return { ...s, recents: [player, ...rest].slice(0, MAX_RECENTS) };
              });
            },
            removed: (puuid) => {
              update('players', (s) =>
                s.recents.some((r) => r.puuid === puuid)
                  ? { ...s, recents: s.recents.filter((r) => r.puuid !== puuid) }
                  : s,
              );
            },
            cleared: () => {
              update('players', (s) => (s.recents.length ? { ...s, recents: [] } : s));
            },
          },
        },
      };
    },
    {
      name: 'app:store',
      // Bump with a `migrate` when a saved shape changes.
      version: 1,
      storage: createJSONStorage(() => kvStorage),
      // Data only, never actions.
      partialize: (s) => ({
        settings: { theme: s.settings.theme, locale: s.settings.locale },
        players: { platform: s.players.platform, recents: s.players.recents },
      }),
      // The default merge is shallow and would replace each slice, actions included.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Record<keyof AppState, object>>;
        const next = { ...current };
        for (const key of Object.keys(current) as (keyof AppState)[]) {
          if (saved[key]) {
            next[key] = { ...current[key], ...saved[key] } as never;
          }
        }
        return next;
      },
    },
  ),
);

const getAppState = () => useAppStore.getState();

// Logout: every slice that belongs to the user, not the device.
const clearUserSlices = () => {
  getAppState().players.actions.cleared();
};

export { clearUserSlices, getAppState, useAppStore };
export type { AppState, RecentPlayer, ThemeChoice };
