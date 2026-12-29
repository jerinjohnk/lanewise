// The only way components read the stores: one small hook per value. Each selector
// returns one primitive or one existing reference, so a component re-renders only when
// the thing it shows changes. Never build an object or array inside a selector.
import { useAppStore } from './app-store';
import { useSessionStore } from './session-store';

const useSettingsActions = () => useAppStore((s) => s.settings.actions);
const useThemeChoice = () => useAppStore((s) => s.settings.theme);

const usePlayerActions = () => useAppStore((s) => s.players.actions);
const usePlatform = () => useAppStore((s) => s.players.platform);
const useRecentPlayers = () => useAppStore((s) => s.players.recents);

const useNotices = () => useSessionStore((s) => s.notices.list);
const useNoticeActions = () => useSessionStore((s) => s.notices.actions);

export {
  useNoticeActions,
  useNotices,
  usePlatform,
  usePlayerActions,
  useRecentPlayers,
  useSettingsActions,
  useThemeChoice,
};
