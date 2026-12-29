// Every key comes from the factory and every request is a `queryOptions` object, so
// useQuery, prefetchQuery and setQueryData always agree on key and types.
// staleTime follows how fast each thing really changes, which is what keeps the app
// inside Riot's rate limits: a finished match never changes, a rank changes per game.
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { fetchChampion } from '@/api/champion';
import {
  fetchBuilds,
  fetchChallenges,
  fetchClash,
  fetchLadder,
  fetchMastery,
  fetchMatch,
  fetchMatchPage,
  fetchProfile,
  fetchRotation,
  fetchStaticData,
  fetchStatus,
} from '@/api/riot';
import type { LadderQueue, MatchPage } from '@/api/riot';

import { persisted } from './cache-time';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const riotKeys = {
  all: ['riot'] as const,
  staticData: () => [...riotKeys.all, 'static'] as const,
  player: (platform: string, puuid: string) =>
    [...riotKeys.all, 'player', platform, puuid] as const,
  profile: (platform: string, puuid: string) =>
    [...riotKeys.player(platform, puuid), 'profile'] as const,
  matches: (platform: string, puuid: string) =>
    [...riotKeys.player(platform, puuid), 'matches'] as const,
  mastery: (platform: string, puuid: string) =>
    [...riotKeys.player(platform, puuid), 'mastery'] as const,
  challenges: (platform: string, puuid: string) =>
    [...riotKeys.player(platform, puuid), 'challenges'] as const,
  match: (platform: string, id: string) => [...riotKeys.all, 'match', platform, id] as const,
  builds: (platform: string, id: string) =>
    [...riotKeys.all, 'match', platform, id, 'builds'] as const,
  champion: (version: string, id: string) => [...riotKeys.all, 'champion', version, id] as const,
  ladder: (platform: string, queue: LadderQueue) =>
    [...riotKeys.all, 'ladder', platform, queue] as const,
  rotation: (platform: string) => [...riotKeys.all, 'rotation', platform] as const,
  status: (platform: string) => [...riotKeys.all, 'status', platform] as const,
  clash: (platform: string) => [...riotKeys.all, 'clash', platform] as const,
};

// Champion names and the asset version: needed by almost every row, changes per patch.
const staticDataOptions = () =>
  queryOptions({
    queryKey: riotKeys.staticData(),
    queryFn: ({ signal }) => fetchStaticData(signal),
    // The server's stand-in table (sent when the CDN is down) is replaced quickly.
    staleTime: (query) => (query.state.data?.partial ? MINUTE : 12 * HOUR),
    ...persisted,
  });

const profileOptions = (platform: string, puuid: string) =>
  queryOptions({
    queryKey: riotKeys.profile(platform, puuid),
    queryFn: ({ signal }) => fetchProfile(platform, puuid, signal),
    staleTime: 2 * MINUTE,
    ...persisted,
  });

const matchListOptions = (platform: string, puuid: string) =>
  infiniteQueryOptions({
    queryKey: riotKeys.matches(platform, puuid),
    queryFn: ({ pageParam, signal }) => fetchMatchPage(platform, puuid, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last: MatchPage) => last.nextStart ?? undefined,
    staleTime: MINUTE,
    ...persisted,
  });

const matchOptions = (platform: string, id: string) =>
  queryOptions({
    queryKey: riotKeys.match(platform, id),
    queryFn: ({ signal }) => fetchMatch(platform, id, signal),
    staleTime: Infinity,
  });

// Ability order and purchases for all ten players: one request, and it never changes.
const buildsOptions = (platform: string, id: string) =>
  queryOptions({
    queryKey: riotKeys.builds(platform, id),
    queryFn: ({ signal }) => fetchBuilds(platform, id, signal),
    staleTime: Infinity,
  });

// A champion's record is fixed for a patch: the version is part of the key, so a new
// patch is a new entry and the old one is never refetched.
const championOptions = (version: string | undefined, id: string | undefined) =>
  queryOptions({
    queryKey: riotKeys.champion(version ?? '', id ?? ''),
    queryFn: ({ signal }) => fetchChampion(version ?? '', id ?? '', signal),
    enabled: Boolean(version && id),
    staleTime: Infinity,
    ...persisted,
  });

const masteryOptions = (platform: string, puuid: string) =>
  queryOptions({
    queryKey: riotKeys.mastery(platform, puuid),
    queryFn: ({ signal }) => fetchMastery(platform, puuid, signal),
    staleTime: 10 * MINUTE,
  });

const challengesOptions = (platform: string, puuid: string) =>
  queryOptions({
    queryKey: riotKeys.challenges(platform, puuid),
    queryFn: ({ signal }) => fetchChallenges(platform, puuid, signal),
    staleTime: 10 * MINUTE,
  });

const ladderOptions = (platform: string, queue: LadderQueue) =>
  queryOptions({
    queryKey: riotKeys.ladder(platform, queue),
    queryFn: ({ signal }) => fetchLadder(platform, queue, signal),
    staleTime: 10 * MINUTE,
    ...persisted,
  });

const rotationOptions = (platform: string) =>
  queryOptions({
    queryKey: riotKeys.rotation(platform),
    queryFn: ({ signal }) => fetchRotation(platform, signal),
    staleTime: HOUR,
    ...persisted,
  });

const statusOptions = (platform: string) =>
  queryOptions({
    queryKey: riotKeys.status(platform),
    queryFn: ({ signal }) => fetchStatus(platform, signal),
    staleTime: MINUTE,
  });

const clashOptions = (platform: string) =>
  queryOptions({
    queryKey: riotKeys.clash(platform),
    queryFn: ({ signal }) => fetchClash(platform, signal),
    staleTime: 30 * MINUTE,
    ...persisted,
  });

export {
  buildsOptions,
  challengesOptions,
  championOptions,
  clashOptions,
  ladderOptions,
  masteryOptions,
  matchListOptions,
  matchOptions,
  profileOptions,
  riotKeys,
  rotationOptions,
  staticDataOptions,
  statusOptions,
};
