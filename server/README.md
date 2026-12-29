# Lanewise API

A small proxy between the app and the Riot Games API. It exists so the Riot key stays on a
server: anything shipped inside an app can be read out of it, and Riot revokes keys that
leak.

```sh
pnpm server        # http://127.0.0.1:8787
pnpm server:test
```

No dependencies: Node 22.13+ only.

## Sample data or live data

- **No key** (the default): every route answers with made-up but stable sample data.
  Search any Riot ID, such as `Mossglow#NA1`; search `Nobody#NA1` to see "not found".
- **With a key**: copy `.env.example` to `.env`, put the key in `RIOT_API_KEY`, restart.
  The start-up line says `live data`.

`server/.env` is git-ignored. Never put the key in the app's `.env` files or in an
`EXPO_PUBLIC_*` variable: those are compiled into the app.

## What it does

| File           | Job                                                                       |
| -------------- | ------------------------------------------------------------------------- |
| `index.mjs`    | Starts the HTTP server, picks live or sample data                         |
| `app.mjs`      | The routes: GET only, a fixed list, inputs validated, per-client throttle |
| `service.mjs`  | One interface with two implementations: Riot API and sample data          |
| `riot.mjs`     | Riot client: host routing, rate limiting, cache, in-flight de-duplication |
| `shape.mjs`    | Trims Riot payloads to what the app draws (a match: ~60 KB down to <1 KB) |
| `fixtures.mjs` | The sample data                                                           |

Rate limits default to a development key's (20 requests a second, 100 every two minutes).
Calls beyond that wait in line instead of failing. A finished match never changes, so it
is cached for 30 days; a profile for a few minutes.

## Routes

```
GET /v1/health
GET /v1/static/champions
GET /v1/players/:platform/by-riot-id/:gameName/:tagLine
GET /v1/players/:platform/:puuid
GET /v1/players/:platform/:puuid/matches?start=0&count=10
GET /v1/players/:platform/:puuid/mastery
GET /v1/players/:platform/:puuid/challenges
GET /v1/matches/:platform/:matchId
GET /v1/matches/:platform/:matchId/builds   (each player's build, plus the map replay)
GET /v1/platform/:platform/ladder/(solo|flex)
GET /v1/platform/:platform/rotation
GET /v1/platform/:platform/status
GET /v1/platform/:platform/clash
```

Errors are `{ "error": "<code>" }` with 400, 404, 405, 429 or 502. Riot's own error text
is never passed on.

## Deploy on Render

`render.yaml` at the repository root describes the service.

1. Push the repository to GitHub (a private repository is fine).
2. In Render: **New > Blueprint**, connect the repository, and enter `RIOT_API_KEY` when
   asked. Leave it empty to deploy with sample data first.
3. When the deploy finishes, open `https://<service>.onrender.com/v1/health`. It answers
   `{"ok":true,"mode":"live"}` (or `"fixture"` without a key).
4. Put that address in `eas.json` as `EXPO_PUBLIC_API_URL` for the `preview` and
   `production` profiles.

A free instance sleeps after about 15 minutes without traffic and takes up to a minute to
wake, and its cache starts empty each time. A development Riot key expires every 24 hours:
replace it under **Environment** in the Render dashboard, which restarts the service.

## Before production

This runs as one process with an in-memory cache, which is right for development and a
small launch. For production it needs a host with HTTPS, a production Riot key (apply on
the developer portal), the rate limits in `riot.mjs` raised to that key's, and a shared
cache if it runs as more than one instance.
