# Store submission

Everything that goes into the first Lanewise submission on the App Store and Google Play: the
text, the answers to each questionnaire, and the images. Update this file when a listing
changes, so the next release starts from what is live.

- iOS bundle ID and Android package: `app.lanewise.mobile`
- Version: `1.0.0`

Fields marked **you** need something only the account holder has (an email address, a URL, a
legal name). Nothing here was checked against the live consoles; where a console's wording may
differ, the text says so.

## Before either store will accept it

1. **A production Riot API key.** The key in use is a development key that expires every 24
   hours and is not allowed in a public product. Apply for a production key for the registered
   product in the Riot Developer Portal, and set it as `RIOT_API_KEY` on the server once
   approved. Riot reviews the product itself, so have a TestFlight or internal-test build ready
   to show them.
2. **A privacy policy at a public URL.** Both stores require one. The page lives in
   `site/privacy/index.html` and is published to GitHub Pages by the `Pages` workflow at
   `https://jerinjohnk.github.io/lanewise/privacy/`.
3. **A support URL.** `site/index.html`, published at `https://jerinjohnk.github.io/lanewise/`.
4. **Developer accounts.** Apple Developer Program, and a Google Play developer account. A
   personal Play account created since late 2023 must run a closed test with at least 12
   testers for 14 days before it can publish to production; check the current rule in Play
   Console.
5. **Release builds.** `eas build --profile production` for each platform. The `production`
   profile already points at the hosted API.

## Riot's rules that shape the listing

- The legal line at the end of both descriptions is the wording Riot asks products to carry.
  Keep it. The app shows the same text on its home and settings screens.
- The icon and feature graphic use no Riot artwork or logos. Keep it that way: Riot does not
  allow its logos or trademarks in a product's own branding.
- The name uses "LoL" to say what the app is for. If either store or Riot objects to the
  abbreviation in the title, fall back to `Lanewise` alone as the name and keep the game's name
  in the subtitle or short description.
- The screenshots show champion artwork, item icons and rank crests that belong to Riot. Riot
  permits this for approved products; the stores can still question third-party artwork, in
  which case the production-key approval is the evidence to send.
- The app lets people save and share champion artwork. Confirm with Riot during product review
  that this is acceptable; if it is not, remove the share button before release.

## Text shared by both stores

### Description (about 1,770 of 4,000)

```
Lanewise is a companion for League of Legends players who want to understand their games, not only count them. Look up any Riot ID and see ranks, recent matches and trends, then open a match to study how it was won.

PLAYER PROFILES
• Search any player by Riot ID, in every region
• Solo/Duo and Flex rank with tier crest, LP and win rate
• Recent matches with KDA, CS per minute and items
• Champion mastery and challenge progress
• Your recent searches are kept for quick access

TRENDS
• Win rate, KDA and form over the last 20 games
• Charts for CS per minute, vision, deaths and kill participation
• See what improved most and what slipped

MATCH ANALYSIS
• Both teams compared: kills, gold, damage, vision, towers, dragons and barons
• Build: the ability each player took at every level, their max order, and every shop trip with timestamps
• Replay: watch all ten champions move across the map minute by minute, with kills, towers and objectives marked where they happened and the gold lead at each moment
• Full scoreboard; tap any player to open their profile

CHAMPIONS AND ARTWORK
• Every champion with roles, play style, abilities, story and tips
• This week's free rotation
• Browse every skin's artwork full screen
• Share a picture or save it, and frame it for your lock screen first

ALSO
• Challenger ladder for Solo/Duo and Flex
• Clash schedule
• Server status notices
• Light and dark themes
• Designed for phones, tablets and foldables
• No account or sign-up needed, and no ads

Lanewise isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
```

### Rules the text follows

- No "best", "#1", "free" or "official": both stores reject such claims, and "official" would
  be false.
- Plain bullets, no emoji.
- "No account or sign-up needed, and no ads" is true today. Remove it if either is added.
- The replay bullet says "minute by minute" because that is how often Riot records positions.

## App Store Connect

### App information

