// Pure functions that trim Riot payloads down to what the app renders.
// A raw match is ~60 KB; the summary the list needs is under 1 KB.

const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const round = (value, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(num(value) * factor) / factor;
};

export function shapeRanks(entries) {
  return (Array.isArray(entries) ? entries : [])
    .filter((e) => e.queueType === 'RANKED_SOLO_5x5' || e.queueType === 'RANKED_FLEX_SR')
    .map((e) => ({
      queue: e.queueType === 'RANKED_SOLO_5x5' ? 'solo' : 'flex',
      tier: e.tier,
      division: e.rank,
      lp: num(e.leaguePoints),
      wins: num(e.wins),
      losses: num(e.losses),
      hotStreak: Boolean(e.hotStreak),
    }))
    .sort((a, b) => Number(b.queue === 'solo') - Number(a.queue === 'solo'));
}

export function shapeMastery(list) {
  return (Array.isArray(list) ? list : []).map((m) => ({
    championId: m.championId,
    level: num(m.championLevel),
    points: num(m.championPoints),
    lastPlayedAt: num(m.lastPlayTime),
  }));
}

export function shapeProfile({ platform, account, summoner, leagues, masteryTop, masteryScore }) {
  return {
    puuid: account.puuid,
    gameName: account.gameName ?? '',
    tagLine: account.tagLine ?? '',
    platform,
    profileIconId: num(summoner.profileIconId),
    level: num(summoner.summonerLevel),
    ranks: shapeRanks(leagues),
    masteryTop: shapeMastery(masteryTop),
    masteryScore: num(masteryScore),
  };
}

const items = (p) => [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6].map(num);
const cs = (p) => num(p.totalMinionsKilled) + num(p.neutralMinionsKilled);

function teamKills(info, teamId) {
  return info.participants
    .filter((p) => p.teamId === teamId)
    .reduce((sum, p) => sum + num(p.kills), 0);
}

/** One player's view of a match: the row in their history. */
export function shapeMatchSummary(match, puuid) {
  const { info, metadata } = match;
  const me = info.participants.find((p) => p.puuid === puuid);
  if (!me) return null;
  const minutes = Math.max(num(info.gameDuration) / 60, 1);
  const kills = teamKills(info, me.teamId);
  const c = me.challenges ?? {};
  return {
    id: metadata.matchId,
    queueId: num(info.queueId),
    endedAt: num(info.gameEndTimestamp) || num(info.gameCreation) + num(info.gameDuration) * 1000,
    durationSec: num(info.gameDuration),
    win: Boolean(me.win),
    remake: Boolean(me.gameEndedInEarlySurrender),
    championId: num(me.championId),
    champLevel: num(me.champLevel),
    position: me.teamPosition || '',
    kills: num(me.kills),
    deaths: num(me.deaths),
    assists: num(me.assists),
    cs: cs(me),
    csPerMin: round(cs(me) / minutes, 1),
    csAt10: Math.round(num(c.laneMinionsFirst10Minutes) + num(c.jungleCsBefore10Minutes)),
    visionScore: num(me.visionScore),
    visionPerMin: round(num(me.visionScore) / minutes),
    gold: num(me.goldEarned),
    damage: num(me.totalDamageDealtToChampions),
    damagePerMin: Math.round(num(me.totalDamageDealtToChampions) / minutes),
    killParticipation: kills > 0 ? round((num(me.kills) + num(me.assists)) / kills) : 0,
    items: items(me),
    spells: [num(me.summoner1Id), num(me.summoner2Id)],
  };
}

const objective = (team, name) => num(team.objectives?.[name]?.kills);

