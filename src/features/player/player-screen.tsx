// A player's profile: a header that collapses under a top bar as the list scrolls, and
// four tabs of rows in one virtualized list.
import { FlashList } from '@shopify/flash-list';
import type { FlashListProps } from '@shopify/flash-list';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ComponentType } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, RefreshControl, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { MatchSummary, Profile, StaticData } from '@/api/riot';
import { ErrorView } from '@/components/feedback/error-view';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Pulse } from '@/components/ui/pulse';
import { Segmented } from '@/components/ui/segmented';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { useLayout } from '@/lib/use-layout';
import { matchOptions, staticDataOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { MIN_TOUCH } from '@/theme/tokens';

import { MetricCard, SummaryCard } from './insight-cards';
import { MatchRow } from './match-row';
import { COLLAPSE, PlayerHero } from './player-hero';
import { ChallengeRow, ChallengeTotalCard, MasteryRow } from './progress-rows';
import { usePlayer } from './use-player';
import { usePlayerSection } from './use-player-section';
import type { Row, Segment } from './use-player-section';

const BAR_HEIGHT = 52;
const SEGMENTS = ['matches', 'insights', 'champions', 'challenges'] as const;

// Animated so its scroll events can be handled on the UI thread. The wrapper loses the
// list's item type, so it is put back here.
const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as ComponentType<
  FlashListProps<Row>
>;

const keyExtractor = (row: Row) => row.key;
const getItemType = (row: Row) => row.type;

type TopBarProps = { title: string; scrollY: { get: () => number } };

// Always on top: the back button, and the player's name once the big one has scrolled away.
const TopBar = ({ title, scrollY }: TopBarProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const backdrop = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE * 0.5, COLLAPSE], [0, 1], Extrapolation.CLAMP),
  }));
  const heading = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.get(),
      [COLLAPSE * 0.8, COLLAPSE + 30],
      [0, 1],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        translateY: interpolate(
          scrollY.get(),
          [COLLAPSE * 0.8, COLLAPSE + 30],
          [8, 0],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: insets.top + BAR_HEIGHT }]}>
      <Animated.View style={[styles.barBackdrop, backdrop]} />
      <PressableScale
        testID={TEST_IDS.player.backButton}
        accessibilityLabel={t('player.back')}
        onPress={() => {
          router.back();
        }}
        style={styles.back}
      >
        <Icon name="chevronLeft" color={theme.colors.text} />
      </PressableScale>
      <Animated.Text style={[styles.barTitle, heading]} numberOfLines={1}>
        {title}
      </Animated.Text>
      <View style={styles.backSpacer} />
    </View>
  );
};

const SectionSkeleton = () => (
  <Pulse>
    {[0, 1, 2, 3].map((row) => (
      <View key={row} style={styles.skeletonRow} />
    ))}
  </Pulse>
);

type ContentProps = {
  profile: Profile;
  status: 'offline' | 'refreshFailed' | null;
  refetchProfile: () => Promise<unknown>;
};

