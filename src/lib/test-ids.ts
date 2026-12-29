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
  champions: {
    list: 'champions.list',
    item: 'champions.item',
    searchInput: 'champions.search-input',
    roleButton: 'champions.role-button',
    errorScreen: 'champions.error-screen',
  },
  champion: {
    screen: 'champion.screen',
    nameText: 'champion.name-text',
    backButton: 'champion.back-button',
    abilityButton: 'champion.ability-button',
    abilityText: 'champion.ability-text',
    skinItem: 'champion.skin-item',
    loreButton: 'champion.lore-button',
    errorScreen: 'champion.error-screen',
  },
  skins: {
    screen: 'skins.screen',
    closeButton: 'skins.close-button',
    shareButton: 'skins.share-button',
    previewButton: 'skins.preview-button',
    cancelButton: 'skins.cancel-button',
    shapeButton: { tall: 'skins.shape-tall-button', wide: 'skins.shape-wide-button' },
    nameText: 'skins.name-text',
    errorText: 'skins.error-text',
  },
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
    buildPlayerButton: 'match.build-player-button',
    buildOrderText: 'match.build-order-text',
    buildRetryButton: 'match.build-retry-button',
    purchaseItem: 'match.purchase-item',
    replayMap: 'match.replay-map',
    replayPlayButton: 'match.replay-play-button',
    replayTimeline: 'match.replay-timeline',
    replayTimeText: 'match.replay-time-text',
    replayLeadText: 'match.replay-lead-text',
    replayEventItem: 'match.replay-event-item',
    replayRetryButton: 'match.replay-retry-button',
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
