// Every testID in the app, in one place. Jest, Maestro and device agents find elements by
// the same string. Format: `<scope>.<element>[.<position>]`, lowercase kebab-case, the
// element ending in its role (-button, -input, -list, -item, -text, -screen).
// List items are keyed by position, never by API data: an id from one account breaks the
// test on every other account and puts player identifiers in the accessibility tree.
const TEST_IDS = {
  home: {
    screen: 'home.screen',
    searchInput: 'home.search-input',
    searchButton: 'home.search-button',
    searchErrorText: 'home.search-error-text',
    regionButton: 'home.region-button',
    recentItem: 'home.recent-item',
    recentRemoveButton: 'home.recent-remove-button',
    clearRecentsButton: 'home.clear-recents-button',
    rotationItem: 'home.rotation-item',
    statusText: 'home.status-text',
  },
  region: { item: 'region.item' },
  player: {
    list: 'player.list',
    nameText: 'player.name-text',
    backButton: 'player.back-button',
    errorScreen: 'player.error-screen',
    segment: 'player.segment',
    matchItem: 'player.match-item',
    masteryItem: 'player.mastery-item',
    challengeItem: 'player.challenge-item',
    insightItem: 'player.insight-item',
    sectionRetryButton: 'player.section-retry-button',
    freshnessText: 'player.freshness-text',
    loadMoreButton: 'player.load-more-button',
  },
  match: {
    screen: 'match.screen',
    resultText: 'match.result-text',
    errorScreen: 'match.error-screen',
    playerItem: 'match.player-item',
  },
  ladder: {
    list: 'ladder.list',
    item: 'ladder.item',
    segment: 'ladder.segment',
    errorScreen: 'ladder.error-screen',
    regionButton: 'ladder.region-button',
  },
  clash: {
    list: 'clash.list',
    item: 'clash.item',
    errorScreen: 'clash.error-screen',
    regionButton: 'clash.region-button',
  },
  settings: {
    screen: 'settings.screen',
    themeSegment: 'settings.theme-segment',
    regionButton: 'settings.region-button',
  },
} as const;

const testIdFor = (base: string, index: number) => `${base}.${index}`;

// A shared component takes one `testID` and derives its parts' ids from it.
const childTestId = (testID: string | undefined, part: string) =>
  testID ? `${testID}.${part}` : undefined;

export { childTestId, TEST_IDS, testIdFor };
