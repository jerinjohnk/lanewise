import type { Meta, StoryObj } from '@storybook/react-native';

import { RankCard } from './rank-card';

const meta = {
  title: 'Player/RankCard',
  component: RankCard,
  args: { queue: 'solo' },
} satisfies Meta<typeof RankCard>;

type Story = StoryObj<typeof meta>;

const rank = {
  queue: 'solo',
  tier: 'EMERALD',
  division: 'II',
  lp: 64,
  wins: 120,
  losses: 96,
  hotStreak: false,
} as const;

const Ranked: Story = { args: { rank } };

const OnAStreak: Story = { args: { rank: { ...rank, tier: 'CHALLENGER', hotStreak: true } } };

const Unranked: Story = { args: { rank: undefined } };

export default meta;
export { OnAStreak, Ranked, Unranked };
