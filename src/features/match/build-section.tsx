// How one player built their champion in this game: which ability they took at each
// level, which they maxed first, and what they bought on each trip to the shop.
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Build, MatchDetail, StaticData } from '@/api/riot';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Pulse } from '@/components/ui/pulse';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { abilityIcon, championIcon, championName, itemIcon } from '@/lib/ddragon';
import { duration } from '@/lib/format';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { buildsOptions, championOptions } from '@/queries/riot';
import { MIN_TOUCH } from '@/theme/tokens';

const KEYS = ['Q', 'W', 'E', 'R'];
const ULTIMATE = 4;
const CELL = 26;
// Purchases this close together were one trip to the shop.
const VISIT_SECONDS = 45;

// The basic abilities in the order the player maxed them: whichever reached three points
// first leads, which also holds for a short game where nothing reached five.
const maxOrder = (skillOrder: number[]) => {
  const reached = [1, 2, 3].map((slot) => {
    let points = 0;
    let third = Number.POSITIVE_INFINITY;
    skillOrder.forEach((taken, level) => {
      if (taken === slot) {
        points += 1;
        if (points === 3) {
          third = level;
        }
      }
    });
    return { slot, points, third };
  });
  return reached
    .filter((entry) => entry.points > 0)
    .sort((a, b) => a.third - b.third || b.points - a.points)
    .map((entry) => entry.slot);
};

const visits = (purchases: Build['purchases']) => {
  const groups: { at: number; items: number[] }[] = [];
  for (const purchase of purchases) {
    const current = groups.at(-1);
    if (current && purchase.at - current.at <= VISIT_SECONDS) {
      current.items.push(purchase.itemId);
    } else {
      groups.push({ at: purchase.at, items: [purchase.itemId] });
    }
  }
  return groups;
};

type DetailProps = {
  build: Build;
  championId: number;
  finalItems: number[];
  assets: StaticData | undefined;
};

