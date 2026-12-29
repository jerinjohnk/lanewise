// Run with: pnpm server:test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createHandler, createThrottle } from './app.mjs';
import {
  accountRegion,
  createCache,
  createLimiter,
  createRiotClient,
  matchRegion,
} from './riot.mjs';
import { createFixtureService, createLiveService } from './service.mjs';
import { shapeChallenges, shapeClash, shapeMatchSummary, shapeRanks } from './shape.mjs';

const call = async (handler, url, method = 'GET') => {
  let status = 0;
  let body = '';
  const headers = {};
  await handler(
    { method, url, socket: { remoteAddress: '127.0.0.1' } },
    {
      writeHead(code, head) {
        status = code;
        Object.assign(headers, head);
      },
      end(payload) {
        body = payload;
      },
    },
  );
  return { status, headers, json: JSON.parse(body) };
};

const staticData = async () => ({ version: 'test', champions: {} });

test('routing regions: match-v5 has a sea cluster, account-v1 does not', () => {
  assert.equal(matchRegion('oc1'), 'sea');
  assert.equal(accountRegion('oc1'), 'asia');
  assert.equal(matchRegion('euw1'), 'europe');
  assert.equal(accountRegion('na1'), 'americas');
});

test('only GET on listed routes with a known platform is served', async () => {
  const handler = createHandler(createFixtureService(staticData));
  assert.equal((await call(handler, '/v1/health')).json.mode, 'fixture');
  assert.equal((await call(handler, '/v1/health', 'POST')).status, 405);
  assert.equal((await call(handler, '/v1/platform/zz9/rotation')).status, 400);
  assert.equal((await call(handler, '/lol/summoner/v4/summoners/by-puuid/x')).status, 404);
  assert.equal((await call(handler, '/v1/players/na1/by-riot-id/ab/NA1')).status, 400);
  assert.equal((await call(handler, '/v1/players/na1/by-riot-id/%E0%A4%A/NA1')).status, 400);
});

test('fixture mode answers every route the app uses', async () => {
  const handler = createHandler(createFixtureService(staticData));
  const profile = await call(handler, '/v1/players/na1/by-riot-id/Mossglow/NA1');
  assert.equal(profile.status, 200);
  assert.equal(profile.json.gameName, 'Mossglow');
  const { puuid } = profile.json;

  const matches = await call(handler, `/v1/players/na1/${puuid}/matches?count=5`);
  assert.equal(matches.json.items.length, 5);
  assert.equal(matches.json.nextStart, 5);
  const detail = await call(handler, `/v1/matches/na1/${matches.json.items[0].id}`);
  assert.equal(detail.json.participants.length, 10);
  assert.ok(detail.json.participants.some((p) => p.puuid === puuid));

  for (const path of [
    `/v1/players/na1/${puuid}`,
    `/v1/players/na1/${puuid}/mastery`,
    `/v1/players/na1/${puuid}/challenges`,
    '/v1/platform/na1/ladder/solo',
    '/v1/platform/na1/rotation',
    '/v1/platform/na1/status',
    '/v1/platform/na1/clash',
    '/v1/static/champions',
  ]) {
    assert.equal((await call(handler, path)).status, 200, path);
  }
  assert.equal((await call(handler, '/v1/players/na1/by-riot-id/Nobody/NA1')).status, 404);
});

test('a client over the limit gets 429 and nothing reaches the service', async () => {
  const handler = createHandler(createFixtureService(staticData), {
    throttle: createThrottle(2, 60_000),
  });
  assert.equal((await call(handler, '/v1/health')).status, 200);
  assert.equal((await call(handler, '/v1/health')).status, 200);
  assert.equal((await call(handler, '/v1/health')).status, 429);
});

test('the Riot client sends the key as a header, caches, and de-duplicates', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, key: init.headers['X-Riot-Token'] });
    return { ok: true, status: 200, headers: new Map(), json: async () => ({ ok: seen.length }) };
  };
  const riot = createRiotClient({ apiKey: 'secret', fetchImpl });
  const [a, b] = await Promise.all([riot.get('na1', '/x', 1000), riot.get('na1', '/x', 1000)]);
  const c = await riot.get('na1', '/x', 1000);
  assert.deepEqual([a, b, c], [{ ok: 1 }, { ok: 1 }, { ok: 1 }]);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'https://na1.api.riotgames.com/x');
  assert.equal(seen[0].key, 'secret');
});

test('upstream failures never leak the key or Riot’s body to the app', async () => {
  const fetchImpl = async () => ({
    ok: false,
    status: 403,
    headers: new Map(),
    json: async () => ({ status: { message: 'Forbidden: secret' } }),
  });
  const riot = createRiotClient({ apiKey: 'secret', fetchImpl });
  const handler = createHandler(createLiveService(riot, staticData));
  const response = await call(handler, '/v1/platform/na1/rotation');
  assert.equal(response.status, 502);
  assert.deepEqual(response.json, { error: 'upstream_unavailable' });
  assert.equal(response.headers['cache-control'], 'no-store');
});

