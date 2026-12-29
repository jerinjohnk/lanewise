// Every shared component ships with a story per state. The story file is the component's
// documentation, its visual test bed, and (through test/stories.test.tsx) a render test.
import type { Meta, StoryObj } from '@storybook/react-native';

import { ErrorView } from './error-view';

const meta = {
  title: 'Feedback/ErrorView',
  component: ErrorView,
  args: { onRetry: () => {} },
} satisfies Meta<typeof ErrorView>;

type Story = StoryObj<typeof meta>;

const ServerError: Story = { args: { problem: { kind: 'server', canRetry: true } } };

const Offline: Story = { args: { problem: { kind: 'offline', canRetry: false } } };

export default meta;
export { Offline, ServerError };