const PlayerContent = ({ profile, status, refetchProfile }: ContentProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { inset } = useLayout();
  const isOnline = useIsOnline();
  const { platform, puuid } = profile;

  const [segment, setSegment] = useState<Segment>('matches');
  // Pull-to-refresh keeps its own flag: `isFetching` would spin on every background refresh.
  const [isPulling, setIsPulling] = useState(false);
  const scrollY = useSharedValue(0);
  // Runs on the UI thread: the header keeps following the finger while JS renders rows.
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const { data: assets } = useQuery(staticDataOptions());
  const { section, loadMore, refetch } = usePlayerSection(platform, puuid, segment);

  // Declared once on the screen: an inline arrow in renderItem is new on every call,
  // which makes every row re-render.
  const openMatch = (match: MatchSummary) => {
    router.push({
      pathname: '/match/[platform]/[id]',
      params: { platform, id: match.id, focus: puuid },
    });
  };
  // A finished match never changes, so warming it on touch-down is never wasted twice.
  const warmMatch = (match: MatchSummary) => {
    queryClient.prefetchQuery(matchOptions(platform, match.id));
  };

  const pull = async () => {
    // Offline, a refetch is paused and its promise settles only on reconnect.
    if (!isOnline) {
      return;
    }
    setIsPulling(true);
    try {
      await Promise.all([refetchProfile(), refetch()]);
    } finally {
      setIsPulling(false);
    }
  };

  const options = SEGMENTS.map((key) => ({ key, label: t(`player.segment.${key}`) }));
  const rows = section.state === 'ready' ? section.rows : EMPTY;
  const footer = section.state === 'ready' ? section.footer : null;

  const renderRow = ({ item }: { item: Row }) =>
    renderPlayerRow(item, assets, openMatch, warmMatch, t);

  return (
    <View style={styles.root}>
      <AnimatedFlashList
        testID={TEST_IDS.player.list}
        data={rows}
        keyExtractor={keyExtractor}
        getItemType={getItemType}
        renderItem={renderRow}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24, paddingHorizontal: inset }}
        refreshControl={
          <RefreshControl
            refreshing={isPulling && isOnline}
            onRefresh={pull}
            tintColor={theme.colors.textMuted}
            progressViewOffset={insets.top + BAR_HEIGHT}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <PlayerHero
              profile={profile}
              assets={assets}
              scrollY={scrollY}
              topInset={insets.top}
              bleed={inset}
            />
            {status ? (
              <Text
                style={styles.status}
                testID={TEST_IDS.player.freshnessText}
                accessibilityLiveRegion="polite"
              >
                {t(`status.${status}`)}
              </Text>
            ) : null}
            <View style={styles.segments}>
              <Segmented
                options={options}
                value={segment}
                onChange={setSegment}
                testID={TEST_IDS.player.segment}
              />
            </View>
            {section.state === 'loading' ? <SectionSkeleton /> : null}
            {section.state === 'failed' ? (
              <View style={styles.sectionProblem} accessibilityRole="alert">
                <Text style={styles.sectionTitle}>
                  {t(`problem.${section.problem.kind}.title`)}
                </Text>
                <Text style={styles.note}>{t(`problem.${section.problem.kind}.body`)}</Text>
                {section.problem.canRetry ? (
                  <Pressable
                    testID={TEST_IDS.player.sectionRetryButton}
                    accessibilityRole="button"
                    onPress={section.retry}
                    style={styles.retry}
                  >
                    <Text style={styles.retryLabel}>{t('action.retry')}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            {footer === 'loading' ? <ActivityIndicator color={theme.colors.textMuted} /> : null}
            {footer === 'failed' ? (
              <Pressable
                testID={TEST_IDS.player.loadMoreButton}
                accessibilityRole="button"
                onPress={loadMore}
                style={styles.retry}
              >
                <Text style={styles.note}>
                  {t('player.loadMoreFailed')} · {t('action.retry')}
                </Text>
              </Pressable>
            ) : null}
            {footer === 'end' ? <Text style={styles.note}>{t('player.end')}</Text> : null}
          </View>
        }
      />
      <TopBar title={`${profile.gameName} #${profile.tagLine}`} scrollY={scrollY} />
    </View>
  );
};

const EMPTY: Row[] = [];

const NOTES = {
  noMatches: 'player.noMatches',
  needMore: 'insights.needMore',
  noMastery: 'mastery.empty',
  noChallenges: 'challenges.empty',
} as const;

const renderPlayerRow = (
  row: Row,
  assets: StaticData | undefined,
  openMatch: (match: MatchSummary) => void,
  warmMatch: (match: MatchSummary) => void,
  t: (key: (typeof NOTES)[keyof typeof NOTES]) => string,
) => {
  switch (row.type) {
    case 'match':
      return (
        <MatchRow
          match={row.match}
          assets={assets}
          testID={testIdFor(TEST_IDS.player.matchItem, row.index)}
          onPress={openMatch}
          onPressIn={warmMatch}
        />
      );
    case 'summary':
      return <SummaryCard insights={row.insights} />;
    case 'metric':
      return <MetricCard metric={row.metric} index={row.index} />;
    case 'mastery':
      return (
        <MasteryRow
          mastery={row.mastery}
          index={row.index}
          topPoints={row.topPoints}
          assets={assets}
          testID={testIdFor(TEST_IDS.player.masteryItem, row.index)}
        />
      );
    case 'challengeTotal':
      return <ChallengeTotalCard challenges={row.challenges} />;
    case 'challenge':
      return (
        <ChallengeRow
          challenge={row.challenge}
          testID={testIdFor(TEST_IDS.player.challengeItem, row.index)}
        />
      );
    case 'note':
      return <Text style={styles.noteRow}>{t(NOTES[row.note])}</Text>;
  }
};

const PlayerSkeleton = () => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 56 }]} accessibilityRole="progressbar">
      <Pulse>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonName} />
        <View style={styles.skeletonCards}>
          <View style={styles.skeletonCard} />
          <View style={styles.skeletonCard} />
        </View>
        {[0, 1, 2].map((row) => (
          <View key={row} style={styles.skeletonRow} />
        ))}
      </Pulse>
    </View>
  );
};

