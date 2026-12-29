# Lanewise

A League of Legends companion: look up any player by Riot ID and see their rank, match
history, champion mastery, challenges and how their habits are trending. Built with React
Native on Expo. Conventions are in [docs/conventions.md](docs/conventions.md); rules for
coding agents are in [AGENTS.md](AGENTS.md).

Lanewise isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot
Games or anyone officially involved in producing or managing Riot Games properties. Riot
Games, and all associated properties are trademarks or registered trademarks of Riot
Games, Inc.

## Run

Two processes: the API proxy and the app.

```bash
pnpm install
cp .env.example .env.local      # points the app at http://localhost:8787
pnpm server                     # terminal 1: the API (sample data until it has a key)
pnpm ios                        # terminal 2: or pnpm android
```

The app needs a development build (it uses native modules Expo Go does not include).
`pnpm ios` / `pnpm android` build and install one; after that `pnpm start` is enough until
a native dependency changes.

- **Live data**: put your Riot key in `server/.env` (see [server/README.md](server/README.md)).
  The key never goes in the app.
- **Android emulator**: `localhost` is the emulator itself. Set
  `EXPO_PUBLIC_API_URL=http://10.0.2.2:8787` in `.env.local`.
- **A real phone**: start the server with `HOST=0.0.0.0` and use your computer's LAN
  address in `.env.local`.

## What is where

| Folder                   | Holds                                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `server/`                | The API proxy that holds the Riot key                                                                       |
| `src/app/`               | Routes only: four tabs, the profile, a match, the region picker                                             |
| `src/features/home`      | Riot ID search, recent players, free rotation, server status                                                |
| `src/features/player`    | The profile: header, ranks, matches, trends, mastery, challenges                                            |
| `src/features/insights`  | Trend maths, computed on the device from cached matches                                                     |
| `src/features/match`     | Team comparison, each player's build, map replay, scoreboard                                                |
| `src/features/champions` | Champion wall, champion detail, full-screen artwork (tall or wide) with share, save and lock-screen framing |
| `src/features/ladder`    | Challenger ladder                                                                                           |
| `src/features/clash`     | Clash schedule                                                                                              |
| `src/components/ui`      | Shared pieces: press feedback, segmented control, ring, bars                                                |
| `src/api`, `src/queries` | Request functions with zod schemas; query keys and cache times                                              |

## Riot policy notes

- Lanewise shows finished-game statistics. It does not estimate hidden ratings (MMR) and
  gives no guidance during a live game; keep it that way when adding features.
- The notice above must stay visible in the app (Home and Settings show it).
- A production key needs an approved product on the Riot developer portal.

## Check

```bash
pnpm typecheck && pnpm lint && pnpm test
pnpm server:test                # the API proxy
pnpm check:expo                 # dependency versions fit the Expo SDK
pnpm bundle:check               # production bundle size against the budget
maestro test -e APP_ID=<bundle identifier> .maestro/smoke.yaml   # release or preview build
```

## Develop

- Storybook: open the `/storybook` route in a development build.
- Debug: press `j` in Metro for React Native DevTools with the Rozenite panels (query
  cache, network, storage, navigation).
- Agent skills are pinned in `skills-lock.json`: `pnpm skills:check`, `pnpm skills:update`.

## Release

`eas.json` has `development`, `simulator`, `preview` and `production` build profiles.
`preview` and `production` point at `https://lanewise-api.onrender.com`, the API on
Render (see [server/README.md](server/README.md)).
