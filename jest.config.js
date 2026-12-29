const preset = require('jest-expo/jest-preset');

// Packages that ship untranspiled code, on top of what jest-expo already lets through
// (react-native*, expo*, @expo, @react-navigation and pnpm's layout). Add a name when a
// test fails with "Unexpected token" or "Must use import" inside node_modules.
const ALSO_TRANSFORMED = ['@shopify', '@storybook', 'storybook'];

const [first, ...rest] = preset.transformIgnorePatterns;

module.exports = {
  preset: 'jest-expo',
  // Reanimated and Worklets have no native side under Jest: use their web builds.
  resolver: 'react-native-reanimated/jest/resolver',
  setupFiles: ['<rootDir>/test/env.ts'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  // Call counts and spies never carry from one test to the next.
  clearMocks: true,
  restoreMocks: true,
  // server/ has its own tests on Node's runner: pnpm server:test.
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/', '/dist/', '/server/'],
  // Extends the preset's pattern instead of replacing it, so an SDK upgrade keeps working.
  transformIgnorePatterns: [first.replace('(?!(', `(?!(${ALSO_TRANSFORMED.join('|')}|`), ...rest],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/app/**', '!src/**/*.d.ts'],
  // A floor, raised as the app grows; never lowered to make a PR pass.
  coverageThreshold: { global: { lines: 60, branches: 55 } },
};
