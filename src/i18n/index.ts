// i18next set up synchronously from bundled JSON, so the first frame is already translated.
// Add a language: one JSON file, one line in `resources`. Large apps load the non-default
// languages lazily instead (i18next `addResourceBundle` after first paint).
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { getAppState } from '@/store/app-store';

import en from './locales/en.json';

const resources = { en: { translation: en } } as const;

const deviceLanguage = getLocales()[0]?.languageCode ?? 'en';

const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources,
  lng: getAppState().settings.locale ?? deviceLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: (typeof resources)['en'];
  }
}

export { deviceLanguage, i18n };
