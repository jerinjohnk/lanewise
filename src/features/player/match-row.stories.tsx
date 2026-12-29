import type { Meta, StoryObj } from '@storybook/react-native';

import { MatchRow } from './match-row';
import { match, staticData } from '../../../test/fixtures';

const meta = {
  title: 'Player/MatchRow',
  component: MatchRow,
  args: { assets: staticData, testID: 'story.match', onPress: () => {}, onPressIn: () => {} },
} satisfies Meta<typeof MatchRow>;

type Story = StoryObj<typeof meta>;

const Victory: Story = { args: { match: match(2) } };

const Defeat: Story = { args: { match: match(1) } };

const Remake: Story = {
  args: { match: match(3, { remake: true, kills: 0, deaths: 0, assists: 0 }) },
};

// Before champion data has loaded: placeholders, no names.
const WithoutAssets: Story = { args: { match: match(2), assets: undefined } };

export default meta;
export { Defeat, Remake, Victory, WithoutAssets };
