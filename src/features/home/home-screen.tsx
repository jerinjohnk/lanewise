// Home: look a player up, reopen a recent one, see what is free this week.
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

import { LegalNotice } from '@/components/ui/legal-notice';
import { ScreenTitle } from '@/components/ui/screen-title';
import { TEST_IDS } from '@/lib/test-ids';
import { staticDataOptions } from '@/queries/riot';
import { COLUMN } from '@/theme/tokens';

import { RecentPlayers } from './recent-players';
import { RotationStrip } from './rotation-strip';
import { SearchField } from './search-field';
import { StatusBanner } from './status-banner';

const HomeScreen = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { data: assets } = useQuery(staticDataOptions());

  return (
    <ScrollView
      testID={TEST_IDS.home.screen}
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <Animated.View entering={FadeInDown.duration(320)}>
        <ScreenTitle title={t('home.title')} subtitle={t('home.tagline')} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(60).duration(320)}>
        <SearchField />
      </Animated.View>
      <StatusBanner />
      <Animated.View entering={FadeInDown.delay(120).duration(320)}>
        <RecentPlayers assets={assets} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(180).duration(320)}>
        <RotationStrip assets={assets} />
      </Animated.View>
      <View style={styles.legal}>
        <LegalNotice />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    ...COLUMN,
    padding: theme.space.md,
    paddingBottom: theme.space.xl,
    gap: theme.space.lg,
  },
  legal: { marginTop: theme.space.md },
}));

export { HomeScreen };
