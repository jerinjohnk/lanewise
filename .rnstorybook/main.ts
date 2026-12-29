import type { StorybookConfig } from '@storybook/react-native';

// Stories sit next to their component. Actions, backgrounds and controls are built in.
const main: StorybookConfig = {
  stories: ['../src/**/*.stories.?(ts|tsx)'],
};

export default main;
