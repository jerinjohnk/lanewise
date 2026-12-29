// HTTP layer: a GET-only allowlist of routes, input validation, per-client throttling.
import { Buffer } from 'node:buffer';

import { PLATFORMS, UpstreamError } from './riot.mjs';

const PUUID = '([A-Za-z0-9_-]{8,100})';
const PLATFORM = '([a-z0-9]{2,4})';
const MATCH_ID = '([A-Z0-9]{2,5}_[A-Za-z0-9_-]{1,110})';
const NAME = '([^/]{1,48})';

const int = (value, fallback, min, max) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Riot IDs: game name 3–16 chars, tag 3–5 letters/digits. */
function riotId(rawName, rawTag) {
  let gameName;
  let tagLine;
  try {
    gameName = decodeURIComponent(rawName).trim();
    tagLine = decodeURIComponent(rawTag).trim();
  } catch {
    return null;
  }
  if (gameName.length < 3 || gameName.length > 16) return null;
  if (!/^[\p{L}\p{N}]{3,5}$/u.test(tagLine)) return null;
  return { gameName, tagLine };
}

function routes(service) {
  const bad = () => {
    throw new UpstreamError(400, 'bad request');
  };
  return [
    [`^/v1/health$`, () => ({ ok: true, mode: service.mode }), 0],
    [`^/v1/static/champions$`, () => service.champions(), 3600],
    [
      `^/v1/players/${PLATFORM}/by-riot-id/${NAME}/${NAME}$`,
      (m) => {
        const id = riotId(m[2], m[3]) ?? bad();
        return service.profileByRiotId(m[1], id.gameName, id.tagLine);
      },
      30,
    ],
    [`^/v1/players/${PLATFORM}/${PUUID}$`, (m) => service.profile(m[1], m[2]), 30],
    [
      `^/v1/players/${PLATFORM}/${PUUID}/matches$`,
      (m, query) =>
        service.matches(
          m[1],
          m[2],
          int(query.get('start'), 0, 0, 900),
          int(query.get('count'), 10, 1, 20),
        ),
      30,
    ],
    [`^/v1/players/${PLATFORM}/${PUUID}/mastery$`, (m) => service.mastery(m[1], m[2]), 120],
    [`^/v1/players/${PLATFORM}/${PUUID}/challenges$`, (m) => service.challenges(m[1], m[2]), 120],
    [`^/v1/matches/${PLATFORM}/${MATCH_ID}$`, (m) => service.matchDetail(m[1], m[2]), 86400],
    [`^/v1/matches/${PLATFORM}/${MATCH_ID}/builds$`, (m) => service.matchBuilds(m[1], m[2]), 86400],
    [`^/v1/platform/${PLATFORM}/ladder/(solo|flex)$`, (m) => service.ladder(m[1], m[2]), 300],
    [`^/v1/platform/${PLATFORM}/rotation$`, (m) => service.rotation(m[1]), 600],
    [`^/v1/platform/${PLATFORM}/status$`, (m) => service.status(m[1]), 30],
    [`^/v1/platform/${PLATFORM}/clash$`, (m) => service.clash(m[1]), 600],
  ].map(([pattern, handler, maxAge]) => ({
    pattern: new RegExp(pattern),
    handler,
    maxAge,
    // On these routes the first capture is the platform and must be a known one.
    hasPlatform: pattern.includes(PLATFORM),
  }));
}

const MESSAGES = {
  400: 'bad_request',
  404: 'not_found',
  405: 'method_not_allowed',
  429: 'rate_limited',
  502: 'upstream_unavailable',
};

/** Fixed-window counter per client address. */
export function createThrottle(max = 120, windowMs = 60_000, now = Date.now) {
  const hits = new Map();
  return function allow(client) {
    const t = now();
    const entry = hits.get(client);
    if (!entry || t - entry.start >= windowMs) {
      if (hits.size > 5000) hits.clear();
      hits.set(client, { start: t, count: 1 });
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}

export function createHandler(
  service,
  { throttle = createThrottle(), log = () => {}, trustProxy = false } = {},
) {
  const table = routes(service);

  /** @returns {Promise<{status:number, body:unknown, maxAge?:number}>} */
  async function resolve(method, url, client) {
    if (method !== 'GET') return { status: 405, body: { error: MESSAGES[405] } };
    if (!throttle(client)) return { status: 429, body: { error: MESSAGES[429] } };
    const { pathname, searchParams } = new URL(url, 'http://local');
    for (const { pattern, handler, maxAge, hasPlatform } of table) {
      const m = pattern.exec(pathname);
      if (!m) continue;
      if (hasPlatform && !Object.hasOwn(PLATFORMS, m[1])) {
        return { status: 400, body: { error: MESSAGES[400] } };
      }
      try {
        const body = await handler(m, searchParams);
        // A stand-in answer must not be kept by the client.
        return { status: 200, body, maxAge: body?.partial ? 0 : maxAge };
      } catch (error) {
        const status = error instanceof UpstreamError ? error.status : 502;
        if (!(error instanceof UpstreamError)) log(`error ${pathname}: ${error?.message}`);
        return { status, body: { error: MESSAGES[status] ?? MESSAGES[502] } };
      }
    }
    return { status: 404, body: { error: MESSAGES[404] } };
  }

  return async function onRequest(req, res) {
    const started = Date.now();
    // Behind a reverse proxy every request comes from the proxy's address: take the
    // caller from X-Forwarded-For, but only when told the proxy is ours (TRUST_PROXY=1).
    const forwarded = trustProxy ? String(req.headers?.['x-forwarded-for'] ?? '') : '';
    const client = forwarded.split(',')[0].trim() || (req.socket.remoteAddress ?? 'unknown');
    const { status, body, maxAge } = await resolve(req.method, req.url ?? '/', client);
    const payload = JSON.stringify(body);
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(payload),
      'cache-control': status === 200 && maxAge ? `private, max-age=${maxAge}` : 'no-store',
      'x-content-type-options': 'nosniff',
    });
    res.end(payload);
    log(`${req.method} ${String(req.url).split('?')[0]} ${status} ${Date.now() - started}ms`);
  };
}
