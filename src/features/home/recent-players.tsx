// Players the user looked up before. Rows fade and the rest slide up when one is removed.
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { StaticData } from '@/api/riot';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { profileIcon } from '@/lib/ddragon';
import { platformShort } from '@/lib/platforms';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { matchListOptions, profileOptions } from '@/queries/riot';
import type { RecentPlayer } from '@/store/app-store';
import { usePlayerActions, useRecentPlayers } from '@/store/hooks';
import { MIN_TOUCH } from '@/theme/tokens';

const RecentPlayers = ({ assets }: { assets: StaticData | undefined }) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const queryClient = useQueryClient();
  const recents = useRecentPlayers();
  const { removed, cleared } = usePlayerActions();

  const open = (player: RecentPlayer) => {
    router.push({
      pathname: '/player/[platform]/[puuid]',
      params: { platform: player.platform, puuid: player.puuid },
    });
  };
  // The moment between touch-down and release is enough to start both requests.
  const warm = (player: RecentPlayer) => {
    queryClient.prefetchQuery(profileOptions(player.platform, player.puuid));
    queryClient.prefetchInfiniteQuery(matchListOptions(player.platform, player.puuid));
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('home.recents')}
        </Text>
        {recents.length > 0 ? (
          <Pressable
            testID={TEST_IDS.home.clearRecentsButton}
            accessibilityRole="button"
            accessibilityLabel={t('home.clear')}
            onPress={cleared}
            hitSlop={12}
            style={styles.clear}
          >
            <Text style={styles.clearLabel}>{t('home.clear')}</Text>
          </Pressable>
        ) : null}
      </View>

      {recents.length === 0 ? <Text style={styles.empty}>{t('home.noRecents')}</Text> : null}

      {recents.map((player, index) => {
        const name = `${player.gameName} #${player.tagLine}`;
        return (
          <Animated.View
            key={player.puuid}
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(150)}
            layout={LinearTransition.springify().damping(20).stiffness(220)}
            style={styles.card}
          >
            <PressableScale
              testID={testIdFor(TEST_IDS.home.recentItem, index)}
              accessibilityLabel={name}
              outerStyle={FILL}
              onPress={() => {
                open(player);
              }}
              onPressIn={() => {
                warm(player);
              }}
              style={styles.row}
            >
              <RemoteIcon uri={profileIcon(assets, player.profileIconId)} size={44} round />
              <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>
                  {player.gameName}
                  <Text style={styles.tag}> #{player.tagLine}</Text>
                </Text>
                <Text style={styles.region}>{platformShort(player.platform)}</Text>
              </View>
            </PressableScale>
            <Pressable
              testID={testIdFor(TEST_IDS.home.recentRemoveButton, index)}
              accessibilityRole="button"
              accessibilityLabel={t('home.remove', { name })}
              onPress={() => {
                removed(player.puuid);
              }}
              style={styles.remove}
            >
              <Icon name="close" size={18} color={theme.colors.textMuted} />
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
};

const FILL = { flex: 1 } as const;

const styles = StyleSheet.create((theme) => ({
  root: { gap: theme.space.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: {
    fontSize: theme.font.title,
    fontFamily: theme.family.display,
    fontWeight: '700',
    color: theme.colors.text,
  },
  clear: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  clearLabel: { fontSize: theme.font.small, fontWeight: '600', color: theme.colors.accent },
  empty: { fontSize: theme.font.small, color: theme.colors.textMuted },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    padding: theme.space.md,
  },
  text: { flex: 1, gap: 2 },
  name: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  tag: { fontWeight: '500', color: theme.colors.textMuted },
  region: { fontSize: theme.font.small, color: theme.colors.textMuted },
  remove: {
    width: MIN_TOUCH + 8,
    height: MIN_TOUCH + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export { RecentPlayers };
