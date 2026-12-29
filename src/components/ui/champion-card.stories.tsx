import type { Meta, StoryObj } from '@storybook/react-native';

import { ChampionCard } from './champion-card';

const meta = {
  title: 'UI/ChampionCard',
  component: ChampionCard,
  args: { id: '22', image: 'Ashe', name: 'Ashe', width: 120, onPress: () => {} },
} satisfies Meta<typeof ChampionCard>;

type Story = StoryObj<typeof meta>;

const Small: Story = {};

const Wide: Story = { args: { width: 180, name: 'Aurelion Sol', image: 'AurelionSol', id: '136' } };

export default meta;
export { Small, Wide };
