// Deterministic sample data, served when RIOT_API_KEY is not set.
// Same input → same output, so screens and tests are stable without a key.

export const FALLBACK_VERSION = '15.1.1';
export const FALLBACK_CHAMPIONS = {
  266: { name: 'Aatrox', image: 'Aatrox' },
  103: { name: 'Ahri', image: 'Ahri' },
  84: { name: 'Akali', image: 'Akali' },
  22: { name: 'Ashe', image: 'Ashe' },
  51: { name: 'Caitlyn', image: 'Caitlyn' },
  122: { name: 'Darius', image: 'Darius' },
  81: { name: 'Ezreal', image: 'Ezreal' },
  86: { name: 'Garen', image: 'Garen' },
  222: { name: 'Jinx', image: 'Jinx' },
  64: { name: 'Lee Sin', image: 'LeeSin' },
  99: { name: 'Lux', image: 'Lux' },
  412: { name: 'Thresh', image: 'Thresh' },
  157: { name: 'Yasuo', image: 'Yasuo' },
  238: { name: 'Zed', image: 'Zed' },
  254: { name: 'Vi', image: 'Vi' },
  89: { name: 'Leona', image: 'Leona' },
  61: { name: 'Orianna', image: 'Orianna' },
  145: { name: "Kai'Sa", image: 'Kaisa' },
  875: { name: 'Sett', image: 'Sett' },
  777: { name: 'Yone', image: 'Yone' },
  202: { name: 'Jhin', image: 'Jhin' },
  245: { name: 'Ekko', image: 'Ekko' },
  111: { name: 'Nautilus', image: 'Nautilus' },
  92: { name: 'Riven', image: 'Riven' },
  235: { name: 'Senna', image: 'Senna' },
};

