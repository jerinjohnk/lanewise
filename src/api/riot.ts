// Everything the app asks the Lanewise API (server/) for. The API holds the Riot key and
// returns trimmed payloads; these schemas are the contract with server/shape.mjs.
import { z } from 'zod';

import { request } from './client';

const MATCH_PAGE_SIZE = 10;

const rankSchema = z.object({
  queue: z.enum(['solo', 'flex']),
  tier: z.string(),
  division: z.string(),
  lp: z.number(),
  wins: z.number(),
  losses: z.number(),
  hotStreak: z.boolean(),
});

const masterySchema = z.object({
  championId: z.number(),
  level: z.number(),
  points: z.number(),
  lastPlayedAt: z.number(),
});

const profileSchema = z.object({
  puuid: z.string(),
  gameName: z.string(),
  tagLine: z.string(),
  platform: z.string(),
  profileIconId: z.number(),
  level: z.number(),
  ranks: z.array(rankSchema),
  masteryTop: z.array(masterySchema),
  masteryScore: z.number(),
});

const matchSummarySchema = z.object({
  id: z.string(),
  queueId: z.number(),
  endedAt: z.number(),
  durationSec: z.number(),
  win: z.boolean(),
  remake: z.boolean(),
  championId: z.number(),
  champLevel: z.number(),
  position: z.string(),
  kills: z.number(),
  deaths: z.number(),
  assists: z.number(),
  cs: z.number(),
  csPerMin: z.number(),
  csAt10: z.number(),
  visionScore: z.number(),
  visionPerMin: z.number(),
  gold: z.number(),
  damage: z.number(),
  damagePerMin: z.number(),
  killParticipation: z.number(),
  items: z.array(z.number()),
  spells: z.array(z.number()),
});

const matchPageSchema = z.object({
  items: z.array(matchSummarySchema),
  nextStart: z.number().nullable(),
});

const teamSchema = z.object({
  id: z.number(),
  win: z.boolean(),
  kills: z.number(),
  gold: z.number(),
  damage: z.number(),
  vision: z.number(),
  towers: z.number(),
  dragons: z.number(),
  barons: z.number(),
  heralds: z.number(),
});

const participantSchema = z.object({
  puuid: z.string(),
  gameName: z.string(),
  tagLine: z.string(),
  teamId: z.number(),
  championId: z.number(),
  champLevel: z.number(),
  position: z.string(),
  kills: z.number(),
  deaths: z.number(),
  assists: z.number(),
  cs: z.number(),
  gold: z.number(),
  damage: z.number(),
  visionScore: z.number(),
  items: z.array(z.number()),
});

const matchDetailSchema = z.object({
  id: z.string(),
  queueId: z.number(),
  // 11 is Summoner's Rift. Older servers leave it out.
  mapId: z.number().default(0),
  endedAt: z.number(),
  durationSec: z.number(),
  teams: z.array(teamSchema),
  participants: z.array(participantSchema),
});

const pointsSchema = z.object({
  level: z.string(),
  current: z.number(),
  max: z.number(),
  percentile: z.number(),
});

const challengesSchema = z.object({
  total: pointsSchema,
  categories: z.array(pointsSchema.extend({ key: z.string() })),
  top: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      description: z.string(),
      level: z.string(),
      value: z.number(),
      nextValue: z.number(),
      percentile: z.number(),
    }),
  ),
});

const ladderSchema = z.object({
  tier: z.string(),
  entries: z.array(
    z.object({
      position: z.number(),
      puuid: z.string(),
      gameName: z.string(),
      tagLine: z.string(),
      lp: z.number(),
      wins: z.number(),
      losses: z.number(),
      hotStreak: z.boolean(),
    }),
  ),
});

const rotationSchema = z.object({
  freeChampionIds: z.array(z.number()),
  newPlayerChampionIds: z.array(z.number()),
});

const statusSchema = z.object({
  name: z.string(),
  notices: z.array(
    z.object({
      id: z.number(),
      kind: z.enum(['incident', 'maintenance']),
      severity: z.string(),
      title: z.string(),
      detail: z.string(),
      updatedAt: z.number(),
    }),
  ),
});

const clashSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    day: z.string(),
    registrationAt: z.number(),
    startAt: z.number(),
    cancelled: z.boolean(),
  }),
);

const staticDataSchema = z.object({
  version: z.string(),
  partial: z.boolean().optional(),
  champions: z.record(
    z.string(),
    z.object({
      name: z.string(),
      // The champion's Data Dragon id, which is also its image file name ("MissFortune").
      image: z.string(),
      // Roles ("Mage", "Support"). Missing from the server's stand-in table.
      tags: z.array(z.string()).default([]),
    }),
  ),
});

