// Makes the saved settings take effect, at startup and whenever one changes. The store
// only holds the choice; this is the one place that applies it.
import { Appearance } from 'react-native';

import { deviceLanguage, i18n } from '@/i18n';
import { getAppState, useAppStore } from '@/store/app-store';
import type { ThemeChoice } from '@/store/app-store';

// Overriding the app's colour scheme moves everything that follows it at once: Unistyles'
// adaptive themes, `useColorScheme` (so the navigation theme) and the status bar.
const applyTheme = (theme: ThemeChoice) => {
  Appearance.setColorScheme(theme === 'system' ? 'auto' : theme);
};

const startSettingsSync = () => {
  applyTheme(getAppState().settings.theme);
  return useAppStore.subscribe((state, previous) => {
    if (state.settings.theme !== previous.settings.theme) {
      applyTheme(state.settings.theme);
    }
    if (state.settings.locale !== previous.settings.locale) {
      i18n.changeLanguage(state.settings.locale ?? deviceLanguage);
    }
  });
};

export { startSettingsSync };
