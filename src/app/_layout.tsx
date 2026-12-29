// The root. Order matters: styles are configured before any StyleSheet.create runs, and
// the network and foreground listeners start before the first query.
import '@/theme/unistyles';
import '@/i18n';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'react-native';

import { startSettingsSync } from '@/lib/apply-settings';
import { useOrientationPolicy } from '@/lib/use-layout';
import { persistOptions, queryClient, startQueryManagers } from '@/queries/query-client';
import { dark, light } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();
startQueryManagers();
startSettingsSync();

// The check is written inline at the require site on purpose: Metro only drops the
// branch (and everything it would import) when it can see `__DEV__` right here. A flag
// imported from another module does not fold away.
const DevTools = __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('@/lib/dev-tools') as typeof import('@/lib/dev-tools')).DevTools
  : null;

// Headers, tab bars and screen backgrounds are drawn by the navigator, not by Unistyles,
// so they get the same tokens through the navigation theme.
const navigationTheme = (scheme: 'light' | 'dark') => {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const { colors } = scheme === 'dark' ? dark : light;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      primary: colors.accent,
      border: colors.border,
    },
  };
};

const RootLayout = () => {
  const { t } = useTranslation();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  useOrientationPolicy();
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={() => {
        // The saved cache is back, so the first frame has content: let the splash go.
        SplashScreen.hide();
        // Not returned: startup would wait until every queued write was sent.
        queryClient.resumePausedMutations();
      }}
      // A saved cache that cannot be read is dropped by the provider. The app starts
      // empty, but it must still start.
      onError={() => {
        SplashScreen.hide();
      }}
    >
      {DevTools ? <DevTools /> : null}
      <StatusBar style="auto" />
      <ThemeProvider value={navigationTheme(scheme)}>
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* The profile draws its own collapsing top bar. */}
          <Stack.Screen name="player/[platform]/[puuid]" options={{ headerShown: false }} />
          <Stack.Screen name="match/[platform]/[id]" options={{ title: '' }} />
          {/* The back button floats over the splash art. */}
          <Stack.Screen
            name="champion/[key]/index"
            options={{ title: '', headerTransparent: true }}
          />
          <Stack.Screen
            name="champion/[key]/skins"
            options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen
            name="region"
            options={{ title: t('region.title'), presentation: 'modal' }}
          />
          <Stack.Screen name="storybook" options={{ headerShown: false }} />
        </Stack>
      </ThemeProvider>
    </PersistQueryClientProvider>
  );
};

export { ErrorBoundary } from 'expo-router';
export default RootLayout;
