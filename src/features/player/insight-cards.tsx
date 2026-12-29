// Trends: a summary of the recent games, then one chart per habit.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/components/ui/icon';
import type { Insights, Metric, MetricKey } from '@/features/insights/compute';
import { compact, percent } from '@/lib/format';

import { BarChart } from './bar-chart';

const formatMetric = (key: MetricKey, value: number) => {
  if (key === 'kp') {
    return percent(value);
  }
  if (key === 'damage') {
    return compact(value);
  }
  return value.toFixed(key === 'vision' ? 2 : 1);
};

const FORM_DOTS = 20;

const SummaryCard = ({ insights }: { insights: Insights }) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const rate = insights.games ? insights.wins / insights.games : 0;
  const form = insights.form.slice(0, FORM_DOTS);

  return (
    <View style={styles.card}>
      <Text style={styles.caption}>{t('insights.summary', { games: insights.games })}</Text>
      <View style={styles.stats}>
        <Text style={styles.big}>{t('insights.wins', { rate: percent(rate) })}</Text>
        <Text style={styles.big}>{t('insights.kda', { ratio: insights.kda.toFixed(1) })}</Text>
      </View>
      <View
        style={styles.form}
        accessible
        accessibilityLabel={`${t('insights.form')}: ${form.map((win) => (win ? 'W' : 'L')).join(' ')}`}
      >
        {form.map((win, index) => (
          // Positional: the strip is redrawn whole when a new game arrives.
          <View key={index} style={styles.dot(win)} />
        ))}
      </View>
      {insights.strongest ? (
        <View style={styles.line}>
          <Icon name="arrowUp" size={16} color={theme.colors.win} />
          <Text style={styles.lineText}>
            {t('insights.improved', { metric: t(`insights.metric.${insights.strongest}`) })}
          </Text>
        </View>
      ) : null}
      {insights.weakest ? (
        <View style={styles.line}>
          <Icon name="arrowDown" size={16} color={theme.colors.loss} />
          <Text style={styles.lineText}>
            {t('insights.slipped', { metric: t(`insights.metric.${insights.weakest}`) })}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

// Smaller changes read as "steady": they are within normal game-to-game noise.
const STEADY = 0.03;

const MetricCard = ({ metric, index }: { metric: Metric; index: number }) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [selected, setSelected] = useState<number | null>(null);
  const title = t(`insights.metric.${metric.key}`);
  const count = metric.series.length;

  const picked = selected !== null ? metric.series[selected] : undefined;
  const value = formatMetric(metric.key, picked ?? metric.average);
  const caption =
    selected !== null ? t('insights.game', { index: selected + 1, count }) : t('insights.average');

  const change = metric.change;
  const steady = change === null || Math.abs(change) < STEADY;
  const good = change !== null && change > 0 === metric.higherIsBetter;
  let trendColor: string = theme.colors.textMuted;
  if (!steady) {
    trendColor = good ? theme.colors.win : theme.colors.loss;
  }

  return (
    <View style={styles.card}>
      <View style={styles.metricHeader}>
        <View style={styles.metricText}>
          <Text style={styles.caption}>{title}</Text>
          <View style={styles.valueRow}>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.valueCaption}>{caption}</Text>
          </View>
        </View>
        {change !== null ? (
          <View style={styles.trend}>
            {steady ? null : (
              <Icon name={change > 0 ? 'arrowUp' : 'arrowDown'} size={14} color={trendColor} />
            )}
            <Text style={[styles.trendText, { color: trendColor }]}>
              {steady ? t('insights.steady') : percent(Math.abs(change))}
            </Text>
          </View>
        ) : null}
      </View>
      <BarChart
        series={metric.series}
        color={theme.colors.accent}
        selected={selected}
        onSelect={setSelected}
        delay={index * 70}
        accessibilityLabel={`${title}: ${formatMetric(metric.key, metric.average)} ${t('insights.average')}`}
      />
      {change !== null && !steady ? (
        <Text style={styles.footnote}>{t('insights.vsEarlier')}</Text>
      ) : null}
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
  caption: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
  },
  stats: { flexDirection: 'row', gap: theme.space.lg },
  big: { fontSize: theme.font.title, fontWeight: '800', color: theme.colors.text },
  form: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  dot: (win: boolean) => ({
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: win ? theme.colors.win : theme.colors.loss,
  }),
  line: { flexDirection: 'row', alignItems: 'center', gap: theme.space.sm },
  lineText: { flex: 1, fontSize: theme.font.small, color: theme.colors.text },
  metricHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.space.md },
  metricText: { flex: 1, gap: 2 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: theme.space.sm },
  value: {
    fontSize: theme.font.display - 4,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: theme.colors.text,
  },
  valueCaption: { fontSize: theme.font.small, color: theme.colors.textMuted },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.xs,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.raised,
  },
  trendText: { fontSize: theme.font.small, fontWeight: '700' },
  footnote: { fontSize: theme.font.caption, color: theme.colors.textMuted, textAlign: 'right' },
}));

export { MetricCard, SummaryCard };
