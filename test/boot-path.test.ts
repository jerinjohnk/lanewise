// Startup guard. The files listed in ENTRY are evaluated before the first frame, so
// nothing they import (directly or through other files) may come from HEAVY. Fails with
// the import chain. Add a module to HEAVY when it is large and not needed for first paint.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
// The root layout, the tab layout and the first tab: all run before the first frame.
const ENTRY = ['src/app/_layout.tsx', 'src/app/(tabs)/_layout.tsx', 'src/app/(tabs)/index.tsx'];
// Package names. A sub-path import (`victory-native/x`) counts as the package.
const HEAVY = [
  '@shopify/react-native-skia',
  'react-native-skia',
  'lottie-react-native',
  'victory-native',
  'react-native-webview',
  '@sentry/react-native',
];

const isHeavy = (spec: string) =>
  HEAVY.some((name) => spec === name || spec.startsWith(`${name}/`));

const IMPORT =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)/g;
const SOURCE = /\.(tsx?|jsx?|json)$/;
const SUFFIXES = ['', '.ios', '.android', '.native'].flatMap((platform) =>
  ['.ts', '.tsx', '.js', '.jsx'].map((ext) => platform + ext),
);
const EXTENSIONS = [...SUFFIXES, ...SUFFIXES.map((suffix) => `/index${suffix}`), '.json'];

const resolveLocal = (from: string, spec: string) => {
  let base: string | undefined;
  if (spec.startsWith('@/')) {
    base = path.join(root, 'src', spec.slice(2));
  } else if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(from), spec);
  }
  if (!base) {
    return undefined;
  }
  return [base, ...EXTENSIONS.map((ext) => base + ext)].find(
    (file) => existsSync(file) && SOURCE.test(file),
  );
};

const findHeavy = (file: string, chain: string[], seen: Set<string>): string[] | undefined => {
  if (seen.has(file) || file.endsWith('.json')) {
    return undefined;
  }
  seen.add(file);
  const here = [...chain, path.relative(root, file)];
  // A dynamic import() is how heavy code is deferred on purpose, so it does not count.
  // A require() counts wherever it is written: this check cannot tell a deferred one
  // from one at the top of a file.
  const source = readFileSync(file, 'utf8').replace(/import\(\s*['"][^'"]+['"]\s*\)/g, '');
  for (const match of source.matchAll(IMPORT)) {
    const spec = match[1] ?? match[2] ?? match[3] ?? '';
    if (isHeavy(spec)) {
      return [...here, spec];
    }
    const local = resolveLocal(file, spec);
    const found = local ? findHeavy(local, here, seen) : undefined;
    if (found) {
      return found;
    }
  }
  return undefined;
};

describe('boot path', () => {
  it.each(ENTRY)('%s reaches no heavy module before first paint', (entry) => {
    const chain = findHeavy(path.join(root, entry), [], new Set());
    expect(chain?.join(' -> ')).toBeUndefined();
  });
});