/** Full scoreboard for the match screen. */
export function shapeMatchDetail(match) {
  const { info, metadata } = match;
  const teams = info.teams.map((team) => {
    const members = info.participants.filter((p) => p.teamId === team.teamId);
    const sum = (pick) => members.reduce((total, p) => total + num(pick(p)), 0);
    return {
      id: team.teamId,
      win: Boolean(team.win),
      kills: sum((p) => p.kills),
      gold: sum((p) => p.goldEarned),
      damage: sum((p) => p.totalDamageDealtToChampions),
      vision: sum((p) => p.visionScore),
      towers: objective(team, 'tower'),
      dragons: objective(team, 'dragon'),
      barons: objective(team, 'baron'),
      heralds: objective(team, 'riftHerald'),
    };
  });
  return {
    id: metadata.matchId,
    queueId: num(info.queueId),
    mapId: num(info.mapId),
    endedAt: num(info.gameEndTimestamp) || num(info.gameCreation) + num(info.gameDuration) * 1000,
    durationSec: num(info.gameDuration),
    teams,
    participants: info.participants.map((p) => ({
      puuid: p.puuid,
      gameName: p.riotIdGameName ?? '',
      tagLine: p.riotIdTagline ?? '',
      teamId: p.teamId,
      championId: num(p.championId),
      champLevel: num(p.champLevel),
      position: p.teamPosition || '',
      kills: num(p.kills),
      deaths: num(p.deaths),
      assists: num(p.assists),
      cs: cs(p),
      gold: num(p.goldEarned),
      damage: num(p.totalDamageDealtToChampions),
      visionScore: num(p.visionScore),
      items: items(p),
    })),
  };
}

const CATEGORY_ORDER = ['COMBAT', 'EXPERTISE', 'TEAMWORK', 'COLLECTION', 'VETERANCY'];
const LEVEL_ORDER = [
  'NONE',
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'DIAMOND',
  'MASTER',
  'GRANDMASTER',
  'CHALLENGER',
];

const points = (p) => ({
  level: p?.level ?? 'NONE',
  current: num(p?.current),
  max: num(p?.max),
  percentile: round(p?.percentile, 3),
});

/** Player challenge progress joined with names from the challenge config. */
export function shapeChallenges(playerData, config, top = 12) {
  const names = new Map(
    (Array.isArray(config) ? config : []).map((c) => [
      c.id,
      {
        name: c.localizedNames?.en_US?.name ?? `#${c.id}`,
        description: c.localizedNames?.en_US?.shortDescription ?? '',
        thresholds: c.thresholds ?? {},
      },
    ]),
  );
  const best = (playerData.challenges ?? [])
    // ids under 10 are the category roll-ups, already reported in `categories`
    .filter((c) => c.challengeId > 10 && names.has(c.challengeId) && c.level !== 'NONE')
    .sort(
      (a, b) =>
        LEVEL_ORDER.indexOf(b.level) - LEVEL_ORDER.indexOf(a.level) ||
        num(a.percentile) - num(b.percentile),
    )
    .slice(0, top)
    .map((c) => {
      const meta = names.get(c.challengeId);
      const nextLevel = LEVEL_ORDER[LEVEL_ORDER.indexOf(c.level) + 1];
      return {
        id: c.challengeId,
        name: meta.name,
        description: meta.description,
        level: c.level,
        value: num(c.value),
        nextValue: nextLevel ? num(meta.thresholds[nextLevel]) : 0,
        percentile: round(c.percentile, 3),
      };
    });
  return {
    total: points(playerData.totalPoints),
    categories: CATEGORY_ORDER.filter((key) => playerData.categoryPoints?.[key]).map((key) => ({
      key,
      ...points(playerData.categoryPoints[key]),
    })),
    top: best,
  };
}

const english = (list) =>
  (list ?? []).find((t) => t.locale === 'en_US')?.content ?? list?.[0]?.content ?? '';

export function shapeStatus(data) {
  const shape = (kind) => (entry) => ({
    id: entry.id,
    kind,
    severity: entry.incident_severity ?? 'info',
    title: english(entry.titles),
    detail: english(entry.updates?.[0]?.translations),
    updatedAt: Date.parse(entry.updated_at ?? entry.created_at ?? '') || 0,
  });
  return {
    name: data.name ?? '',
    notices: [
      ...(data.incidents ?? []).map(shape('incident')),
      ...(data.maintenances ?? []).map(shape('maintenance')),
    ],
  };
}

