// Sample API payloads for screen tests, and a fetch mock that answers by path.
import type { MatchDetail, MatchSummary, Profile, StaticData } from '@/api/riot';
import { jsonResponse } from '@/lib/test-utils';

const profile: Profile = {
  puuid: 'puuid-1',
  gameName: 'Mossglow',
  tagLine: 'NA1',
  platform: 'na1',
  profileIconId: 7,
  level: 212,
  ranks: [
    {
      queue: 'solo',
      tier: 'GOLD',
      division: 'II',
      lp: 41,
      wins: 60,
      losses: 40,
      hotStreak: true,
    },
  ],
  masteryTop: [{ championId: 22, level: 12, points: 240000, lastPlayedAt: 1 }],
  masteryScore: 300,
};

const match = (n: number, over: Partial<MatchSummary> = {}): MatchSummary => ({
  id: `NA1_${n}`,
  queueId: 420,
  endedAt: 1_700_000_000_000 + n * 3_600_000,
  durationSec: 1800,
  win: n % 2 === 0,
  remake: false,
  championId: 22,
  champLevel: 15,
  position: 'BOTTOM',
  kills: 5,
  deaths: 4,
  assists: 6,
  cs: 210,
  csPerMin: 7,
  csAt10: 80,
  visionScore: 30,
  visionPerMin: 1,
  gold: 12000,
  damage: 21000,
  damagePerMin: 700,
  killParticipation: 0.5,
  items: [3031, 3006, 0, 0, 0, 0, 3340],
  spells: [4, 7],
  ...over,
});

const detail: MatchDetail = {
  id: 'NA1_1',
  queueId: 420,
  endedAt: 1_700_000_000_000,
  durationSec: 1800,
  teams: [
    {
      id: 100,
      win: true,
      kills: 30,
      gold: 60000,
      damage: 90000,
      vision: 120,
      towers: 9,
      dragons: 3,
      barons: 1,
      heralds: 1,
    },
    {
      id: 200,
      win: false,
      kills: 18,
      gold: 48000,
      damage: 70000,
      vision: 100,
      towers: 2,
      dragons: 1,
      barons: 0,
      heralds: 0,
    },
  ],
  participants: [100, 200].flatMap((teamId) =>
    [0, 1, 2, 3, 4].map((slot) => ({
      puuid: teamId === 100 && slot === 0 ? 'puuid-1' : `other-${teamId}-${slot}`,
      gameName: teamId === 100 && slot === 0 ? 'Mossglow' : `Player ${teamId}-${slot}`,
      tagLine: 'NA1',
      teamId,
      championId: 22,
      champLevel: 15,
      position: 'BOTTOM',
      kills: 6,
      deaths: 3,
      assists: 4,
      cs: 200,
      gold: 12000,
      damage: 18000 + slot * 1000,
      visionScore: 20,
      items: [3031, 0, 0, 0, 0, 0, 3340],
    })),
  ),
};

const staticData: StaticData = {
  version: '15.1.1',
  champions: { 22: { name: 'Ashe', image: 'Ashe' } },
};

type Routes = Record<string, { body: unknown; status?: number }>;

// Answers each request by the first route whose key is part of the URL; anything else is
// a 404, so a screen that asks for something unexpected fails loudly.
const mockApi = (routes: Routes) => {
  jest.mocked(fetch).mockImplementation((input) => {
    const url = String(input);
    const hit = Object.entries(routes).find(([key]) => url.includes(key));
    return Promise.resolve(hit ? jsonResponse(hit[1].body, hit[1].status) : jsonResponse({}, 404));
  });
};

export { detail, match, mockApi, profile, staticData };
