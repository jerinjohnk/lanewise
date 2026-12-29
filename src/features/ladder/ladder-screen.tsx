// The top of the Challenger ladder on the chosen server.
import { FlashList } from '@shopify/flash-list';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { LadderEntry, LadderQueue } from '@/api/riot';
import { ErrorView } from '@/components/feedback/error-view';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Pulse } from '@/components/ui/pulse';
import { RegionChip } from '@/components/ui/region-chip';
import { ScreenTitle } from '@/components/ui/screen-title';
import { Segmented } from '@/components/ui/segmented';
import { describeError, OFFLINE } from '@/lib/describe-error';
import { percent, winRate } from '@/lib/format';
import { platformShort } from '@/lib/platforms';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { useLayout } from '@/lib/use-layout';
import { ladderOptions, profileOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { usePlatform } from '@/store/hooks';
import { ON_TIER, tierColor } from '@/theme/tokens';

const keyExtractor = (entry: LadderEntry) => entry.puuid;
const MEDALS = ['GOLD', 'SILVER', 'BRONZE'];

type RowProps = {
  entry: LadderEntry;
  testID: string;
  onPress: (entry: LadderEntry) => void;
  onPressIn: (entry: LadderEntry) => void;
};

const LadderRow = ({ entry, testID, onPress, onPressIn }: RowProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const medal = MEDALS[entry.position - 1];
  const name = entry.gameName || t('ladder.unknown');
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={`${entry.position}. ${name}, ${t('player.lp', { lp: entry.lp })}${
        entry.hotStreak ? `, ${t('player.hotStreak')}` : ''
      }`}
      onPress={() => {
        onPress(entry);
      }}
      onPressIn={() => {
        onPressIn(entry);
      }}
      outerStyle={ROW_OUTER}
      style={styles.row}
    >
      <View style={medal ? styles.medal(tierColor(medal)) : styles.position}>
        <Text style={medal ? styles.medalText : styles.positionText}>{entry.position}</Text>
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
          {entry.tagLine ? <Text style={styles.tag}> #{entry.tagLine}</Text> : null}
        </Text>
        <Text style={styles.meta}>
          {t('player.record', { wins: entry.wins, losses: entry.losses })} ·{' '}
          {percent(winRate(entry.wins, entry.losses))}
        </Text>
      </View>
      {entry.hotStreak ? <Icon name="flame" size={16} color={theme.colors.gold} /> : null}
      <Text style={styles.lp}>{t('player.lp', { lp: entry.lp })}</Text>
    </PressableScale>
  );
};

const ROW_OUTER = { marginHorizontal: 16, marginBottom: 8 } as const;

const LadderScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const { inset } = useLayout();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isOnline = useIsOnline();
  const isFocused = useIsFocused();
  const platform = usePlatform();
  const [queue, setQueue] = useState<LadderQueue>('solo');
  const [isPulling, setIsPulling] = useState(false);

  const query = useQuery({
    ...ladderOptions(platform, queue),
    select: (ladder) => ladder.entries,
    subscribed: isFocused,
  });

  const open = (entry: LadderEntry) => {
    router.push({
      pathname: '/player/[platform]/[puuid]',
      params: { platform, puuid: entry.puuid },
    });
  };
  const warm = (entry: LadderEntry) => {
    queryClient.prefetchQuery(profileOptions(platform, entry.puuid));
  };
  const pull = async () => {
    if (!isOnline) {
      return;
    }
    setIsPulling(true);
    try {
      await query.refetch();
    } finally {
      setIsPulling(false);
    }
  };

  const options = [
    { key: 'solo', label: t('player.queue.solo') },
    { key: 'flex', label: t('player.queue.flex') },
  ] as const;

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <ScreenTitle
        title={t('ladder.title')}
        subtitle={t('ladder.subtitle', { region: platformShort(platform) })}
        right={<RegionChip testID={TEST_IDS.ladder.regionButton} />}
      />
      <Segmented
        options={options}
        value={queue}
        onChange={setQueue}
        testID={TEST_IDS.ladder.segment}
      />
    </View>
  );

  if (query.data === undefined) {
    if (query.isPending && isOnline) {
      return (
        <View style={styles.root}>
          {header}
          <Pulse>
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <View key={row} style={styles.skeleton} />
            ))}
          </Pulse>
        </View>
      );
    }
    return (
      <View style={styles.root}>
        {header}
        <ErrorView
          problem={query.isPending ? OFFLINE : describeError(query.error, isOnline)}
          onRetry={() => {
            query.refetch();
          }}
          testID={TEST_IDS.ladder.errorScreen}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <FlashList
        testID={TEST_IDS.ladder.list}
        data={query.data}
        keyExtractor={keyExtractor}
        renderItem={({ item, index }) => (
          <LadderRow
            entry={item}
            testID={testIdFor(TEST_IDS.ladder.item, index)}
            onPress={open}
            onPressIn={warm}
          />
        )}
        refreshing={isPulling && isOnline}
        onRefresh={pull}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.empty}>{t('ladder.empty')}</Text>}
        contentContainerStyle={{ paddingBottom: theme.space.lg, paddingHorizontal: inset }}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  header: { gap: theme.space.md, padding: theme.space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  position: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  positionText: {
    fontSize: theme.font.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: theme.colors.textMuted,
  },
  medal: (color: string) => ({
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color,
  }),
  medalText: { fontSize: theme.font.body, fontWeight: '800', color: ON_TIER },
  text: { flex: 1, gap: 2 },
  name: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  tag: { fontWeight: '500', color: theme.colors.textMuted },
  meta: { fontSize: theme.font.small, color: theme.colors.textMuted },
  lp: {
    fontSize: theme.font.body,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: theme.colors.text,
  },
  empty: { padding: theme.space.lg, textAlign: 'center', color: theme.colors.textMuted },
  skeleton: {
    height: 68,
    marginHorizontal: theme.space.md,
    marginBottom: theme.space.sm,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
}));

export { LadderScreen };
