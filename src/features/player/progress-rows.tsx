// Rows for the Champions and Challenges tabs.
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Challenges, Mastery, StaticData } from '@/api/riot';
import { ProgressBar } from '@/components/ui/progress-bar';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { championIcon, championName } from '@/lib/ddragon';
import { compact, percent, timeAgo, titleCase } from '@/lib/format';
import { ON_TIER, tierColor } from '@/theme/tokens';

type MasteryProps = {
  mastery: Mastery;
  index: number;
  topPoints: number;
  assets: StaticData | undefined;
  testID: string;
};

const MasteryRow = ({ mastery, index, topPoints, assets, testID }: MasteryProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const name = championName(assets, mastery.championId);
  return (
    <View style={styles.card} testID={testID} accessible>
      <View style={styles.row}>
        <Text style={styles.position}>{index + 1}</Text>
        <RemoteIcon
          uri={championIcon(assets, mastery.championId)}
          size={44}
          recyclingKey={String(mastery.championId)}
        />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.meta}>
            {t('mastery.level', { level: mastery.level })} · {timeAgo(mastery.lastPlayedAt)}
          </Text>
        </View>
        <Text style={styles.points}>
          {t('mastery.points', { points: compact(mastery.points) })}
        </Text>
      </View>
      <ProgressBar
        value={topPoints > 0 ? mastery.points / topPoints : 0}
        color={theme.colors.accent}
        height={4}
      />
    </View>
  );
};

// A percentile of 0.02 means "better than 98% of players".
const topPercent = (percentile: number) => percent(Math.max(0.01, percentile));

const ChallengeTotalCard = ({ challenges }: { challenges: Challenges }) => {
  const { t } = useTranslation();
  const { total, categories } = challenges;
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.caption}>{t('challenges.total')}</Text>
          <Text style={styles.big}>
            {compact(total.current)}
            <Text style={styles.meta}> / {compact(total.max)}</Text>
          </Text>
        </View>
        <View style={styles.levelPill(tierColor(total.level))}>
          <Text style={styles.levelText}>{titleCase(total.level)}</Text>
        </View>
      </View>
      <ProgressBar
        value={total.max > 0 ? total.current / total.max : 0}
        color={tierColor(total.level)}
      />
      <View style={styles.categories}>
        {categories.map((category) => (
          <View key={category.key} style={styles.category}>
            <View style={styles.categoryHead}>
              <Text style={styles.meta}>
                {t(`challenges.category.${category.key}`, { defaultValue: category.key })}
              </Text>
              <Text style={styles.meta}>{compact(category.current)}</Text>
            </View>
            <ProgressBar
              value={category.max > 0 ? category.current / category.max : 0}
              color={tierColor(category.level)}
              height={4}
            />
          </View>
        ))}
      </View>
    </View>
  );
};

type ChallengeProps = { challenge: Challenges['top'][number]; testID: string };

const ChallengeRow = ({ challenge, testID }: ChallengeProps) => {
  const { t } = useTranslation();
  const color = tierColor(challenge.level);
  return (
    <View style={styles.card} testID={testID} accessible>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {challenge.name}
          </Text>
          {challenge.description ? (
            <Text style={styles.meta} numberOfLines={2}>
              {challenge.description}
            </Text>
          ) : null}
        </View>
        <View style={styles.levelPill(color)}>
          <Text style={styles.levelText}>{titleCase(challenge.level)}</Text>
        </View>
      </View>
      <ProgressBar
        value={challenge.nextValue > 0 ? challenge.value / challenge.nextValue : 1}
        color={color}
        height={4}
      />
      <View style={styles.categoryHead}>
        <Text style={styles.meta}>
          {compact(challenge.value)}
          {challenge.nextValue > 0 ? ` / ${compact(challenge.nextValue)}` : ''}
        </Text>
        <Text style={styles.meta}>
          {t('challenges.top', { percent: topPercent(challenge.percentile) })}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: {
    gap: theme.space.sm,
    marginHorizontal: theme.space.md,
    marginBottom: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space.md },
  position: {
    width: 22,
    textAlign: 'center',
    fontSize: theme.font.small,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: theme.colors.textMuted,
  },
  text: { flex: 1, gap: 2 },
  title: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  meta: { fontSize: theme.font.small, fontWeight: '400', color: theme.colors.textMuted },
  points: {
    fontSize: theme.font.small,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: theme.colors.text,
  },
  caption: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
  },
  big: { fontSize: theme.font.title, fontWeight: '800', color: theme.colors.text },
  levelPill: (color: string) => ({
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.xs,
    borderRadius: theme.radius.pill,
    backgroundColor: color,
  }),
  levelText: { fontSize: theme.font.caption, fontWeight: '800', color: ON_TIER },
  categories: { gap: theme.space.sm },
  category: { gap: theme.space.xs },
  categoryHead: { flexDirection: 'row', justifyContent: 'space-between' },
}));

export { ChallengeRow, ChallengeTotalCard, MasteryRow };