| Field               | Value                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Name (28 of 30)     | `Lanewise: LoL Stats & Builds`                                                                                                        |
| Subtitle (30 of 30) | `Match history, builds, replays`                                                                                                      |
| Bundle ID           | `app.lanewise.mobile`                                                                                                                 |
| SKU                 | `lanewise-ios` (any unique string; never shown)                                                                                       |
| Primary language    | English (U.S.)                                                                                                                        |
| Primary category    | Reference                                                                                                                             |
| Secondary category  | Entertainment                                                                                                                         |
| Content rights      | Yes, it contains third-party content, and you have the rights to use it (Riot's developer terms, once the production key is approved) |
| Age rating          | See the questionnaire below                                                                                                           |

### Pricing and availability

- Price: Free. No in-app purchases.
- Availability: all countries and regions, unless you want to hold some back.

### Version 1.0.0

| Field                         | Value                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Promotional text (167 of 170) | `See how your League games are changing. Look up any player, replay a match on the map minute by minute, and study the ability order and item purchases behind each win.` |
| Description                   | The shared description above                                                                                                                                              |
| Keywords (97 of 100)          | `league,legends,match history,champion,ranked,tracker,replay,skins,wallpaper,clash,summoner,ladder`                                                                       |
| Support URL                   | `https://jerinjohnk.github.io/lanewise/`                                                                                                                                  |
| Marketing URL (optional)      | **you**, or leave empty                                                                                                                                                   |
| Copyright                     | `2026 <your name or company>` (**you**)                                                                                                                                   |
| Version                       | `1.0.0`                                                                                                                                                                   |
| What's New                    | Not asked for a first version                                                                                                                                             |

Keywords leave out words already in the name and subtitle (LoL, stats, builds, match, history,
replays): Apple indexes those on its own.

### App Privacy

- Privacy Policy URL: `https://jerinjohnk.github.io/lanewise/privacy/`
- Data collection: **Data Not Collected**.

That answer rests on these facts, so re-check them if the app changes: there is no account, no
analytics or crash SDK, no advertising and no tracking; recent searches and settings stay on
the device; the server keeps only short-lived request logs for diagnostics, which Apple does
not count as collection when they are not tied to a person or kept beyond servicing requests.
If you add analytics or crash reporting later, this answer changes.

### Age rating questionnaire

Expected answers. The console computes the rating; with these it should land in a low band.

| Question                     | Answer                                                               |
| ---------------------------- | -------------------------------------------------------------------- |
| Cartoon or fantasy violence  | Infrequent/Mild (champion artwork shows weapons and combat poses)    |
| Realistic violence           | None                                                                 |
| Sexual content or nudity     | None                                                                 |
| Profanity or crude humor     | None                                                                 |
| Alcohol, tobacco or drug use | None                                                                 |
| Mature or suggestive themes  | Infrequent/Mild (some champion artwork is stylised and revealing)    |
| Horror or fear themes        | None                                                                 |
| Gambling, contests           | None                                                                 |
| Unrestricted web access      | No                                                                   |
| User-generated content       | No (player names come from Riot's API; nothing is posted in the app) |
| Messaging or chat            | No                                                                   |
| Advertising                  | No                                                                   |

### Export compliance

The app uses only standard HTTPS. `ios.config.usesNonExemptEncryption` is set to `false` in
`app.json`, so App Store Connect will not ask on each upload.

### App Review information

| Field                                       | Value          |
| ------------------------------------------- | -------------- |
| Sign-in required                            | No             |
| Contact first name, last name, phone, email | **you**        |
| Notes                                       | The text below |

```
Lanewise is a companion app for the game League of Legends. It needs no account.

To try it: on the Search tab, enter a Riot ID such as "Faker" with tag "KR1" and region KR, or tap any player in the Ladder tab. Open a match from the profile to see the team comparison, the Build section and the map Replay. The Champions tab shows every champion; tap one, then tap a skin to open the artwork viewer.

Game data comes from Riot Games' official API through our own server. Champion artwork is loaded from Riot's public content network and is used under Riot's developer terms; our product is registered and approved with Riot (production API key). The app shows Riot's required legal notice on the Search and Settings screens.
```

Check the example Riot ID resolves on the production server before submitting, and replace it
if not. The last paragraph is only true once the production key is approved.

### Screenshots

Apple asks for one iPhone set and, because the app supports iPad, one iPad set. Up to ten per
set; the first three show in search results.

| Console slot        | Folder            | Size        |
| ------------------- | ----------------- | ----------- |
| iPhone 6.9" display | `ios/iphone-6.9/` | 1320 × 2868 |
| iPad 13" display    | `ios/ipad-13/`    | 2064 × 2752 |

Smaller iPhone and iPad sizes are scaled from these by App Store Connect.

iPhone, in upload order:

1. `06-replay.png` (map replay)
2. `02-profile.png` (ranks and recent matches)
3. `05-build.png` (ability order and purchases)
4. `04-match.png` (team comparison)
5. `03-trends.png` (trend charts)
6. `08-champion.png` (champion page)
7. `07-champions.png` (champion wall)
8. `09-artwork.png` (artwork viewer)
9. `10-lock-screen.png` (lock screen framing)
10. `01-home.png` (search and free rotation)

iPad, in upload order: `03-match.png`, `02-profile.png`, `04-champions.png`, `05-champion.png`,
`06-artwork.png`, `01-home.png`.

The app icon is taken from the build; `icon-1024.png` is a copy for anywhere else that asks.

## Google Play Console

### Main store listing

| Field                        | Value                                                                       |
| ---------------------------- | --------------------------------------------------------------------------- |
| App name (28 of 30)          | `Lanewise: LoL Stats & Builds`                                              |
| Short description (73 of 80) | `League of Legends match history, builds, map replays and champion artwork` |
| Full description             | The shared description above                                                |
| App icon                     | `play/icon-512.png` (512 × 512)                                             |
| Feature graphic              | `play/feature-graphic.png` (1024 × 500)                                     |
| Phone screenshots (2 to 8)   | `play/phone/` (1080 × 1920)                                                 |
| 7-inch tablet screenshots    | `play/tablet-7/` (1200 × 1920)                                              |
| 10-inch tablet screenshots   | `play/tablet-10/` (1600 × 2560)                                             |
| Video                        | None                                                                        |

Play takes at most eight phone screenshots and the folder holds nine, so pick eight. Suggested
order: `06-replay.png`, `02-profile.png`, `05-build.png`, `04-match.png`, `08-champion.png`,
`07-champions.png`, `09-artwork.png`, `01-home.png` (leaving out `03-trends.png`).

Tablets, same order for both sizes: `03-match.png`, `02-profile.png`, `04-champions.png`,
`05-champion.png`, `06-artwork.png`, `01-home.png`.

### Store settings

| Field       | Value                                                                                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App or game | App                                                                                                                                                             |
| Category    | Entertainment                                                                                                                                                   |
| Tags        | Pick up to five from the console's list; search it for `esports`, `game guide`, `stats`, `reference`. The exact tag names were not checked against the console. |
| Email       | **you**                                                                                                                                                         |
| Website     | **you**                                                                                                                                                         |
| Phone       | Optional                                                                                                                                                        |

It is listed as an app, not a game: it is a companion, and choosing "game" brings game-only
requirements.

### App content

| Section            | Answer                                                                       |
| ------------------ | ---------------------------------------------------------------------------- |
| Privacy policy     | `https://jerinjohnk.github.io/lanewise/privacy/`                             |
| Ads                | No, the app does not contain ads                                             |
| App access         | All functionality is available without special access                        |
| Content rating     | Questionnaire below                                                          |
| Target audience    | 13 and over. Do not tick any band under 13: that brings the Families policy. |
| News app           | No                                                                           |
| Data safety        | Below                                                                        |
| Government app     | No                                                                           |
| Financial features | None                                                                         |
| Health             | None                                                                         |
| Advertising ID     | No, the app does not use an advertising ID                                   |

### Content rating questionnaire

Category: **Reference, News, or Educational** (or "Utility, Productivity, Communication, or
Other" if that is the closer choice offered).

| Question                               | Answer                                               |
| -------------------------------------- | ---------------------------------------------------- |
| Violence                               | Yes, mild: fantasy artwork only, nothing interactive |
| Sexuality                              | No                                                   |
| Language                               | No                                                   |
| Controlled substances                  | No                                                   |
| Gambling                               | No                                                   |
| Users can interact or exchange content | No                                                   |
| Shares the user's location             | No                                                   |
| Allows purchases of digital goods      | No                                                   |

### Data safety

| Question                                                           | Answer                                    |
| ------------------------------------------------------------------ | ----------------------------------------- |
| Does the app collect or share any of the required user data types? | No                                        |
| Is all user data encrypted in transit?                             | Yes                                       |
| Do you provide a way to request data deletion?                     | Not applicable: no user data is collected |

The same facts as the Apple privacy answer apply. Play's definition excludes data processed
only on the device and data that is not tied to a user; the Riot IDs people look up are public
game identifiers, not the user's own data.

### Release

- Play App Signing: accept it when creating the first release.
- Upload the `.aab` from `eas build --platform android --profile production`.
- Release notes for 1.0.0:

```
First release: player profiles and trends, match analysis with builds and a map replay, every champion with artwork, the Challenger ladder and the Clash schedule.
```

## Images

### Regenerating the icon and feature graphic

Both come from one vector mark. Edit `design/brand/build.py` and run it (needs `rsvg-convert`):

```
python3 design/brand/build.py
```

It rewrites `assets/images/icon.png`, the Android adaptive and monochrome icons, the splash
image, `store/icon-1024.png`, `store/play/icon-512.png` and `store/play/feature-graphic.png`.

### Retaking the screenshots

They were taken from development builds in the dark theme, against the server's sample data
(`pnpm server` with no API key), so no real player appears in them.

- iOS: the iPhone 18 Pro Max and iPad Pro 13-inch simulators, with
  `xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100`.
- Android: one emulator, resized for each set with `adb shell wm size` and `wm density`
  (phone `1080x1920` at the default density; 7-inch `1200x1920` and 10-inch `1600x2560`, both
  at density `320`), with SystemUI demo mode for a clean status bar. Captured with
  `adb shell screencap`, deep links opened with `adb shell am start -a android.intent.action.VIEW -d <link> app.lanewise.mobile`.
  Reset afterwards with `wm size reset` and `wm density reset`. The phone set is 9:16 because
  Play rejects screenshots taller than twice their width.
- Screens open by deep link: `lanewise://player/na1/fixture-emberlane-na1`,
  `lanewise://match/na1/FX_0_fixture-emberlane-na1?focus=fixture-emberlane-na1`,
  `lanewise://champion/103`, `lanewise://champion/103/skins?skin=14`.
- Opening three profiles first fills the recent-players list on the home screen.
- The replay shot is the match screen scrolled to the Replay card, played for about nine
  seconds and paused.