const CHAMPION_IDS = Object.keys(FALLBACK_CHAMPIONS).map(Number);
const ITEM_IDS = [3031, 3006, 3072, 3094, 3036, 3026, 3157, 3089, 3020, 3135, 3165, 3071, 3047];
const POSITIONS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const TIERS = ['SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];
const DIVISIONS = ['IV', 'III', 'II', 'I'];
const NAMES = [
  'Mossglow',
  'Tidewarden',
  'QuietRiver',
  'Emberlane',
  'Northwind',
  'Saltmarsh',
  'Glasswing',
  'Hollowpine',
  'Brightfen',
  'Stonehollow',
];
const DAY = 24 * 60 * 60 * 1000;
// Fixed "now" keeps fixture output identical between runs.
const EPOCH = Date.UTC(2026, 11, 28, 18, 0, 0);

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 */
function random(seed) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const between = (rand, min, max) => Math.floor(min + rand() * (max - min + 1));

export const fixturePuuid = (gameName, tagLine) =>
  `fixture-${`${gameName}-${tagLine}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

function identity(puuid) {
  const rand = random(`id:${puuid}`);
  const known = /^fixture-(.+)-([a-z0-9]+)$/.exec(puuid);
  const title = (text) =>
    text.replace(/(^|-)([a-z])/g, (_, gap, letter) => (gap ? ' ' : '') + letter.toUpperCase());
  return known
    ? { gameName: title(known[1]), tagLine: known[2].toUpperCase() }
    : { gameName: pick(rand, NAMES), tagLine: String(between(rand, 1000, 9999)) };
}

export function profile(platform, puuid, name) {
  const rand = random(`profile:${puuid}`);
  const who = name ?? identity(puuid);
  const rank = (queue) => {
    const wins = between(rand, 40, 180);
    return {
      queue,
      tier: pick(rand, TIERS),
      division: pick(rand, DIVISIONS),
      lp: between(rand, 0, 99),
      wins,
      losses: between(rand, Math.round(wins * 0.75), Math.round(wins * 1.15)),
      hotStreak: rand() > 0.7,
    };
  };
  const pool = [...CHAMPION_IDS].sort(() => rand() - 0.5).slice(0, 8);
  return {
    puuid,
    gameName: who.gameName,
    tagLine: who.tagLine,
    platform,
    profileIconId: between(rand, 1, 28),
    level: between(rand, 60, 540),
    ranks: [rank('solo'), rank('flex')],
    masteryTop: pool.map((championId, index) => ({
      championId,
      level: Math.max(4, 14 - index * 2 + between(rand, 0, 2)),
      points: Math.round(420000 / (index + 1) + between(rand, 0, 20000)),
      lastPlayedAt: EPOCH - (index + 1) * between(rand, 1, 6) * DAY,
    })),
    masteryScore: between(rand, 180, 720),
  };
}

function summary(puuid, index) {
  const rand = random(`match:${puuid}:${index}`);
  const pool = profile('na1', puuid).masteryTop.map((m) => m.championId);
  const durationSec = between(rand, 17 * 60, 41 * 60);
  const minutes = durationSec / 60;
  const win = rand() > 0.47;
  const kills = between(rand, 1, 14);
  const deaths = between(rand, win ? 1 : 3, win ? 7 : 11);
  const assists = between(rand, 2, 16);
  const csPerMin = Math.round((5.2 + rand() * 3.4) * 10) / 10;
  const visionScore = between(rand, 12, 48);
  const damage = between(rand, 11000, 38000);
  return {
    id: `FX_${hash(`${puuid}:${index}`)}`,
    queueId: rand() > 0.3 ? 420 : 440,
    endedAt: EPOCH - index * between(rand, 5, 9) * 60 * 60 * 1000,
    durationSec,
    win,
    remake: false,
    championId: pool[Math.floor(rand() * rand() * pool.length)],
    champLevel: between(rand, 11, 18),
    position: pick(rand, POSITIONS),
    kills,
    deaths,
    assists,
    cs: Math.round(csPerMin * minutes),
    csPerMin,
    csAt10: between(rand, 52, 88),
    visionScore,
    visionPerMin: Math.round((visionScore / minutes) * 100) / 100,
    gold: between(rand, 8000, 17000),
    damage,
    damagePerMin: Math.round(damage / minutes),
    killParticipation: Math.round((0.35 + rand() * 0.4) * 100) / 100,
    items: [...Array.from({ length: 6 }, () => pick(rand, ITEM_IDS)), 3340],
    spells: [4, pick(rand, [14, 7, 11, 12])],
  };
}

const HISTORY = 40;

export function matches(puuid, start, count) {
  const end = Math.min(start + count, HISTORY);
  const items = [];
  for (let i = start; i < end; i++) items.push({ ...summary(puuid, i), id: `FX_${i}_${puuid}` });
  return { items, nextStart: end < HISTORY ? end : null };
}

export function matchDetail(matchId) {
  const parsed = /^FX_(\d+)_(.+)$/.exec(matchId);
  if (!parsed) return null;
  const index = Number(parsed[1]);
  const puuid = parsed[2];
  const mine = summary(puuid, index);
  const rand = random(`detail:${matchId}`);
  const me = identity(puuid);
  const participants = Array.from({ length: 10 }, (_, slot) => {
    const teamId = slot < 5 ? 100 : 200;
    const position = POSITIONS[slot % 5];
    if (slot === POSITIONS.indexOf(mine.position)) {
      return {
        puuid,
        ...me,
        teamId,
        championId: mine.championId,
        champLevel: mine.champLevel,
        position,
        kills: mine.kills,
        deaths: mine.deaths,
        assists: mine.assists,
        cs: mine.cs,
        gold: mine.gold,
        damage: mine.damage,
        visionScore: mine.visionScore,
        items: mine.items,
      };
    }
    const other = `fixture-${pick(rand, NAMES).toLowerCase()}-${between(rand, 1000, 9999)}`;
    return {
      puuid: other,
      ...identity(other),
      teamId,
      championId: pick(rand, CHAMPION_IDS),
      champLevel: between(rand, 10, 18),
      position,
      kills: between(rand, 0, 13),
      deaths: between(rand, 1, 10),
      assists: between(rand, 1, 17),
      cs: position === 'UTILITY' ? between(rand, 18, 50) : between(rand, 120, 280),
      gold: between(rand, 7000, 16500),
      damage: between(rand, 6000, 36000),
      visionScore: position === 'UTILITY' ? between(rand, 50, 110) : between(rand, 10, 40),
      items: [...Array.from({ length: 6 }, () => pick(rand, ITEM_IDS)), 3340],
    };
  });
  const teams = [100, 200].map((id) => {
    const members = participants.filter((p) => p.teamId === id);
    const sum = (key) => members.reduce((total, p) => total + p[key], 0);
    const win = id === 100 ? mine.win : !mine.win;
    return {
      id,
      win,
      kills: sum('kills'),
      gold: sum('gold'),
      damage: sum('damage'),
      vision: sum('visionScore'),
      towers: between(rand, win ? 6 : 1, win ? 11 : 6),
      dragons: between(rand, 0, 4),
      barons: between(rand, 0, win ? 2 : 1),
      heralds: between(rand, 0, 1),
    };
  });
  return {
    id: matchId,
    queueId: mine.queueId,
    endedAt: mine.endedAt,
    durationSec: mine.durationSec,
    teams,
    participants,
  };
}

export function mastery(puuid) {
  const rand = random(`mastery:${puuid}`);
  const top = profile('na1', puuid).masteryTop;
  const rest = CHAMPION_IDS.filter((id) => !top.some((m) => m.championId === id)).map(
    (championId, index) => ({
      championId,
      level: between(rand, 1, 5),
      points: Math.round(38000 / (index + 1) + between(rand, 200, 4000)),
      lastPlayedAt: EPOCH - between(rand, 20, 300) * DAY,
    }),
  );
  return [...top, ...rest].sort((a, b) => b.points - a.points);
}

const CHALLENGE_NAMES = [
  ['Flame Horizon', 'Lead your lane opponent by 100 CS'],
  ['Wardstone', 'Place control wards'],
  ['Perfect Game', 'Win without dying'],
  ['Objective Minded', 'Take epic monsters'],
  ['Pentakill', 'Score pentakills'],
  ['Team Diff', 'Win with high kill participation'],
  ['Farm Champion', 'Reach 8 CS per minute'],
  ['Unseen Recalls', 'Recall out of enemy vision'],
];
const LEVELS = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'MASTER'];

