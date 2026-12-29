import type { Preview } from '@storybook/react-native';

import '@/theme/unistyles';
import '@/i18n';

const preview: Preview = {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i } },
  },
};

export default preview;