export function shapeClash(tournaments, now = Date.now()) {
  return (Array.isArray(tournaments) ? tournaments : [])
    .flatMap((t) =>
      (t.schedule ?? []).map((s) => ({
        id: `${t.id}-${s.id}`,
        name: titleCase(t.nameKey),
        day: titleCase(t.nameKeySecondary),
        registrationAt: num(s.registrationTime),
        startAt: num(s.startTime),
        cancelled: Boolean(s.cancelled),
      })),
    )
    .filter((s) => s.startAt > now - 6 * 60 * 60 * 1000)
    .sort((a, b) => a.startAt - b.startAt);
}

function titleCase(key) {
  return String(key ?? '')
    .split('_')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

export function shapeLadder(league, names, size) {
  const entries = [...(league.entries ?? [])]
    .sort((a, b) => num(b.leaguePoints) - num(a.leaguePoints))
    .slice(0, size);
  return {
    tier: league.tier ?? 'CHALLENGER',
    entries: entries.map((e, index) => ({
      position: index + 1,
      puuid: e.puuid,
      gameName: names.get(e.puuid)?.gameName ?? '',
      tagLine: names.get(e.puuid)?.tagLine ?? '',
      lp: num(e.leaguePoints),
      wins: num(e.wins),
      losses: num(e.losses),
      hotStreak: Boolean(e.hotStreak),
    })),
  };
}

/** Data Dragon champion.json → { [numericId]: { name, image } }. */
export function shapeChampions(version, json) {
  const champions = {};
  for (const champ of Object.values(json.data ?? {})) {
    champions[champ.key] = { name: champ.name, image: champ.id, tags: champ.tags ?? [] };
  }
  return { version, champions };
}

const PARTICIPANT_FIELDS = [
  'puuid',
  'riotIdGameName',
  'riotIdTagline',
  'teamId',
  'championId',
  'champLevel',
  'teamPosition',
  'kills',
  'deaths',
  'assists',
  'totalMinionsKilled',
  'neutralMinionsKilled',
  'visionScore',
  'goldEarned',
  'totalDamageDealtToChampions',
  'item0',
  'item1',
  'item2',
  'item3',
  'item4',
  'item5',
  'item6',
  'summoner1Id',
  'summoner2Id',
  'win',
  'gameEndedInEarlySurrender',
];

/** A raw match cut down to the fields the shapers above read: what the server caches. */
export function trimMatch(match) {
  const info = match.info ?? {};
  return {
    metadata: { matchId: match.metadata?.matchId },
    info: {
      queueId: info.queueId,
      mapId: info.mapId,
      gameCreation: info.gameCreation,
      gameDuration: info.gameDuration,
      gameEndTimestamp: info.gameEndTimestamp,
      participants: (info.participants ?? []).map((p) => ({
        ...Object.fromEntries(PARTICIPANT_FIELDS.map((field) => [field, p[field]])),
        challenges: {
          laneMinionsFirst10Minutes: p.challenges?.laneMinionsFirst10Minutes,
          jungleCsBefore10Minutes: p.challenges?.jungleCsBefore10Minutes,
        },
      })),
      teams: (info.teams ?? []).map((team) => ({
        teamId: team.teamId,
        win: team.win,
        objectives: team.objectives,
      })),
    },
  };
}

const MAX_PURCHASES = 80;

/**
 * A match timeline (about 1 MB) cut down to each player's build: the ability taken at
 * every level and what they bought, in order. This is what the server caches.
 */
export function shapeBuilds(timeline) {
  const info = timeline.info ?? {};
  const builds = new Map(
    (info.participants ?? []).map((p) => [
      p.participantId,
      { participantId: p.participantId, puuid: p.puuid, skillOrder: [], purchases: [] },
    ]),
  );
  for (const frame of info.frames ?? []) {
    for (const event of frame.events ?? []) {
      const build = builds.get(event.participantId);
      if (!build) continue;
      if (event.type === 'SKILL_LEVEL_UP' && event.levelUpType === 'NORMAL') {
        build.skillOrder.push(event.skillSlot);
      } else if (event.type === 'ITEM_PURCHASED') {
        build.purchases.push({ at: Math.round(event.timestamp / 1000), itemId: event.itemId });
      } else if (event.type === 'ITEM_UNDO' && event.beforeId) {
        // A purchase taken back in the shop never happened as far as the build goes.
        const last = build.purchases.findLastIndex((p) => p.itemId === event.beforeId);
        if (last >= 0) build.purchases.splice(last, 1);
      }
    }
  }
  return {
    builds: [...builds.values()]
      .sort((a, b) => a.participantId - b.participantId)
      .map((build) => ({ ...build, purchases: build.purchases.slice(0, MAX_PURCHASES) })),
  };
}

const BLUE_TEAM = 100;
const RED_TEAM = 200;
// In a timeline the first five participants are the blue side.
const teamOf = (participantId) => (participantId >= 1 && participantId <= 5 ? BLUE_TEAM : RED_TEAM);
const otherTeam = (team) => (team === BLUE_TEAM ? RED_TEAM : BLUE_TEAM);
const MONSTERS = {
  DRAGON: 'dragon',
  BARON_NASHOR: 'baron',
  RIFTHERALD: 'herald',
  HORDE: 'grubs',
  ATAKHAN: 'atakhan',
};
const MAX_EVENTS = 300;

/**
 * The same timeline as a replay: where every player stood at each one-minute frame, with
 * their level and gold, and the kills, towers and monsters that fell, each with its place
 * on the map.
 */
export function shapeReplay(timeline) {
  const info = timeline.info ?? {};
  const ids = (info.participants ?? []).map((p) => p.participantId).sort((a, b) => a - b);
  const frames = (info.frames ?? []).map((frame) => ({
    at: Math.round(num(frame.timestamp) / 1000),
    players: ids.map((id) => {
      const p = frame.participantFrames?.[id] ?? {};
      return {
        x: num(p.position?.x),
        y: num(p.position?.y),
        level: num(p.level),
        gold: num(p.totalGold),
      };
    }),
  }));
  const events = [];
  for (const frame of info.frames ?? []) {
    for (const event of frame.events ?? []) {
      const base = {
        at: Math.round(num(event.timestamp) / 1000),
        x: num(event.position?.x),
        y: num(event.position?.y),
        actor: num(event.killerId),
        victim: 0,
        assists: event.assistingParticipantIds ?? [],
        detail: '',
      };
      if (event.type === 'CHAMPION_KILL') {
        events.push({
          ...base,
          kind: 'kill',
          victim: num(event.victimId),
          // A death with no killer (a tower or a monster) counts for the other side.
          team: base.actor ? teamOf(base.actor) : otherTeam(teamOf(event.victimId)),
        });
      } else if (event.type === 'BUILDING_KILL') {
        events.push({
          ...base,
          kind: event.buildingType === 'INHIBITOR_BUILDING' ? 'inhibitor' : 'tower',
          // `teamId` is the side that lost the building.
          team: otherTeam(event.teamId),
          detail: event.laneType ?? '',
        });
      } else if (event.type === 'ELITE_MONSTER_KILL' && MONSTERS[event.monsterType]) {
        events.push({
          ...base,
          kind: MONSTERS[event.monsterType],
          team: num(event.killerTeamId) || teamOf(base.actor),
          detail: event.monsterSubType ?? '',
        });
      }
    }
  }
  return { frames, events: events.slice(0, MAX_EVENTS) };
}

/** Everything the app reads from a timeline, shaped once and cached together. */
export function shapeTimeline(timeline) {
  return { ...shapeBuilds(timeline), replay: shapeReplay(timeline) };
}
