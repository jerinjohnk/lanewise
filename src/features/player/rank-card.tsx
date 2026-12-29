// One ranked queue: the tier's crest inside a win-rate ring in the tier's colour, with the
// rank and the record beside it.
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Rank } from '@/api/riot';
import { Icon } from '@/components/ui/icon';
import { Ring } from '@/components/ui/ring';
import { rankEmblem } from '@/lib/emblems';
import { percent, rankLabel, winRate } from '@/lib/format';
import { tierColor } from '@/theme/tokens';

const EMBLEM = 48;

type Props = { queue: 'solo' | 'flex'; rank: Rank | undefined };

const RankCard = ({ queue, rank }: Props) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const rate = rank ? winRate(rank.wins, rank.losses) : 0;
  const color = tierColor(rank?.tier);
  const emblem = rankEmblem(rank?.tier);
  const title = rank ? rankLabel(rank.tier, rank.division) : t('player.unranked');

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={
        rank
          ? `${t(`player.queue.${queue}`)}: ${title}, ${t('player.lp', { lp: rank.lp })}, ${t('player.winRate', { rate: percent(rate) })}${rank.hotStreak ? `, ${t('player.hotStreak')}` : ''}`
          : `${t(`player.queue.${queue}`)}: ${title}`
      }
    >
      <View style={styles.top}>
        <Text style={styles.queue}>{t(`player.queue.${queue}`)}</Text>
        {rank?.hotStreak ? <Icon name="flame" size={16} color={theme.colors.gold} /> : null}
      </View>
      <View style={styles.body}>
        <Ring value={rate} size={EMBLEM + 16} color={color} trackColor={theme.colors.raised}>
          {emblem ? (
            <Image source={emblem} style={styles.emblem} contentFit="contain" />
          ) : (
            <Text style={styles.rate}>{rank ? percent(rate) : '–'}</Text>
          )}
        </Ring>
        <View style={styles.text}>
          <Text style={styles.tier} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {title}
          </Text>
          {rank ? (
            <>
              <Text style={styles.detail}>{t('player.lp', { lp: rank.lp })}</Text>
              <Text style={styles.detail}>
                {t('player.record', { wins: rank.wins, losses: rank.losses })}
                {emblem ? ` · ${percent(rate)}` : ''}
              </Text>
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: {
    flex: 1,
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  queue: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
  },
  body: { flexDirection: 'row', alignItems: 'center', gap: theme.space.sm },
  emblem: { width: EMBLEM, height: EMBLEM },
  rate: { fontSize: theme.font.small, fontWeight: '800', color: theme.colors.text },
  text: { flex: 1, gap: 1 },
  tier: { fontSize: theme.font.body, fontWeight: '800', color: theme.colors.text },
  detail: { fontSize: theme.font.caption, color: theme.colors.textMuted },
}));

export { RankCard };
