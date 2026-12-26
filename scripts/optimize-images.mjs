#!/usr/bin/env node
/**
 * Converts project screenshots and institution logos to WebP.
 *
 *   node scripts/optimize-images.mjs [--keep-originals]
 *
 * - public/proyectos/**: longest side capped at 1600px (never upscaled),
 *   plus a `<name>-640w.webp` thumbnail used by `srcSet` on cards/banners.
 * - public/images/institutions/*: fitted inside 400x168 (2x the largest
 *   rendered plate) — logos never render wider than ~200px.
 *
 * PNG/JPG sources are deleted after conversion unless --keep-originals.
 * Existing .webp sources are only re-encoded when they exceed the size cap.
 * Idempotent: `-640w.webp` variants are never treated as sources.
 */
import { readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEEP_ORIGINALS = process.argv.includes('--keep-originals');
const QUALITY = 78;
const RASTER = /\.(png|jpe?g|webp)$/i;
const THUMB_SUFFIX = '-640w.webp';

const TARGETS = [
  { dir: 'public/proyectos', maxWidth: 1600, maxHeight: 1600, thumbWidth: 640 },
  { dir: 'public/images/institutions', maxWidth: 400, maxHeight: 168 },
];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (RASTER.test(entry.name) && !entry.name.endsWith(THUMB_SUFFIX)) yield full;
  }
}

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

async function processFile(file, { maxWidth, maxHeight, thumbWidth }) {
  const isWebp = /\.webp$/i.test(file);
  const out = file.replace(RASTER, '.webp');
  const before = (await stat(file)).size;
  const { width = 0, height = 0 } = await sharp(file).metadata();
  const oversized = width > maxWidth || height > maxHeight;

  if (!isWebp || oversized) {
    // Read fully into memory first so a .webp source can be overwritten in place.
    const input = await sharp(file).toBuffer();
    await sharp(input)
      .rotate()
      .resize({ width: maxWidth, height: maxHeight, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY, alphaQuality: 90, effort: 6 })
      .toFile(out);
  }

  if (thumbWidth) {
    await sharp(out)
      .resize({ width: thumbWidth, withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 6 })
      .toFile(out.replace(/\.webp$/i, THUMB_SUFFIX));
  }

  if (!isWebp && !KEEP_ORIGINALS) await rm(file);
  const after = (await stat(out)).size;
  console.log(`${path.relative(ROOT, file)}: ${kb(before)} -> ${kb(after)}`);
}

for (const target of TARGETS) {
  for await (const file of walk(path.join(ROOT, target.dir))) {
    await processFile(file, target);
  }
}
