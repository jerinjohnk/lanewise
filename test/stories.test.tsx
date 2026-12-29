// Renders every story in the app. A component that throws in any documented state fails
// here, so each story is also a render test and a new story needs no test of its own.
import { readdirSync } from 'node:fs';
import path from 'node:path';

import { composeStories } from '@storybook/react';
import { render } from '@testing-library/react-native';
import type { ComponentType } from 'react';

const SRC = path.resolve(__dirname, '..', 'src');

const findStoryFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return findStoryFiles(file);
    }
    return /\.stories\.tsx?$/.test(entry.name) ? [file] : [];
  });

const cases = findStoryFiles(SRC).flatMap((file) => {
  const stories = composeStories(require(file)) as Record<string, ComponentType>;
  return Object.entries(stories).map(
    ([name, Story]) => [`${path.relative(SRC, file)} › ${name}`, Story] as const,
  );
});

describe('stories', () => {
  it.each(cases)('%s renders', async (_name, Story) => {
    const view = await render(<Story />);
    expect(view.toJSON()).not.toBeNull();
  });
});
