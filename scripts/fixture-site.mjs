#!/usr/bin/env node
/**
 * Builds and serves the site *with* development fixtures, for automated tests.
 * Output goes to .fixture-dist/ (never dist/), every page carries noindex, and robots.txt
 * disallows everything, so a fixture build can never be mistaken for the real site.
 *
 * Usage: node scripts/fixture-site.mjs [build|serve|both] [--port 4323]
 */
import { spawnSync } from 'node:child_process';

process.env.SITE_FIXTURES = '1';
const [command = 'both'] = process.argv.slice(2);
const port = Number(process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : 4323);

const { build, preview } = await import('astro');

if (command === 'build' || command === 'both') {
  const made = spawnSync(process.execPath, ['scripts/make-fixtures.mjs'], { stdio: 'inherit' });
  if (made.status !== 0) process.exit(made.status ?? 1);
  await build({ logLevel: 'warn' });
}

if (command === 'serve' || command === 'both') {
  const server = await preview({ server: { port, host: '127.0.0.1' }, logLevel: 'warn' });
  console.log(`[fixture-site] serving .fixture-dist on http://127.0.0.1:${port}`);
  const stop = async () => {
    await server.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
