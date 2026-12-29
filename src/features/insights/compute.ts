// Habit trends, computed on the device from matches already in the cache: no extra
// requests. These describe what happened in finished games. Lanewise never estimates a
// hidden rating and never tells a player what to do inside a live game.
import type { MatchSummary } from '@/api/riot';
import { kdaRatio } from '@/lib/format';

type MetricKey = 'cs' | 'vision' | 'deaths' | 'kp' | 'damage';

type Metric = {
  key: MetricKey;
  // Oldest first, one value per game: the bars of the chart.
  series: number[];
  average: number;
  // Recent half against the older half, as a ratio (0.12 = 12% higher). Null with too
  // few games to compare.
  change: number | null;
  // Whether a higher number is the better one.
  higherIsBetter: boolean;
};

type Insights = {
  games: number;
  wins: number;
  kda: number;
  // Newest first, for the form strip.
  form: boolean[];
  metrics: Metric[];
  // The metric that moved most, in each direction.
  strongest: MetricKey | null;
  weakest: MetricKey | null;
};

const mean = (values: number[]) =>
  values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;

// Draft, ranked solo, blind, ranked flex, Swiftplay, Quickplay, Clash.
const RIFT_QUEUES = new Set([400, 420, 430, 440, 480, 490, 700]);

const MIN_GAMES_FOR_TREND = 6;
// Changes smaller than this are noise, not a trend.
const NOTABLE = 0.05;

const PICK: Record<MetricKey, (m: MatchSummary) => number> = {
  cs: (m) => m.csPerMin,
  vision: (m) => m.visionPerMin,
  deaths: (m) => m.deaths,
  kp: (m) => m.killParticipation,
  damage: (m) => m.damagePerMin,
};
const HIGHER_IS_BETTER: Record<MetricKey, boolean> = {
  cs: true,
  vision: true,
  deaths: false,
  kp: true,
  damage: true,
};
const KEYS: MetricKey[] = ['cs', 'vision', 'deaths', 'kp', 'damage'];

const computeInsights = (matches: MatchSummary[]): Insights => {
  // Remakes end in the first minutes and would drag every average down. Other modes
  // (ARAM, Arena, URF) have no lanes or wards to compare with a Summoner's Rift game.
  const played = matches.filter((m) => !m.remake && RIFT_QUEUES.has(m.queueId));
  const oldestFirst = [...played].sort((a, b) => a.endedAt - b.endedAt);

  const metrics = KEYS.map((key): Metric => {
    const series = oldestFirst.map(PICK[key]);
    let change: number | null = null;
    if (series.length >= MIN_GAMES_FOR_TREND) {
      const half = Math.floor(series.length / 2);
      const older = mean(series.slice(0, half));
      const recent = mean(series.slice(series.length - half));
      change = older > 0 ? (recent - older) / older : null;
    }
    return { key, series, average: mean(series), change, higherIsBetter: HIGHER_IS_BETTER[key] };
  });

  // "Improvement" is a rise for most metrics and a fall for deaths.
  const improvement = (metric: Metric) => {
    if (metric.change === null) {
      return 0;
    }
    return metric.higherIsBetter ? metric.change : -metric.change;
  };
  const ranked = [...metrics].sort((a, b) => improvement(b) - improvement(a));
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];

  const totals = played.reduce(
    (sum, m) => ({ k: sum.k + m.kills, d: sum.d + m.deaths, a: sum.a + m.assists }),
    { k: 0, d: 0, a: 0 },
  );

  return {
    games: played.length,
    wins: played.filter((m) => m.win).length,
    kda: played.length ? kdaRatio(totals.k, totals.d, totals.a) : 0,
    form: [...oldestFirst].reverse().map((m) => m.win),
    metrics,
    strongest: best && improvement(best) > NOTABLE ? best.key : null,
    weakest: worst && improvement(worst) < -NOTABLE ? worst.key : null,
  };
};

export { computeInsights };
export type { Insights, Metric, MetricKey };
