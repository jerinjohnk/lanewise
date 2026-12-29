// Central mocks: a test never mocks these again. To change one member for a test use
// `jest.mocked(x).mockReturnValueOnce(...)`, or `mockReturnValue` for the mocks whose
// default is re-applied in `beforeEach` below (clearMocks clears calls, not return values).
// Unistyles ships its own mock, which registers itself; the themes are then configured
// exactly as the app does it, so `theme.colors.x` in a style resolves in tests.
require('react-native-unistyles/mocks');
require('@/theme/unistyles');

const mockMemory = new Map<string, string>();

jest.mock('@/lib/storage', () => ({
  kvStorage: {
    getItem: (key: string) => mockMemory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      mockMemory.set(key, value);
    },
    removeItem: (key: string) => {
      mockMemory.delete(key);
    },
  },
}));

jest.mock('@/lib/secure-store', () => ({
  getAuthToken: jest.fn(() => null),
  setAuthToken: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useRouter: () => require('expo-router').router,
  useLocalSearchParams: jest.fn(() => ({})),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
}));

// Components translate their own labels, so the instance exists before any test renders.
require('@/i18n');

beforeEach(() => {
  // A return value set by one test would otherwise stay for the rest of the file:
  // clearMocks clears calls, not implementations.
  jest.mocked(require('expo-router').useLocalSearchParams).mockReturnValue({});
  jest.mocked(require('@/lib/secure-store').getAuthToken).mockReturnValue(null);
  mockMemory.clear();
  globalThis.fetch = jest.fn(() => Promise.reject(new Error('Tests must not hit the network')));
});

// Animations have no UI thread under Jest. jest.config.js resolves Reanimated and Worklets
// to their web builds; this starts the library's test mode on top of that.
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
require('react-native-reanimated').setUpTests();

// Screens read the safe-area insets; there is no native provider under Jest.
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: require('react-native').View,
}));