const BuildDetail = ({ build, championId, finalItems, assets }: DetailProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  // Ability pictures come with the champion's record; until it arrives the letters do.
  const { data: champion } = useQuery(
    championOptions(assets?.version, assets?.champions[String(championId)]?.image),
  );
  const order = maxOrder(build.skillOrder);
  const sequence = build.skillOrder.map((slot) => KEYS[slot - 1] ?? '?');

  if (build.skillOrder.length === 0 && build.purchases.length === 0) {
    return <Text style={styles.muted}>{t('match.noBuild')}</Text>;
  }

  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.detail}>
      <View style={styles.block}>
        <View style={styles.blockHead}>
          <Text style={styles.label}>{t('match.skillOrder')}</Text>
          <View
            style={styles.priority}
            accessible
            accessibilityLabel={`${t('match.maxOrder')}: ${order.map((slot) => KEYS[slot - 1]).join(', ')}`}
          >
            <Text style={styles.muted}>{t('match.maxOrder')}</Text>
            {order.map((slot, position) => (
              <View key={slot} style={styles.priorityStep}>
                {position > 0 ? (
                  <Icon name="chevronRight" size={12} color={theme.colors.textMuted} />
                ) : null}
                <Text
                  testID={testIdFor(TEST_IDS.match.buildOrderText, position)}
                  style={styles.key}
                >
                  {KEYS[slot - 1]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View
          style={styles.grid}
          accessible
          accessibilityLabel={t('match.skillSequence', { sequence: sequence.join(', ') })}
        >
          <View style={styles.rowLabels}>
            {KEYS.map((key, row) => {
              const spell = champion?.spells[row];
              return (
                <View key={key} style={styles.rowLabel}>
                  {spell && assets ? (
                    <RemoteIcon uri={abilityIcon(assets.version, spell.image.full)} size={CELL} />
                  ) : null}
                  <Text style={styles.key}>{key}</Text>
                </View>
              );
            })}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.rows}>
              {KEYS.map((key, row) => (
                <View key={key} style={styles.row}>
                  {build.skillOrder.map((slot, level) => {
                    const taken = slot === row + 1;
                    return (
                      // Levels never reorder, so the position is the key.
                      <View key={level} style={styles.cell(taken, row + 1 === ULTIMATE)}>
                        {taken ? (
                          <Text style={styles.cellLabel(row + 1 === ULTIMATE)}>{level + 1}</Text>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>{t('match.purchases')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.visits}
        >
          {visits(build.purchases).map((visit, position) => (
            <View
              // Visits are in time order and never reorder.
              key={position}
              testID={testIdFor(TEST_IDS.match.purchaseItem, position)}
              style={styles.visit}
              accessible
              accessibilityLabel={t('match.purchaseGroup', {
                time: duration(visit.at),
                count: visit.items.length,
              })}
            >
              {position > 0 ? (
                <Icon name="chevronRight" size={14} color={theme.colors.textMuted} />
              ) : null}
              <View style={styles.visitBody}>
                <View style={styles.visitItems}>
                  {visit.items.map((itemId, slot) => (
                    <RemoteIcon key={slot} uri={itemIcon(assets, itemId)} size={32} />
                  ))}
                </View>
                <Text style={styles.time}>{duration(visit.at)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>{t('match.finalBuild')}</Text>
        <View style={styles.visitItems}>
          {finalItems
            .filter((itemId) => itemId > 0)
            .map((itemId, slot) => (
              <RemoteIcon key={slot} uri={itemIcon(assets, itemId)} size={36} />
            ))}
        </View>
      </View>
    </Animated.View>
  );
};

type Props = {
  match: MatchDetail;
  platform: string;
  assets: StaticData | undefined;
  // The player the match was opened from, chosen to begin with.
  focus: string | undefined;
};

const BuildSection = ({ match, platform, assets, focus }: Props) => {
  const { t } = useTranslation();
  const focused = match.participants.findIndex((p) => p.puuid === focus);
  const [selected, setSelected] = useState(Math.max(0, focused));
  const query = useQuery(buildsOptions(platform, match.id));
  const player = match.participants[selected];
  // Participants are listed in the game's own order, which is how builds are numbered.
  const build = query.data?.builds.find((entry) => entry.participantId === selected + 1);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('match.build')}
        </Text>
        <Text style={styles.muted}>{t('match.buildHint')}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.players}
      >
        {match.participants.map((participant, index) => {
          const isSelected = index === selected;
          const champion = championName(assets, participant.championId);
          return (
            <PressableScale
              // By position: bots in a co-op game all share one puuid.
              key={index}
              testID={testIdFor(TEST_IDS.match.buildPlayerButton, index)}
              haptic
              accessibilityLabel={t('match.buildPlayer', {
                name: participant.gameName || champion,
                champion,
              })}
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                setSelected(index);
              }}
              style={styles.player(isSelected, participant.teamId === 100)}
            >
              <RemoteIcon uri={championIcon(assets, participant.championId)} size={36} round />
            </PressableScale>
          );
        })}
      </ScrollView>

      {query.isPending ? (
        <Pulse>
          <View style={styles.placeholder} />
        </Pulse>
      ) : null}
      {query.isError ? (
        <View style={styles.failed}>
          <Text style={styles.muted}>{t('match.buildFailed')}</Text>
          <PressableScale
            testID={TEST_IDS.match.buildRetryButton}
            onPress={() => {
              query.refetch();
            }}
            style={styles.retry}
          >
            <Text style={styles.retryLabel}>{t('action.retry')}</Text>
          </PressableScale>
        </View>
      ) : null}
      {query.data && player && build ? (
        <BuildDetail
          // A fresh fade and scroll position for each player.
          key={selected}
          build={build}
          championId={player.championId}
          finalItems={player.items}
          assets={assets}
        />
      ) : null}
      {query.data && !build ? <Text style={styles.muted}>{t('match.noBuild')}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  head: { gap: theme.space.xs },
  heading: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  muted: { fontSize: theme.font.small, color: theme.colors.textMuted },
  bleed: { marginHorizontal: -theme.space.md },
  players: { gap: theme.space.xs, paddingHorizontal: theme.space.md },
  player: (selected: boolean, blue: boolean) => {
    const side = blue ? theme.colors.win : theme.colors.loss;
    return {
      width: MIN_TOUCH,
      height: MIN_TOUCH,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: MIN_TOUCH / 2,
      borderWidth: 2,
      borderColor: selected ? side : 'transparent',
      opacity: selected ? 1 : 0.6,
    };
  },
  placeholder: { height: 180, borderRadius: theme.radius.md, backgroundColor: theme.colors.raised },
  failed: { gap: theme.space.xs, alignItems: 'flex-start' },
  retry: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  retryLabel: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.accent },
  detail: { gap: theme.space.lg },
  block: { gap: theme.space.sm },
  blockHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: {
    fontSize: theme.font.caption,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
  },
  priority: { flexDirection: 'row', alignItems: 'center', gap: theme.space.xs },
  priorityStep: { flexDirection: 'row', alignItems: 'center', gap: theme.space.xs },
  key: { fontSize: theme.font.small, fontWeight: '800', color: theme.colors.text },
  grid: { flexDirection: 'row', gap: theme.space.sm },
  rowLabels: { gap: 3 },
  rowLabel: { flexDirection: 'row', alignItems: 'center', gap: theme.space.xs, height: CELL },
  rows: { gap: 3 },
  row: { flexDirection: 'row', gap: 3 },
  cell: (taken: boolean, ultimate: boolean) => {
    const filled = ultimate ? theme.colors.highlight : theme.colors.accent;
    return {
      width: CELL,
      height: CELL,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.sm,
      backgroundColor: taken ? filled : theme.colors.raised,
    };
  },
  cellLabel: (ultimate: boolean) => ({
    fontSize: theme.font.caption,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: ultimate ? theme.colors.background : theme.colors.onAccent,
  }),
  visits: { alignItems: 'flex-start', gap: theme.space.sm, paddingHorizontal: theme.space.md },
  visit: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.space.sm },
  visitBody: { gap: theme.space.xs, alignItems: 'center' },
  visitItems: { flexDirection: 'row', gap: theme.space.xs },
  time: {
    fontSize: theme.font.caption,
    fontVariant: ['tabular-nums'],
    color: theme.colors.textMuted,
  },
}));

export { BuildSection, maxOrder, visits };