export function challenges(puuid) {
  const rand = random(`challenges:${puuid}`);
  const points = (max) => {
    const current = between(rand, Math.round(max * 0.25), Math.round(max * 0.85));
    return {
      level: LEVELS[Math.min(LEVELS.length - 1, Math.floor((current / max) * LEVELS.length))],
      current,
      max,
      percentile: Math.round(rand() * 0.6 * 1000) / 1000,
    };
  };
  const categories = ['COMBAT', 'EXPERTISE', 'TEAMWORK', 'COLLECTION', 'VETERANCY'].map((key) => ({
    key,
    ...points(5000),
  }));
  return {
    total: {
      ...points(25000),
      current: categories.reduce((sum, c) => sum + c.current, 0),
    },
    categories,
    top: CHALLENGE_NAMES.map(([name, description], index) => {
      const value = between(rand, 5, 240);
      return {
        id: 100000 + index,
        name,
        description,
        level: LEVELS[LEVELS.length - 1 - Math.floor(index / 2)],
        value,
        nextValue: Math.round(value * (1.2 + rand() * 0.6)),
        percentile: Math.round((0.01 + index * 0.02 + rand() * 0.02) * 1000) / 1000,
      };
    }),
  };
}

export function ladder(platform, queue, size) {
  const rand = random(`ladder:${platform}:${queue}`);
  let lp = between(rand, 1700, 2100);
  return {
    tier: 'CHALLENGER',
    entries: Array.from({ length: size }, (_, index) => {
      lp -= between(rand, 4, 38);
      const wins = between(rand, 180, 420);
      const puuid = `fixture-${NAMES[index % NAMES.length].toLowerCase()}-${platform}${index}`;
      return {
        position: index + 1,
        puuid,
        gameName: `${NAMES[index % NAMES.length]}${index >= NAMES.length ? index : ''}`,
        tagLine: platform.toUpperCase(),
        lp,
        wins,
        losses: between(rand, Math.round(wins * 0.6), Math.round(wins * 0.85)),
        hotStreak: rand() > 0.75,
      };
    }),
  };
}

export function rotation(platform) {
  const rand = random(`rotation:${platform}`);
  const shuffled = [...CHAMPION_IDS].sort(() => rand() - 0.5);
  return { freeChampionIds: shuffled.slice(0, 14), newPlayerChampionIds: shuffled.slice(14, 22) };
}

export function status(platform) {
  return {
    name: platform.toUpperCase(),
    notices:
      platform === 'euw1'
        ? [
            {
              id: 1,
              kind: 'maintenance',
              severity: 'info',
              title: 'Scheduled maintenance',
              detail:
                'Ranked queues will be unavailable for a short time while a patch is deployed.',
              updatedAt: EPOCH - 2 * 60 * 60 * 1000,
            },
          ]
        : [],
  };
}

export function clash(now = Date.now()) {
  const names = ['Demacia', 'Noxus', 'Ionia'];
  return names.flatMap((name, cup) =>
    [1, 2].map((day) => {
      const startAt = now + (cup * 14 + day + 4) * DAY;
      return {
        id: `${cup}-${day}`,
        name: `${name} Cup`,
        day: `Day ${day}`,
        registrationAt: startAt - 3 * 60 * 60 * 1000,
        startAt,
        cancelled: false,
      };
    }),
  );
}