test('the limiter holds a call back until its window has room', async () => {
  let clock = 0;
  const acquire = createLimiter([{ max: 2, ms: 50 }], () => clock);
  await acquire();
  await acquire();
  let third = false;
  const pending = acquire().then(() => {
    third = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(third, false);
  clock = 60;
  await pending;
  assert.equal(third, true);
});

test('the cache expires entries and evicts the oldest past its size', () => {
  let clock = 0;
  const cache = createCache(2, () => clock);
  cache.set('a', 1, 100);
  cache.set('b', 2, 100);
  cache.set('c', 3, 100);
  assert.equal(cache.get('a'), undefined);
  assert.equal(cache.get('c'), 3);
  clock = 200;
  assert.equal(cache.get('c'), undefined);
});

test('shapeRanks keeps the two Summoner’s Rift queues, solo first', () => {
  const ranks = shapeRanks([
    { queueType: 'RANKED_FLEX_SR', tier: 'GOLD', rank: 'I', leaguePoints: 5, wins: 1, losses: 2 },
    { queueType: 'RANKED_TFT', tier: 'GOLD', rank: 'I' },
    {
      queueType: 'RANKED_SOLO_5x5',
      tier: 'SILVER',
      rank: 'II',
      leaguePoints: 9,
      wins: 3,
      losses: 4,
    },
  ]);
  assert.deepEqual(
    ranks.map((r) => r.queue),
    ['solo', 'flex'],
  );
});

test('shapeMatchSummary trims a match to one player’s row', () => {
  const participant = (puuid, teamId, kills) => ({
    puuid,
    teamId,
    kills,
    deaths: 2,
    assists: 4,
    championId: 22,
    champLevel: 15,
    teamPosition: 'BOTTOM',
    totalMinionsKilled: 180,
    neutralMinionsKilled: 20,
    visionScore: 30,
    goldEarned: 12000,
    totalDamageDealtToChampions: 20000,
    item0: 1,
    win: teamId === 100,
    challenges: { laneMinionsFirst10Minutes: 70.4, jungleCsBefore10Minutes: 4 },
  });
  const match = {
    metadata: { matchId: 'NA1_1' },
    info: {
      queueId: 420,
      gameDuration: 1200,
      gameEndTimestamp: 99,
      participants: [
        participant('me', 100, 6),
        participant('mate', 100, 4),
        participant('foe', 200, 3),
      ],
      teams: [],
    },
  };
  const row = shapeMatchSummary(match, 'me');
  assert.equal(row.cs, 200);
  assert.equal(row.csPerMin, 10);
  assert.equal(row.csAt10, 74);
  assert.equal(row.killParticipation, 1);
  assert.equal(row.items.length, 7);
  assert.equal(shapeMatchSummary(match, 'stranger'), null);
});

test('shapeChallenges joins names and ranks the best first', () => {
  const shaped = shapeChallenges(
    {
      totalPoints: { level: 'GOLD', current: 10, max: 100, percentile: 0.5 },
      categoryPoints: { COMBAT: { level: 'GOLD', current: 5, max: 50, percentile: 0.4 } },
      challenges: [
        { challengeId: 101, level: 'GOLD', value: 3, percentile: 0.3 },
        { challengeId: 102, level: 'MASTER', value: 9, percentile: 0.01 },
        { challengeId: 1, level: 'GOLD', value: 1, percentile: 0.1 },
        { challengeId: 103, level: 'NONE', value: 0, percentile: 1 },
      ],
    },
    [
      { id: 101, localizedNames: { en_US: { name: 'A' } }, thresholds: { PLATINUM: 6 } },
      { id: 102, localizedNames: { en_US: { name: 'B' } }, thresholds: {} },
    ],
  );
  assert.deepEqual(
    shaped.top.map((c) => c.name),
    ['B', 'A'],
  );
  assert.equal(shaped.top[1].nextValue, 6);
  assert.equal(shaped.categories[0].key, 'COMBAT');
});

test('shapeClash flattens the schedule, drops past days, and sorts by start', () => {
  const now = 1_000_000_000;
  const slots = shapeClash(
    [
      {
        id: 1,
        nameKey: 'noxus',
        nameKeySecondary: 'day_2',
        schedule: [{ id: 2, registrationTime: now + 5, startTime: now + 20, cancelled: false }],
      },
      {
        id: 2,
        nameKey: 'ionia',
        nameKeySecondary: 'day_1',
        schedule: [
          { id: 3, registrationTime: now + 1, startTime: now + 10, cancelled: false },
          { id: 4, registrationTime: 0, startTime: now - 7 * 3_600_000, cancelled: false },
        ],
      },
    ],
    now,
  );
  assert.deepEqual(
    slots.map((s) => `${s.name} ${s.day}`),
    ['Ionia Day 1', 'Noxus Day 2'],
  );
});

test('a word like "static" in the path does not skip the platform check', async () => {
  const handler = createHandler(createFixtureService(staticData));
  assert.equal((await call(handler, '/v1/players/zz9/static_abcdef')).status, 400);
  assert.equal((await call(handler, '/v1/players/zz9/by-riot-id/healthy/abc')).status, 400);
  assert.equal((await call(handler, '/v1/matches/zz9/NA1_static')).status, 400);
});

test('a full rate window answers 429 instead of queueing past the app’s timeout', async () => {
  const acquire = createLimiter([{ max: 1, ms: 60_000 }], () => 0, 5000);
  await acquire();
  await assert.rejects(acquire(), (error) => error.status === 429);
});
