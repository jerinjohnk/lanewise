const pluginQuery = require('@tanstack/eslint-plugin-query');
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = defineConfig([
  // Includes the React Compiler rules (react-hooks): a violation means the compiler
  // silently skips that component, so these stay errors and are never disabled inline.
  expoConfig,
  ...pluginQuery.configs['flat/recommended'],
  prettier,
  {
    rules: {
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
          pathGroups: [{ pattern: '@/**', group: 'internal' }],
          pathGroupsExcludedImportTypes: ['builtin'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-cycle': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-nested-ternary': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['SafeAreaView'],
              message: 'Use react-native-safe-area-context.',
            },
            {
              name: 'react-native',
              importNames: ['Image', 'ImageBackground'],
              message: 'Use expo-image.',
            },
            {
              name: 'react-native',
              importNames: ['FlatList', 'SectionList'],
              message: 'Use FlashList for lists of data.',
            },
            {
              name: 'react-native',
              importNames: ['StyleSheet'],
              message: 'Import StyleSheet from react-native-unistyles.',
            },
            {
              name: 'react-native',
              importNames: ['InteractionManager'],
              message: 'Removed in React Native 0.87. Use requestIdleCallback.',
            },
            {
              name: '@react-native-async-storage/async-storage',
              message: 'Use @/lib/storage (MMKV).',
            },
            {
              name: 'react',
              importNames: ['forwardRef'],
              message: 'React 19 passes ref as a prop.',
            },
          ],
          patterns: [
            { group: ['../../*'], message: 'Import through the @/ alias.' },
            {
              group: ['react-native/Libraries/*'],
              message: 'Deep imports are not part of the public API.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        // Any string or template literal anywhere inside a testID (or a prop that carries
        // one, such as rowTestID): plain, in braces, concatenated, in a ternary or after ||.
        {
          selector:
            'JSXAttribute[name.name=/testID$/i] Literal[value=/^/], JSXAttribute[name.name=/testID$/i] TemplateLiteral',
          message:
            'Take test IDs from TEST_IDS in @/lib/test-ids; build them with testIdFor or childTestId.',
        },
        {
          selector: 'ExportAllDeclaration',
          message: 'No barrel files: they pull whole folders into the bundle and the boot path.',
        },
      ],
    },
  },
  {
    // The one file allowed to reach outside src: it mounts the Storybook root.
    files: ['src/app/storybook.tsx'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/*.stories.tsx', 'test/**', '.rnstorybook/**'],
    rules: {
      'no-restricted-imports': 'off',
      'no-restricted-syntax': 'off',
      // jest.mock factories and the setup file load modules in a fixed order.
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    // Command-line scripts report through the console.
    files: ['scripts/**', 'server/**'],
    rules: { 'no-console': 'off' },
  },
  {
    ignores: [
      'dist/*',
      'ios/*',
      'android/*',
      '.expo/*',
      'coverage/*',
      '.rnstorybook/storybook.requires.ts',
      '.claude/*',
      '.agents/*',
      '.argent/*',
    ],
  },
]);
