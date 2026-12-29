// Configured once, before any file calls StyleSheet.create: the entry file imports this
// first. Styles read the theme through `StyleSheet.create((theme) => …)`; on a theme change
// Unistyles updates the native views directly, with no React re-render.
import { StyleSheet } from 'react-native-unistyles';

import { dark, light } from './tokens';

type AppThemes = { light: typeof light; dark: typeof dark };

declare module 'react-native-unistyles' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface UnistylesThemes extends AppThemes {}
}

StyleSheet.configure({
  themes: { light, dark },
  settings: { adaptiveThemes: true },
});
