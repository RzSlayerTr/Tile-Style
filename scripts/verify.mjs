import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const checks = {
  types: ['node_modules/typescript/bin/tsc', '--noEmit'],
  lint: ['node_modules/eslint/bin/eslint.js', '--no-config-lookup', '--config', 'eslint.config.js', 'src', 'vite.config.ts', 'eslint.config.js'],
  tests: ['--import', 'tsx', '--test', '--test-concurrency=4', ...readdirSync(new URL('../src/game/', import.meta.url))
    .filter((name) => name.endsWith('.test.ts')).sort().map((name) => `src/game/${name}`)],
  build: ['node_modules/vite/bin/vite.js', 'build'],
};

const requested = process.argv[2];
const selected = requested ? [requested] : Object.keys(checks);
for (const name of selected) {
  if (!Object.hasOwn(checks, name)) throw new Error(`Unknown check: ${name}`);
  process.stdout.write(`\nRunning ${name}\n`);
  const result = spawnSync(process.execPath, checks[name], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
