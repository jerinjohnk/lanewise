// One interface, two implementations: live (Riot API) and fixture (sample data).
import * as fx from './fixtures.mjs';
import { accountRegion, mapLimit, matchRegion, TTL, UpstreamError } from './riot.mjs';
import {
  shapeChallenges,
  shapeChampions,
  shapeClash,
  shapeLadder,
  shapeMastery,
  shapeMatchDetail,
  shapeMatchSummary,
  shapeProfile,
  shapeStatus,
  trimMatch,
  shapeTimeline,
} from './shape.mjs';

const DDRAGON = 'https://ddragon.leagueoflegends.com';
const QUEUES = { solo: 'RANKED_SOLO_5x5', flex: 'RANKED_FLEX_SR' };
const LADDER_SIZE = 20;
const enc = encodeURIComponent;

/** Champion names/images come from the public Data Dragon CDN: no key involved. */
export function createStaticData({ fetchImpl = fetch, now = Date.now } = {}) {
  let cached = null;
  return async function champions() {
    if (cached && cached.expires > now()) return cached.value;
    try {
      const options = { signal: AbortSignal.timeout(8000) };
      const versions = await (await fetchImpl(`${DDRAGON}/api/versions.json`, options)).json();
      const version = versions[0];
      const json = await (
        await fetchImpl(`${DDRAGON}/cdn/${version}/data/en_US/champion.json`, options)
      ).json();
      cached = { value: shapeChampions(version, json), expires: now() + TTL.staticData };
    } catch {
      // Offline or CDN trouble: a small built-in table keeps the app usable. Retry soon.
      // A table that loaded before stays in use; the stand-in is only for a cold start.
      cached = {
        value: cached?.value ?? {
          version: fx.FALLBACK_VERSION,
          partial: true,
          champions: fx.FALLBACK_CHAMPIONS,
        },
        expires: now() + 60_000,
      };
    }
    return cached.value;
  };
}

export function createLiveService(riot, staticData = createStaticData()) {
  const account = (platform, puuid) =>
    riot.get(accountRegion(platform), `/riot/account/v1/accounts/by-puuid/${puuid}`, TTL.account);

  async function profileFor(platform, acct) {
    const puuid = acct.puuid;
    const [summoner, leagues, masteryTop, masteryScore] = await Promise.all([
      riot.get(platform, `/lol/summoner/v4/summoners/by-puuid/${puuid}`, TTL.summoner),
      riot.get(platform, `/lol/league/v4/entries/by-puuid/${puuid}`, TTL.league),
      riot.get(
        platform,
        `/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=8`,
        TTL.mastery,
      ),
      riot.get(platform, `/lol/champion-mastery/v4/scores/by-puuid/${puuid}`, TTL.mastery),
    ]);
    return shapeProfile({ platform, account: acct, summoner, leagues, masteryTop, masteryScore });
  }

  const match = (platform, id) =>
    riot.get(matchRegion(platform), `/lol/match/v5/matches/${id}`, TTL.match, trimMatch);

  return {
    mode: 'live',
    champions: staticData,

    async profileByRiotId(platform, gameName, tagLine) {
      const acct = await riot.get(
        accountRegion(platform),
        `/riot/account/v1/accounts/by-riot-id/${enc(gameName)}/${enc(tagLine)}`,
        TTL.account,
      );
      return profileFor(platform, acct);
    },

    async profile(platform, puuid) {
      return profileFor(platform, await account(platform, puuid));
    },

    async matches(platform, puuid, start, count) {
      const ids = await riot.get(
        matchRegion(platform),
        `/lol/match/v5/matches/by-puuid/${puuid}/ids?start=${start}&count=${count}`,
        TTL.matchIds,
      );
      const loaded = await mapLimit(ids, 5, (id) =>
        // One broken match must not blank the whole page.
        match(platform, id).catch((error) => {
          if (error instanceof UpstreamError && error.status === 429) throw error;
          return null;
        }),
      );
      return {
        items: loaded.map((m) => (m ? shapeMatchSummary(m, puuid) : null)).filter(Boolean),
        nextStart: ids.length === count ? start + count : null,
      };
    },

    async matchDetail(platform, id) {
      return shapeMatchDetail(await match(platform, id));
    },

    async matchBuilds(platform, id) {
      return riot.get(
        matchRegion(platform),
        `/lol/match/v5/matches/${id}/timeline`,
        TTL.match,
        shapeTimeline,
      );
    },

    async mastery(platform, puuid) {
      return shapeMastery(
        await riot.get(
          platform,
          `/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}`,
          TTL.mastery,
        ),
      );
    },

    async challenges(platform, puuid) {
      const [player, config] = await Promise.all([
        riot.get(platform, `/lol/challenges/v1/player-data/${puuid}`, TTL.challenges),
        riot.get(platform, '/lol/challenges/v1/challenges/config', TTL.challengeConfig),
      ]);
      return shapeChallenges(player, config);
    },

    async ladder(platform, queue) {
      const league = await riot.get(
        platform,
        `/lol/league/v4/challengerleagues/by-queue/${QUEUES[queue]}`,
        TTL.ladder,
      );
      const top = [...(league.entries ?? [])]
        .sort((a, b) => b.leaguePoints - a.leaguePoints)
        .slice(0, LADDER_SIZE);
      // League entries carry no names any more; resolve them (cached for hours).
      const names = new Map();
      await mapLimit(top, 5, async (entry) => {
        const acct = await account(platform, entry.puuid).catch(() => null);
        if (acct) names.set(entry.puuid, acct);
      });
      return shapeLadder(league, names, LADDER_SIZE);
    },

    async rotation(platform) {
      const data = await riot.get(platform, '/lol/platform/v3/champion-rotations', TTL.rotation);
      return {
        freeChampionIds: data.freeChampionIds ?? [],
        newPlayerChampionIds: data.freeChampionIdsForNewPlayers ?? [],
      };
    },

    async status(platform) {
      return shapeStatus(await riot.get(platform, '/lol/status/v4/platform-data', TTL.status));
    },

    async clash(platform) {
      return shapeClash(await riot.get(platform, '/lol/clash/v1/tournaments', TTL.clash));
    },
  };
}

export function createFixtureService(staticData = createStaticData()) {
  const notFound = () => {
    throw new UpstreamError(404, 'not found');
  };
  return {
    mode: 'fixture',
    champions: staticData,
    async profileByRiotId(platform, gameName, tagLine) {
      // Lets the "player not found" path be exercised without a key.
      if (gameName.toLowerCase() === 'nobody') notFound();
      return fx.profile(platform, fx.fixturePuuid(gameName, tagLine), { gameName, tagLine });
    },
    async profile(platform, puuid) {
      return fx.profile(platform, puuid);
    },
    async matches(_platform, puuid, start, count) {
      return fx.matches(puuid, start, count);
    },
    async matchDetail(_platform, id) {
      return fx.matchDetail(id) ?? notFound();
    },
    async matchBuilds(_platform, id) {
      return fx.matchBuilds(id) ?? notFound();
    },
    async mastery(_platform, puuid) {
      return fx.mastery(puuid);
    },
    async challenges(_platform, puuid) {
      return fx.challenges(puuid);
    },
    async ladder(platform, queue) {
      return fx.ladder(platform, queue, LADDER_SIZE);
    },
    async rotation(platform) {
      return fx.rotation(platform);
    },
    async status(platform) {
      return fx.status(platform);
    },
    async clash() {
      return fx.clash();
    },
  };
}
