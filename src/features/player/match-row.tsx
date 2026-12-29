// One game in a player's history. No entering animation on purpose: rows are recycled by
// the list, and an animation would replay on every recycle while scrolling.
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { MatchSummary, StaticData } from '@/api/riot';
import { PressableScale } from '@/components/ui/pressable-scale';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { championIcon, championName, itemIcon } from '@/lib/ddragon';
import { duration, kdaRatio, positionName, queueName, timeAgo } from '@/lib/format';

type Props = {
  match: MatchSummary;
  assets: StaticData | undefined;
  testID: string;
  onPress: (match: MatchSummary) => void;
  onPressIn: (match: MatchSummary) => void;
};

type Result = 'victory' | 'defeat' | 'remake';

const ICON = 50;
const ITEM = 22;

const MatchRow = ({ match, assets, testID, onPress, onPressIn }: Props) => {
  const { t } = useTranslation();
  let result: Result = match.win ? 'victory' : 'defeat';
  if (match.remake) {
    result = 'remake';
  }
  const resultLabel = t(`match.${result}`);
  const champion = championName(assets, match.championId);
  const kda = `${match.kills} / ${match.deaths} / ${match.assists}`;
  const meta = [positionName(match.position), duration(match.durationSec), timeAgo(match.endedAt)]
    .filter(Boolean)
    .join(' · ');

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={`${resultLabel}, ${champion}, ${kda}, ${queueName(match.queueId)}`}
      onPress={() => {
        onPress(match);
      }}
      onPressIn={() => {
        onPressIn(match);
      }}
      outerStyle={OUTER}
      style={styles.card}
    >
      <View style={styles.stripe(result)} />
      <View>
        <RemoteIcon
          uri={championIcon(assets, match.championId)}
          size={ICON}
          recyclingKey={match.id}
        />
        <Text style={styles.level}>{match.champLevel}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={styles.title} numberOfLines={1}>
          <Text style={styles.result(result)}>{resultLabel}</Text>
          {` · ${queueName(match.queueId)}`}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
        <View style={styles.items}>
          {match.items.map((item, slot) => (
            <RemoteIcon
              // Slots are positions in the inventory: the same item can sit in two.
              key={slot}
              uri={itemIcon(assets, item)}
              size={ITEM}
              recyclingKey={`${match.id}:${slot}`}
            />
          ))}
        </View>
      </View>
      <View style={styles.right}>
        <Text style={styles.kda}>{kda}</Text>
        <Text style={styles.meta}>
          {t('match.kda', { ratio: kdaRatio(match.kills, match.deaths, match.assists).toFixed(1) })}
        </Text>
        <Text style={styles.meta}>{t('match.csPerMin', { value: match.csPerMin.toFixed(1) })}</Text>
      </View>
    </PressableScale>
  );
};

const OUTER = { marginHorizontal: 16, marginBottom: 8 } as const;

const styles = StyleSheet.create((theme) => {
  const resultColor = (result: Result) => {
    if (result === 'remake') {
      return theme.colors.textMuted;
    }
    return result === 'victory' ? theme.colors.win : theme.colors.loss;
  };
  return {
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.md,
      padding: theme.space.md,
      paddingLeft: theme.space.md + 4,
      borderRadius: theme.radius.lg,
      overflow: 'hidden',
      backgroundColor: theme.colors.surface,
    },
    stripe: (result: Result) => ({
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
      backgroundColor: resultColor(result),
    }),
    level: {
      position: 'absolute',
      right: -4,
      bottom: -4,
      minWidth: 20,
      overflow: 'hidden',
      paddingHorizontal: 4,
      borderRadius: theme.radius.sm,
      textAlign: 'center',
      fontSize: theme.font.caption,
      fontWeight: '700',
      color: theme.colors.text,
      backgroundColor: theme.colors.raised,
    },
    middle: { flex: 1, gap: theme.space.xs },
    title: { fontSize: theme.font.small, fontWeight: '600', color: theme.colors.text },
    result: (result: Result) => ({ fontWeight: '800', color: resultColor(result) }),
    meta: { fontSize: theme.font.caption, color: theme.colors.textMuted },
    items: { flexDirection: 'row', gap: 3 },
    right: { alignItems: 'flex-end', gap: 2 },
    kda: {
      fontSize: theme.font.body,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
      color: theme.colors.text,
    },
  };
});

export { MatchRow };
