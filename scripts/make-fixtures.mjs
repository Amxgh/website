#!/usr/bin/env node
/**
 * Generates placeholder "photographs" for developing and testing the gallery before real
 * photographs exist. They are labelled gradients (not photographs) written to fixtures/
 * (git-ignored) and loaded only when SITE_FIXTURES=1 (the default for `npm run dev`).
 *
 * Usage: node scripts/make-fixtures.mjs [--force]
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const OUT = 'fixtures/photos';
const IMAGES = join(OUT, 'images');
const MANIFEST = join(OUT, 'photos.yaml');
const LONG_EDGE = 3000;

// name, aspect ratio, top colour, bottom colour
const SPECS = [
  ['Dusk', [3, 2], '#1d2b44', '#c98b5f'],
  ['Fog', [2, 3], '#8e989e', '#e3e1db'],
  ['Sea', [3, 2], '#0f3b4f', '#7fb2c4'],
  ['Forest', [4, 5], '#1f2b1d', '#6f8a5a'],
  ['Snow', [16, 9], '#cfd8df', '#fbfcfd'],
  ['Night', [1, 1], '#05070d', '#1b2140'],
  ['Brick', [3, 2], '#5a2a1f', '#c2714f'],
  ['Sky', [2, 3], '#3d6fa8', '#b9d4ec'],
  ['Ridge', [21, 9], '#2b2f3a', '#8a7f72'],
  ['Neon', [3, 2], '#140a1f', '#7b3d8f'],
  ['Sand', [4, 5], '#a88b62', '#e9d8b4'],
  ['Concrete', [2, 3], '#4a4a4a', '#a9a9a9'],
  ['River', [3, 2], '#1a2a2f', '#5d7f86'],
  ['Field', [16, 9], '#3e4a1e', '#c9c27a'],
  ['Steel', [1, 1], '#2d3440', '#91a4c2'],
  ['Dawn', [2, 3], '#2a1c2c', '#e7a98a'],
  ['Ice', [3, 2], '#a7c3d1', '#eef5f8'],
  ['Ember', [4, 5], '#1a0d08', '#d0612f'],
];

const force = process.argv.includes('--force');
const pad = (n) => String(n).padStart(2, '0');

if (!force && existsSync(MANIFEST) && SPECS.every((_, i) => existsSync(join(IMAGES, `fixture-${pad(i + 1)}.jpg`)))) {
  console.log('[fixtures] up to date; pass --force to regenerate.');
  process.exit(0);
}

mkdirSync(IMAGES, { recursive: true });

function svg(name, n, [rw, rh], top, bottom) {
  const landscape = rw >= rh;
  const w = landscape ? LONG_EDGE : Math.round((LONG_EDGE * rw) / rh);
  const h = landscape ? Math.round((LONG_EDGE * rh) / rw) : LONG_EDGE;
  const label = Math.round(Math.min(w, h) * 0.075);
  return {
    w,
    h,
    markup: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
    <radialGradient id="l" cx="0.68" cy="0.38" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <rect width="100%" height="100%" fill="url(#l)"/>
  <path d="M0 ${h * 0.72} C ${w * 0.25} ${h * 0.66}, ${w * 0.55} ${h * 0.78}, ${w} ${h * 0.7} L ${w} ${h} L 0 ${h} Z" fill="url(#ground)"/>
  <g font-family="Consolas, 'DejaVu Sans Mono', monospace" fill="#fff">
    <text x="${w * 0.06}" y="${h * 0.12 + label}" font-size="${label}" fill-opacity="0.55">FIXTURE ${pad(n)}</text>
    <text x="${w * 0.06}" y="${h * 0.12 + label * 1.9}" font-size="${label * 0.42}" fill-opacity="0.45">${name.toUpperCase()} · ${rw}:${rh} · NOT A PHOTOGRAPH</text>
  </g>
</svg>`,
  };
}

const entries = [];
for (const [i, [name, ratio, top, bottom]] of SPECS.entries()) {
  const n = i + 1;
  const file = `fixture-${pad(n)}.jpg`;
  const { markup, w, h } = svg(name, n, ratio, top, bottom);
  // Grain from libvips' native noise generator: much faster than an SVG turbulence filter,
  // and it gives the JPEG encoder realistic detail to work with.
  const grain = await sharp({ create: { width: w, height: h, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 18 } } })
    .greyscale()
    .png()
    .toBuffer();
  const buffer = await sharp(Buffer.from(markup))
    .composite([{ input: grain, blend: 'soft-light' }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
  writeFileSync(join(IMAGES, file), buffer);
  const { dominant } = await sharp(buffer).stats();
  const color = '#' + [dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, '0')).join('');
  const lines = [
    `- id: fixture-${pad(n)}`,
    `  image: ./images/${file}`,
    `  alt: Development fixture ${pad(n)}, a generated ${name.toLowerCase()}-coloured gradient, not a photograph.`,
    `  title: Fixture ${pad(n)}: ${name}`,
    `  color: '${color}'`,
    `  fixture: true`,
  ];
  // Vary which optional fields are present so every layout path gets exercised.
  if (n % 2 === 1) lines.push(`  date: 2026-${pad(((n - 1) % 12) + 1)}-${pad(((n * 3) % 27) + 1)}`, `  location: Generated, not a real place`);
  if (n % 3 === 0) lines.push(`  caption: A long caption used to check how text wraps under a photograph in the viewer and on the permalink page.`);
  if (n % 4 !== 2) lines.push(`  camera: Fixture generator`, `  focalLength: ${[23, 35, 50, 85][n % 4]} mm`, `  aperture: ƒ/${[1.4, 2, 2.8, 5.6][n % 4]}`, `  shutter: 1/${[60, 125, 250, 1000][n % 4]} s`, `  iso: ${[100, 200, 400, 1600][n % 4]}`);
  entries.push(lines.join('\n'));
  process.stdout.write(`[fixtures] ${file} ${ratio.join(':')} ${(buffer.length / 1024).toFixed(0)} KB\n`);
}

writeFileSync(
  MANIFEST,
  `# GENERATED by scripts/make-fixtures.mjs: development fixtures, not photographs. Never deployed.\n${entries.join('\n')}\n`,
);
console.log(`[fixtures] wrote ${SPECS.length} fixtures to ${OUT}/`);
