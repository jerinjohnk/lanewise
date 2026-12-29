#!/usr/bin/env node
// Exports the production bundle for one platform and fails when its Hermes bytecode is
// over budget or has grown more than the allowed step since the recorded baseline.
//   node scripts/bundle-budget.mjs            check
//   node scripts/bundle-budget.mjs --update   record the current size as the baseline
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const PLATFORM = 'android';
const BUDGET_FILE = 'bundle-budget.json';
const OUT = path.join('dist', 'bundle-budget');

const budget = existsSync(BUDGET_FILE)
  ? JSON.parse(readFileSync(BUDGET_FILE, 'utf8'))
  : { maxKb: 6144, maxGrowthPercent: 5, baselineKb: null };

rmSync(OUT, { recursive: true, force: true });
execFileSync('npx', ['expo', 'export', '--platform', PLATFORM, '--output-dir', OUT], {
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, NODE_ENV: 'production' },
});

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });

const bundles = walk(OUT).filter((file) => /\.(hbc|js)$/.test(file));
const kb = Math.round(bundles.reduce((sum, file) => sum + statSync(file).size, 0) / 1024);
rmSync(OUT, { recursive: true, force: true });

if (process.argv.includes('--update')) {
  writeFileSync(BUDGET_FILE, `${JSON.stringify({ ...budget, baselineKb: kb }, null, 2)}\n`);
  console.log(`Baseline recorded: ${kb} KB`);
  process.exit(0);
}

const growth = budget.baselineKb ? ((kb - budget.baselineKb) / budget.baselineKb) * 100 : 0;
console.log(
  `${PLATFORM} bundle: ${kb} KB (budget ${budget.maxKb} KB, baseline ${budget.baselineKb ?? 'none'} KB, ${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%)`,
);
if (kb > budget.maxKb) {
  console.error('Over budget. Find what grew with: pnpm bundle:analyze');
  process.exit(1);
}
if (growth > budget.maxGrowthPercent) {
  console.error(
    `Grew more than ${budget.maxGrowthPercent}% since the baseline. If intended, run with --update.`,
  );
  process.exit(1);
}
