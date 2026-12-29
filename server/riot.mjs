// Riot API client: host routing, rate limiting, caching, in-flight de-duplication.
// The key is read from the environment by the caller and never leaves this process.

export const PLATFORMS = {
  na1: 'americas',
  br1: 'americas',
  la1: 'americas',
  la2: 'americas',
  euw1: 'europe',
  eun1: 'europe',
  tr1: 'europe',
  ru: 'europe',
  me1: 'europe',
  kr: 'asia',
  jp1: 'asia',
  oc1: 'sea',
  sg2: 'sea',
  tw2: 'sea',
  vn2: 'sea',
};

/** match-v5 lives on the routing region; account-v1 has no `sea` cluster. */
export const matchRegion = (platform) => PLATFORMS[platform];
export const accountRegion = (platform) =>
  PLATFORMS[platform] === 'sea' ? 'asia' : PLATFORMS[platform];

export class UpstreamError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Sliding-window limiter: every window must have room before a call starts. */
export function createLimiter(windows, now = Date.now, maxWaitMs = 5000) {
  const stamps = [];
  const longest = Math.max(...windows.map((w) => w.ms));
  let chain = Promise.resolve();

  const waitTime = () => {
    const t = now();
    while (stamps.length > 0 && t - stamps[0] >= longest) stamps.shift();
    let wait = 0;
    for (const { max, ms } of windows) {
      const inWindow = stamps.filter((s) => t - s < ms);
      if (inWindow.length >= max) {
        wait = Math.max(wait, inWindow[inWindow.length - max] + ms - t);
      }
    }
    return wait;
  };

  return function acquire() {
    const turn = chain.then(async () => {
      for (let wait = waitTime(); wait > 0; wait = waitTime()) {
        // A long queue would outlive the app's own timeout: say "busy" now instead.
        if (wait > maxWaitMs) throw new UpstreamError(429, 'local rate limit');
        await new Promise((resolve) => setTimeout(resolve, wait + 5));
      }
      stamps.push(now());
    });
    chain = turn.catch(() => {});
    return turn;
  };
}

/** Small LRU with per-entry expiry. */
export function createCache(maxEntries = 3000, now = Date.now) {
  const map = new Map();
  return {
    get(key) {
      const hit = map.get(key);
      if (!hit) return undefined;
      if (hit.expires <= now()) {
        map.delete(key);
        return undefined;
      }
      map.delete(key);
      map.set(key, hit);
      return hit.value;
    },
    set(key, value, ttlMs) {
      map.delete(key);
      map.set(key, { value, expires: now() + ttlMs });
      if (map.size > maxEntries) map.delete(map.keys().next().value);
    },
    get size() {
      return map.size;
    },
  };
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
export const TTL = {
  account: 6 * HOUR,
  summoner: 5 * MINUTE,
  league: 2 * MINUTE,
  mastery: 10 * MINUTE,
  matchIds: MINUTE,
  match: 30 * 24 * HOUR, // a finished match never changes
  challenges: 10 * MINUTE,
  challengeConfig: 24 * HOUR,
  ladder: 10 * MINUTE,
  rotation: HOUR,
  status: MINUTE,
  clash: 30 * MINUTE,
  staticData: 12 * HOUR,
};

export function createRiotClient({
  apiKey,
  fetchImpl = fetch,
  limits = [
    { max: 20, ms: SECOND },
    { max: 100, ms: 2 * MINUTE },
  ],
  cache = createCache(),
}) {
  const acquire = createLimiter(limits);
  const inFlight = new Map();

  async function call(host, path, attempt = 0) {
    await acquire();
    const response = await fetchImpl(`https://${host}.api.riotgames.com${path}`, {
      headers: { 'X-Riot-Token': apiKey },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 429 && attempt < 2) {
      const retryAfter = Number(response.headers.get('retry-after')) || 1;
      await new Promise((resolve) => setTimeout(resolve, Math.min(retryAfter, 10) * SECOND));
      return call(host, path, attempt + 1);
    }
    if (!response.ok) {
      // Never forward Riot's body: it can echo the request, and 401/403 mean a server-side key problem.
      const status = [404, 429].includes(response.status) ? response.status : 502;
      throw new UpstreamError(status, `riot ${response.status}`);
    }
    return response.json();
  }

  /** GET with cache + de-duplication. `host` is a platform or a routing region. */
  function get(host, path, ttlMs, trim) {
    const key = `${host}${path}`;
    const cached = cache.get(key);
    if (cached !== undefined) return Promise.resolve(cached);
    const pending = inFlight.get(key);
    if (pending) return pending;
    const request = call(host, path)
      .then((raw) => {
        // `trim` keeps only what is used, so the cache holds kilobytes, not whole payloads.
        const value = trim ? trim(raw) : raw;
        cache.set(key, value, ttlMs);
        return value;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, request);
    return request;
  }

  return { get, cache };
}

/** Run `task` over `items` with a concurrency cap, keeping order. */
export async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