const PlayerScreen = () => {
  const params = useLocalSearchParams<{ platform: string; puuid: string }>();
  const player = usePlayer(params.platform, params.puuid);
  const scrollY = useSharedValue(0);

  if (player.phase === 'loading') {
    return (
      <View style={styles.root}>
        <PlayerSkeleton />
        <TopBar title="" scrollY={scrollY} />
      </View>
    );
  }
  if (player.phase === 'blocked') {
    return (
      <View style={styles.root}>
        <ErrorView
          problem={player.problem}
          onRetry={player.retry}
          testID={TEST_IDS.player.errorScreen}
        />
        <TopBar title="" scrollY={scrollY} />
      </View>
    );
  }
  return (
    <PlayerContent
      profile={player.profile}
      status={player.status}
      refetchProfile={player.refetch}
    />
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.space.sm,
  },
  barBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  back: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MIN_TOUCH / 2,
    backgroundColor: theme.colors.raised,
  },
  backSpacer: { width: MIN_TOUCH },
  barTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
  header: { gap: theme.space.md, paddingBottom: theme.space.md },
  segments: { paddingHorizontal: theme.space.md },
  status: {
    marginHorizontal: theme.space.md,
    fontSize: theme.font.small,
    textAlign: 'center',
    color: theme.colors.textMuted,
  },
  sectionProblem: { alignItems: 'center', gap: theme.space.xs, padding: theme.space.lg },
  sectionTitle: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  note: { fontSize: theme.font.small, color: theme.colors.textMuted, textAlign: 'center' },
  noteRow: {
    padding: theme.space.lg,
    fontSize: theme.font.small,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  retry: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: theme.space.md },
  retryLabel: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.accent },
  footer: { minHeight: MIN_TOUCH + theme.space.md, alignItems: 'center', justifyContent: 'center' },
  skeletonAvatar: {
    alignSelf: 'center',
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: theme.colors.surface,
  },
  skeletonName: {
    alignSelf: 'center',
    width: 180,
    height: 26,
    marginTop: theme.space.md,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
  },
  skeletonCards: {
    flexDirection: 'row',
    gap: theme.space.sm,
    padding: theme.space.md,
    paddingTop: theme.space.lg,
  },
  skeletonCard: {
    flex: 1,
    height: 110,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  skeletonRow: {
    height: 84,
    marginHorizontal: theme.space.md,
    marginBottom: theme.space.sm,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
}));

export { PlayerScreen };
