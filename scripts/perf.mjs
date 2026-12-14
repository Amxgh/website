#!/usr/bin/env node
/**
 * Lab performance check with Lighthouse, against a production build served locally.
 *
 *   npm run build && npm run perf              # the deployable site (dist/)
 *   npm run perf -- --fixtures                 # the fixture build (fixtures appear only without real photographs)
 *   npm run perf -- --fixtures --no-build --only /photos/ --desktop --runs 3
 *
 * Prints LCP, CLS, TBT (the lab proxy for responsiveness; real INP needs field data),
 * transfer size and the performance score, for mobile and desktop presets.
 * Full reports are written to .lighthouse/ (git-ignored).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const argv = process.argv.slice(2);
const flag = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const fixtures = argv.includes('--fixtures');
const only = flag('--only'); // e.g. --only /photos/
const runs = Number(flag('--runs') ?? 1);
const forms = argv.includes('--desktop') ? ['desktop'] : argv.includes('--mobile') ? ['mobile'] : ['mobile', 'desktop'];
process.env.SITE_FIXTURES = fixtures ? '1' : '0';
const PORT = 4330;
// The five rooms. Photos shows whatever photographs are published (fixtures only if there are none).
const pages = only ? [only] : ['/', '/projects/', '/research/', '/photos/', '/about/'];

if (fixtures && !argv.includes('--no-build')) {
  const built = spawnSync(process.execPath, ['scripts/fixture-site.mjs', 'build'], { stdio: 'inherit' });
  if (built.status !== 0) process.exit(built.status ?? 1);
}

const { preview } = await import('astro');
const server = await preview({ server: { port: PORT, host: '127.0.0.1' }, logLevel: 'warn' });
const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-first-run'] });
mkdirSync('.lighthouse', { recursive: true });

const rows = [];
try {
  for (const formFactor of forms) {
    for (const path of pages.flatMap((p) => Array(runs).fill(p))) {
      const config =
        formFactor === 'desktop'
          ? (await import('lighthouse/core/config/desktop-config.js')).default
          : undefined; // default: mobile, simulated slow 4G and 4× CPU slowdown
      const result = await lighthouse(`http://127.0.0.1:${PORT}${path}`, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, config);
      const lhr = result.lhr;
      const a = lhr.audits;
      rows.push({
        form: formFactor,
        page: path,
        perf: Math.round(lhr.categories.performance.score * 100),
        a11y: Math.round(lhr.categories.accessibility.score * 100),
        bp: Math.round(lhr.categories['best-practices'].score * 100),
        seo: Math.round(lhr.categories.seo.score * 100),
        FCP: a['first-contentful-paint'].displayValue,
        LCP: a['largest-contentful-paint'].displayValue,
        CLS: a['cumulative-layout-shift'].displayValue,
        TBT: a['total-blocking-time'].displayValue,
        KB: Math.round(a['total-byte-weight'].numericValue / 1024),
      });
      writeFileSync(`.lighthouse/${formFactor}${path.replace(/\//g, '_') || '_'}.json`, result.report);
    }
  }
} finally {
  await chrome.kill();
  await server.stop();
}
console.table(rows);
