import type { Meta, StoryObj } from '@storybook/react-native';

import { Segmented } from './segmented';

const options = [
  { key: 'matches', label: 'Matches' },
  { key: 'insights', label: 'Trends' },
  { key: 'champions', label: 'Champions' },
] as const;

const meta = {
  title: 'UI/Segmented',
  component: Segmented,
  args: { options, value: 'matches', onChange: () => {}, testID: 'story.segment' },
} satisfies Meta<typeof Segmented>;

type Story = StoryObj<typeof meta>;

const First: Story = {};

const Last: Story = { args: { value: 'champions' } };

export default meta;
export { First, Last };
