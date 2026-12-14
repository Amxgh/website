#!/usr/bin/env node
/**
 * Adds photographs to the site without leaking what is embedded in them.
 *
 *   1. Put originals (JPEG, PNG, TIFF, WebP, AVIF) in photos-inbox/   (git-ignored)
 *   2. npm run photos
 *   3. Write `alt` text for each new entry in src/content/photos/photos.yaml and remove
 *      `draft: true` when it is ready to publish.
 *
 * For each original this script:
 *   - applies its EXIF orientation, converts it to sRGB and limits the long edge to 3000px;
 *   - writes a copy with ALL embedded metadata removed (EXIF, GPS, XMP, IPTC, maker notes),
 *     then reads the copy back and refuses to continue if any metadata survived;
 *   - records only camera, lens, focal length, aperture, shutter speed, ISO and date,
 *     never location. Add a place name by hand if you want one shown;
 *   - appends an entry (as a draft, with a TODO alt) to the manifest, keeping its comments.
 *
 * Usage: node scripts/ingest-photos.mjs [--inbox <dir>] [--dry-run]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';
import exifr from 'exifr';
import { parseDocument } from 'yaml';

const args = process.argv.slice(2);
const INBOX = args.includes('--inbox') ? args[args.indexOf('--inbox') + 1] : 'photos-inbox';
const DRY = args.includes('--dry-run');
// --out and --manifest exist for testing the pipeline against scratch copies.
const OUT_DIR = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'src/content/photos/images';
const MANIFEST = args.includes('--manifest') ? args[args.indexOf('--manifest') + 1] : 'src/content/photos/photos.yaml';
const LONG_EDGE = 3000;
const ACCEPTED = new Set(['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp', '.avif']);

const slugify = (name) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'photo';

const hex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

function describeExposure(exif) {
  const out = {};
  if (!exif) return out;
  const make = (exif.Make ?? '').trim();
  const model = (exif.Model ?? '').trim();
  if (model) out.camera = model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]) || !make ? model : `${make} ${model}`;
  if (exif.LensModel) out.lens = String(exif.LensModel).trim();
  if (exif.FocalLength) out.focalLength = `${Math.round(exif.FocalLength)} mm`;
  if (exif.FNumber) out.aperture = `ƒ/${Number(exif.FNumber.toFixed(1))}`;
  if (exif.ExposureTime) {
    const t = exif.ExposureTime;
    out.shutter = t >= 1 ? `${Number(t.toFixed(1))} s` : `1/${Math.round(1 / t)} s`;
  }
  if (exif.ISO) out.iso = Number(exif.ISO);
  const taken = exif.DateTimeOriginal ?? exif.CreateDate;
  // EXIF times carry no time zone; exifr reads them as local wall-clock time, so format the
  // local date rather than converting through UTC (which could shift it by a day).
  if (taken instanceof Date && !Number.isNaN(taken.getTime())) {
    out.date = [taken.getFullYear(), taken.getMonth() + 1, taken.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
  }
  return out;
}

if (!existsSync(INBOX)) {
  mkdirSync(INBOX, { recursive: true });
  console.log(`Created ${INBOX}/. Put original photographs there and run this again.`);
  process.exit(0);
}

const files = readdirSync(INBOX).filter((f) => ACCEPTED.has(extname(f).toLowerCase()));
if (files.length === 0) {
  console.log(`No photographs found in ${INBOX}/ (accepted: ${[...ACCEPTED].join(', ')}).`);
  process.exit(0);
}

const doc = parseDocument(readFileSync(MANIFEST, 'utf8'));
if (!doc.contents || !('items' in doc.contents)) throw new Error(`${MANIFEST} must contain a YAML list`);
// An empty manifest is written as a flow sequence: []. Switch it to a block list.
doc.contents.flow = false;
const existing = new Set(doc.contents.items.map((item) => item.get?.('id')));
mkdirSync(OUT_DIR, { recursive: true });

let added = 0;
for (const file of files) {
  const source = join(INBOX, file);
  let id = slugify(basename(file, extname(file)));
  if (existing.has(id)) {
    console.log(`skip  ${file}: "${id}" is already in the manifest`);
    continue;
  }
  const exif = await exifr.parse(source, { tiff: true, exif: true, gps: false, xmp: false, iptc: false }).catch(() => null);
  const exposure = describeExposure(exif);

  const pipeline = sharp(source, { failOn: 'error' })
    .rotate() // apply EXIF orientation before the tag is discarded
    .resize({ width: LONG_EDGE, height: LONG_EDGE, fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .withIccProfile('srgb'); // a tiny standard profile: colour stays correct, nothing personal is kept
  const output = await pipeline.jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer({ resolveWithObject: true });

  // Prove the copy carries no metadata beyond the colour profile.
  const meta = await sharp(output.data).metadata();
  const leaked = ['exif', 'xmp', 'iptc'].filter((k) => meta[k]);
  const gps = await exifr.gps(output.data).catch(() => null);
  if (leaked.length || gps) throw new Error(`${file}: metadata survived sanitising (${[...leaked, gps && 'gps'].filter(Boolean).join(', ')})`);

  const { dominant } = await sharp(output.data).stats();
  const target = join(OUT_DIR, `${id}.jpg`);
  const entry = {
    id,
    image: `./images/${id}.jpg`,
    alt: 'TODO: describe what is in this photograph',
    ...exposure,
    color: hex(dominant),
    draft: true,
  };
  console.log(`${DRY ? 'would add' : 'add '}  ${file} → ${target} (${output.info.width}×${output.info.height}, ${(output.data.length / 1024).toFixed(0)} KB)`);
  if (!DRY) {
    writeFileSync(target, output.data);
    doc.contents.items.push(doc.createNode(entry));
    existing.add(id);
  }
  added++;
}

if (!DRY && added > 0) {
  writeFileSync(MANIFEST, doc.toString({ lineWidth: 0 }));
  console.log(`\n${added} photograph(s) added as drafts. Next: write alt text in ${MANIFEST}, then remove "draft: true".`);
  console.log(`The originals in ${INBOX}/ are untouched and git-ignored; delete them when you no longer need them.`);
}
