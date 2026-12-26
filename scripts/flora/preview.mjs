// Composite a transparent flower still over the site's dark and light backgrounds for review.
// Usage: node scripts/flora/preview.mjs brand/flora/lotus.png out-dir
import sharp from 'sharp';
import path from 'node:path';
const [src, outDir] = process.argv.slice(2);
const name = path.basename(src, '.png');
for (const [tag, bg] of [['dark', '#0a0d14'], ['light', '#f6f7fb']]) {
  await sharp(src).flatten({ background: bg }).resize(700).jpeg({ quality: 85 }).toFile(path.join(outDir, `${name}-${tag}.jpg`));
}
