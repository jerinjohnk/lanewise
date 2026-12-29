import { Appearance } from 'react-native';

import { i18n } from '@/i18n';
import { getAppState } from '@/store/app-store';

import { startSettingsSync } from './apply-settings';

describe('settings sync', () => {
  it('applies a theme or language choice the moment it is made', () => {
    const setColorScheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
    const stop = startSettingsSync();
    expect(setColorScheme).toHaveBeenLastCalledWith('auto');

    getAppState().settings.actions.themeChosen('dark');
    getAppState().settings.actions.localeChosen('fr');
    stop();

    expect(setColorScheme).toHaveBeenLastCalledWith('dark');
    expect(i18n.language).toBe('fr');
  });
});