const buildsSchema = z.object({
  builds: z.array(
    z.object({
      participantId: z.number(),
      puuid: z.string(),
      // The ability slot (1 to 4: Q, W, E, R) taken at each champion level, in order.
      skillOrder: z.array(z.number()),
      purchases: z.array(z.object({ at: z.number(), itemId: z.number() })),
    }),
  ),
  // Where everyone stood at each one-minute frame, and what fell where. Players are in
  // participant order (the first five are the blue side). Older servers leave it out.
  replay: z
    .object({
      frames: z.array(
        z.object({
          at: z.number(),
          players: z.array(
            z.object({ x: z.number(), y: z.number(), level: z.number(), gold: z.number() }),
          ),
        }),
      ),
      events: z.array(
        z.object({
          at: z.number(),
          // kill, tower, inhibitor, dragon, baron, herald, grubs or atakhan.
          kind: z.string(),
          x: z.number(),
          y: z.number(),
          // Participant numbers (1 to 10); 0 when there was none.
          actor: z.number(),
          victim: z.number(),
          // The side it counted for: 100 is blue, 200 is red.
          team: z.number(),
          assists: z.array(z.number()),
          detail: z.string(),
        }),
      ),
    })
    .default({ frames: [], events: [] }),
});

type Rank = z.infer<typeof rankSchema>;
type Mastery = z.infer<typeof masterySchema>;
type Profile = z.infer<typeof profileSchema>;
type MatchSummary = z.infer<typeof matchSummarySchema>;
type MatchPage = z.infer<typeof matchPageSchema>;
type MatchDetail = z.infer<typeof matchDetailSchema>;
type Participant = z.infer<typeof participantSchema>;
type Challenges = z.infer<typeof challengesSchema>;
type Ladder = z.infer<typeof ladderSchema>;
type LadderEntry = Ladder['entries'][number];
type ClashSlot = z.infer<typeof clashSchema>[number];
type StaticData = z.infer<typeof staticDataSchema>;
type Build = z.infer<typeof buildsSchema>['builds'][number];
type Replay = z.infer<typeof buildsSchema>['replay'];
type ReplayEvent = Replay['events'][number];
type LadderQueue = 'solo' | 'flex';

const enc = encodeURIComponent;

const fetchProfileByRiotId = (
  platform: string,
  gameName: string,
  tagLine: string,
  signal?: AbortSignal,
) =>
  request(`/v1/players/${platform}/by-riot-id/${enc(gameName)}/${enc(tagLine)}`, {
    schema: profileSchema,
    signal,
  });

const fetchProfile = (platform: string, puuid: string, signal?: AbortSignal) =>
  request(`/v1/players/${platform}/${puuid}`, { schema: profileSchema, signal });

const fetchMatchPage = (platform: string, puuid: string, start: number, signal?: AbortSignal) =>
  request(`/v1/players/${platform}/${puuid}/matches?start=${start}&count=${MATCH_PAGE_SIZE}`, {
    schema: matchPageSchema,
    signal,
  });

const fetchMatch = (platform: string, id: string, signal?: AbortSignal) =>
  request(`/v1/matches/${platform}/${id}`, { schema: matchDetailSchema, signal });

const fetchBuilds = (platform: string, id: string, signal?: AbortSignal) =>
  request(`/v1/matches/${platform}/${id}/builds`, { schema: buildsSchema, signal });

const fetchMastery = (platform: string, puuid: string, signal?: AbortSignal) =>
  request(`/v1/players/${platform}/${puuid}/mastery`, { schema: z.array(masterySchema), signal });

const fetchChallenges = (platform: string, puuid: string, signal?: AbortSignal) =>
  request(`/v1/players/${platform}/${puuid}/challenges`, { schema: challengesSchema, signal });

const fetchLadder = (platform: string, queue: LadderQueue, signal?: AbortSignal) =>
  request(`/v1/platform/${platform}/ladder/${queue}`, { schema: ladderSchema, signal });

const fetchRotation = (platform: string, signal?: AbortSignal) =>
  request(`/v1/platform/${platform}/rotation`, { schema: rotationSchema, signal });

const fetchStatus = (platform: string, signal?: AbortSignal) =>
  request(`/v1/platform/${platform}/status`, { schema: statusSchema, signal });

const fetchClash = (platform: string, signal?: AbortSignal) =>
  request(`/v1/platform/${platform}/clash`, { schema: clashSchema, signal });

const fetchStaticData = (signal?: AbortSignal) =>
  request('/v1/static/champions', { schema: staticDataSchema, signal });

export {
  fetchBuilds,
  fetchChallenges,
  fetchClash,
  fetchLadder,
  fetchMastery,
  fetchMatch,
  fetchMatchPage,
  fetchProfile,
  fetchProfileByRiotId,
  fetchRotation,
  fetchStaticData,
  fetchStatus,
};
export type {
  Build,
  Challenges,
  ClashSlot,
  LadderEntry,
  LadderQueue,
  Mastery,
  MatchDetail,
  MatchPage,
  MatchSummary,
  Participant,
  Profile,
  Rank,
  Replay,
  ReplayEvent,
  StaticData,
};
