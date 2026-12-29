// Sample API payloads. Plain data with no test-only imports, so stories can use it too.
import type { MatchDetail, MatchSummary, Profile, StaticData } from '@/api/riot';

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
  mapId: 11,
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
  champions: {
    22: { name: 'Ashe', image: 'Ashe', tags: ['Marksman', 'Support'] },
    86: { name: 'Garen', image: 'Garen', tags: ['Fighter', 'Tank'] },
  },
};

// One champion's Data Dragon file, as the CDN serves it (descriptions carry markup).
const championFile = {
  data: {
    Ashe: {
      id: 'Ashe',
      key: '22',
      name: 'Ashe',
      title: 'the Frost Archer',
      lore: 'Iceborn warmother of the Avarosan tribe.',
      tags: ['Marksman', 'Support'],
      partype: 'Mana',
      info: { attack: 7, defense: 3, magic: 2, difficulty: 4 },
      allytips: ['Try to hit enemies with Volley.'],
      enemytips: [],
      skins: [
        { num: 0, name: 'default' },
        { num: 1, name: 'Freljord Ashe' },
        { num: 2, name: 'Sherwood Forest Ashe' },
        { num: 3, name: 'Sherwood Forest Ashe (Ruby)', parentSkin: 2 },
      ],
      spells: [
        {
          name: "Ranger's Focus",
          description: 'Ashe builds Focus.<br><br><font color="#fff">Then fires.</font>',
          image: { full: 'AsheQ.png' },
          cooldownBurn: '0',
          costBurn: '30',
        },
        {
          name: 'Volley',
          description: 'Fires arrows in a cone.',
          image: { full: 'Volley.png' },
          cooldownBurn: '18/14.5/11/7.5/4',
          costBurn: '75/70/65/60/55',
        },
        {
          name: 'Hawkshot',
          description: 'Scouts the map.',
          image: { full: 'AsheSpiritOfTheHawk.png' },
          cooldownBurn: '5',
          costBurn: '0',
        },
        {
          name: 'Enchanted Crystal Arrow',
          description: 'Launches a crystal arrow.',
          image: { full: 'EnchantedCrystalArrow.png' },
          cooldownBurn: '100/80/60',
          costBurn: '100',
        },
      ],
      passive: {
        name: 'Frost Shot',
        description: 'Attacks slow their target.',
        image: { full: 'Ashe_P.png' },
      },
    },
  },
};

// Ability order and purchases for the first two players of `detail`.
const builds = {
  builds: [
    {
      participantId: 1,
      puuid: 'puuid-1',
      skillOrder: [2, 1, 3, 2, 2, 4, 2, 1, 2, 1],
      purchases: [
        { at: 8, itemId: 1055 },
        { at: 12, itemId: 2003 },
        { at: 300, itemId: 3031 },
      ],
    },
    { participantId: 2, puuid: 'other-100-1', skillOrder: [], purchases: [] },
  ],
  // Three frames a minute apart. Blue leads by 500 gold at the first minute.
  replay: {
    frames: [0, 60, 120].map((at, minute) => ({
      at,
      players: Array.from({ length: 10 }, (_, index) => ({
        x: 1000 + index * 1200 + minute * 300,
        y: 1000 + index * 1200 + minute * 300,
        level: 1 + minute,
        gold: 500 + minute * (index === 0 ? 800 : 300),
      })),
    })),
    events: [
      {
        at: 75,
        kind: 'kill',
        x: 5000,
        y: 5200,
        actor: 1,
        victim: 6,
        team: 100,
        assists: [2],
        detail: '',
      },
      {
        at: 90,
        kind: 'dragon',
        x: 9866,
        y: 4414,
        actor: 7,
        victim: 0,
        team: 200,
        assists: [],
        detail: 'FIRE_DRAGON',
      },
    ],
  },
};

export { builds, championFile, detail, match, profile, staticData };
