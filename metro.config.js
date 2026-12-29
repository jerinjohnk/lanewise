const { withRozenite } = require('@rozenite/metro');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');
const { getDefaultConfig } = require('expo/metro-config');
const { withUnistylesConfig } = require('react-native-unistyles/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Evaluate a module the first time it is used, not when the bundle loads. Off by
// default in Expo; the biggest single lever on time to first frame. A module that must
// run at startup for its side effect is imported from the entry file, where it still does.
config.transformer.getTransformOptions = async () => ({
  transform: { experimentalImportSupport: true, inlineRequires: true },
});

// Metro loads this file for one-shot bundling too (`expo export`, the bundle step of a
// native release build), where NODE_ENV is not always set. Dev tools are for the dev
// server only, so gate on the command as well.
const isBundling = ['export', 'export:embed', 'bundle'].some((command) =>
  process.argv.includes(command),
);
const isDevServer = process.env.NODE_ENV !== 'production' && !isBundling;

module.exports = withRozenite(
  withStorybook(withUnistylesConfig(config), {
    // false replaces every Storybook import with an empty module.
    enabled: isDevServer && process.env.STORYBOOK !== '0',
    // The lite UI needs no bottom-sheet or reanimated UI dependencies.
    liteMode: true,
  }),
  { enabled: isDevServer && process.env.ROZENITE !== '0' },
);
