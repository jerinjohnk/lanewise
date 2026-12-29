import type { Meta, StoryObj } from '@storybook/react-native';

import { SkeletonList } from './skeleton-list';

const meta = {
  title: 'Feedback/SkeletonList',
  component: SkeletonList,
} satisfies Meta<typeof SkeletonList>;

type Story = StoryObj<typeof meta>;

const Default: Story = {};

export default meta;
export { Default };
