// The rows under the profile header for the chosen segment. Matches load with the screen
// (trends are computed from them); mastery and challenges load when their tab is opened.
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { InfiniteData } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import type { Challenges, Mastery, MatchPage, MatchSummary } from '@/api/riot';
import { computeInsights } from '@/features/insights/compute';
import type { Insights, Metric } from '@/features/insights/compute';
import { describeError, OFFLINE } from '@/lib/describe-error';
import type { Problem } from '@/lib/describe-error';
import { challengesOptions, masteryOptions, matchListOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';

type Segment = 'matches' | 'insights' | 'champions' | 'challenges';

type Row =
  | { type: 'match'; key: string; match: MatchSummary; index: number }
  | { type: 'summary'; key: string; insights: Insights }
  | { type: 'metric'; key: string; metric: Metric; index: number }
  | { type: 'mastery'; key: string; mastery: Mastery; index: number; topPoints: number }
  | { type: 'challengeTotal'; key: string; challenges: Challenges }
  | { type: 'challenge'; key: string; challenge: Challenges['top'][number]; index: number }
  | { type: 'note'; key: string; note: 'noMatches' | 'needMore' | 'noMastery' | 'noChallenges' };

type Footer = 'loading' | 'failed' | 'end' | null;

const MASTERY_ROWS = 40;
const MIN_GAMES_FOR_INSIGHTS = 3;

// Pages are cut by offset: a game finished between two page loads shifts every offset by
// one, so the next page can start with a match the previous one ended on.
const flatten = (data: InfiniteData<MatchPage>) => {
  const seen = new Set<string>();
  return data.pages
    .flatMap((page) => page.items)
    .filter((match) => {
      if (seen.has(match.id)) {
        return false;
      }
      seen.add(match.id);
      return true;
    });
};

const matchRows = (matches: MatchSummary[]): Row[] =>
  matches.length
    ? matches.map((match, index) => ({ type: 'match', key: match.id, match, index }))
    : [{ type: 'note', key: 'noMatches', note: 'noMatches' }];

const insightRows = (matches: MatchSummary[]): Row[] => {
  const insights = computeInsights(matches);
  if (insights.games < MIN_GAMES_FOR_INSIGHTS) {
    return [{ type: 'note', key: 'needMore', note: 'needMore' }];
  }
  return [
    { type: 'summary', key: 'summary', insights },
    ...insights.metrics.map((metric, index): Row => ({
      type: 'metric',
      key: metric.key,
      metric,
      index,
    })),
  ];
};

const masteryRows = (list: Mastery[]): Row[] => {
  const topPoints = list[0]?.points ?? 0;
  return list.length
    ? list.slice(0, MASTERY_ROWS).map((mastery, index) => ({
        type: 'mastery',
        key: String(mastery.championId),
        mastery,
        index,
        topPoints,
      }))
    : [{ type: 'note', key: 'noMastery', note: 'noMastery' }];
};

const challengeRows = (challenges: Challenges): Row[] =>
  challenges.total.max > 0 || challenges.top.length
    ? [
        { type: 'challengeTotal', key: 'total', challenges },
        ...challenges.top.map((challenge, index): Row => ({
          type: 'challenge',
          key: String(challenge.id),
          challenge,
          index,
        })),
      ]
    : [{ type: 'note', key: 'noChallenges', note: 'noChallenges' }];

type Section =
  | { state: 'loading' }
  | { state: 'failed'; problem: Problem; retry: () => void }
  | { state: 'ready'; rows: Row[]; footer: Footer };

const usePlayerSection = (platform: string, puuid: string, segment: Segment) => {
  const isFocused = useIsFocused();
  const isOnline = useIsOnline();

  const matches = useInfiniteQuery({
    ...matchListOptions(platform, puuid),
    select: flatten,
    subscribed: isFocused,
  });
  const mastery = useQuery({
    ...masteryOptions(platform, puuid),
    enabled: segment === 'champions',
    subscribed: isFocused,
  });
  const challenges = useQuery({
    ...challengesOptions(platform, puuid),
    enabled: segment === 'challenges',
    subscribed: isFocused,
  });

  const loadMore = () => {
    if (segment === 'matches' && matches.hasNextPage && !matches.isFetchingNextPage) {
      matches.fetchNextPage();
    }
  };

  // What a pull-to-refresh re-reads besides the profile.
  const refetch = () =>
    Promise.all([
      matches.refetch(),
      segment === 'champions' ? mastery.refetch() : null,
      segment === 'challenges' ? challenges.refetch() : null,
    ]);

  const bySegment = { matches, insights: matches, champions: mastery, challenges };
  const active = bySegment[segment];

  let section: Section;
  if (active.data === undefined) {
    if (active.isError) {
      section = {
        state: 'failed',
        problem: describeError(active.error, isOnline),
        retry: () => {
          active.refetch();
        },
      };
    } else if (!isOnline) {
      section = { state: 'failed', problem: OFFLINE, retry: () => {} };
    } else {
      section = { state: 'loading' };
    }
  } else if (segment === 'champions') {
    section = { state: 'ready', rows: masteryRows(mastery.data ?? []), footer: null };
  } else if (segment === 'challenges' && challenges.data) {
    section = { state: 'ready', rows: challengeRows(challenges.data), footer: null };
  } else if (segment === 'insights') {
    section = { state: 'ready', rows: insightRows(matches.data ?? []), footer: null };
  } else {
    let footer: Footer = null;
    if (matches.isFetchingNextPage) {
      footer = 'loading';
    } else if (matches.isFetchNextPageError) {
      footer = 'failed';
    } else if (!matches.hasNextPage && (matches.data?.length ?? 0) > 0) {
      footer = 'end';
    }
    section = { state: 'ready', rows: matchRows(matches.data ?? []), footer };
  }

  return { section, loadMore, refetch };
};

export { usePlayerSection };
export type { Row, Segment };
