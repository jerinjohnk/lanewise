// One player on the scoreboard. Opens that player's profile.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { Participant, StaticData } from '@/api/riot';
import { PressableScale } from '@/components/ui/pressable-scale';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { championIcon, championName } from '@/lib/ddragon';
import { compact } from '@/lib/format';
import { MIN_TOUCH } from '@/theme/tokens';

type Props = {
  player: Participant;
  assets: StaticData | undefined;
  // Share of the highest damage in the game, 0 to 1.
  damageShare: number;
  side: 'blue' | 'red';
  highlighted: boolean;
  testID: string;
  onPress: (player: Participant) => void;
};

const ScoreboardRow = ({
  player,
  assets,
  damageShare,
  side,
  highlighted,
  testID,
  onPress,
}: Props) => {
  const kda = `${player.kills} / ${player.deaths} / ${player.assists}`;
  const champion = championName(assets, player.championId);
  const name = player.gameName || champion;
  const isPlayer = player.puuid.length > 8;
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={`${name}, ${champion}, ${kda}`}
      // Bots have no profile to open.
      disabled={!isPlayer}
      onPress={() => {
        onPress(player);
      }}
      style={highlighted ? styles.rowHighlighted : styles.row}
    >
      <RemoteIcon uri={championIcon(assets, player.championId)} size={36} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.damageTrack}>
          <View style={styles.damage(side, damageShare)} />
        </View>
      </View>
      <View style={styles.numbers}>
        <Text style={styles.kda}>{kda}</Text>
        <Text style={styles.meta}>
          {player.cs} CS · {compact(player.damage)}
        </Text>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create((theme) => {
  const row = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    minHeight: MIN_TOUCH + 8,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
  } as const;
  return {
    row,
    rowHighlighted: { ...row, backgroundColor: theme.colors.raised },
    text: { flex: 1, gap: 6 },
    name: { fontSize: theme.font.small, fontWeight: '600', color: theme.colors.text },
    damageTrack: { height: 4, borderRadius: 2, backgroundColor: theme.colors.raised },
    damage: (side: 'blue' | 'red', share: number) => ({
      height: 4,
      borderRadius: 2,
      width: `${Math.round(Math.min(1, Math.max(0, share)) * 100)}%`,
      backgroundColor: side === 'blue' ? theme.colors.win : theme.colors.loss,
    }),
    numbers: { alignItems: 'flex-end', gap: 2 },
    kda: {
      fontSize: theme.font.small,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      color: theme.colors.text,
    },
    meta: { fontSize: theme.font.caption, color: theme.colors.textMuted },
  };
});

export { ScoreboardRow };
