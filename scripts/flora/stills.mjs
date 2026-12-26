// Convert flower stills into web images. The site uses toon renders captured from the
// look lab (scripts/flora/lab.html?shot&transparent&look=toon&bud=1&scale=1.9) into
// brand/flora/toon/<species>.png, so the images match the live model (orchid needs
// scale=1.45 in a 1600px window, or its long leaf is cut); --src brand/flora
// uses the Cycles renders instead.
//   public/flora/<species>.webp       (900px, for the service page)
//   public/flora/<species>-640w.webp  (small screens)
//   public/flora/<species>-160w.webp  (landing cards, shown at 76px)
// Usage: node scripts/flora/stills.mjs [--src dir] [species ...]   (default: every PNG without a -bud suffix)
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT = 'public/flora';

const args = process.argv.slice(2);
const srcFlag = args.indexOf('--src');
const SRC = srcFlag >= 0 ? args.splice(srcFlag, 2)[1] : 'brand/flora/toon';
const species = args.length
  ? args
  : (await readdir(SRC)).filter((f) => f.endsWith('.png') && !f.includes('-bud')).map((f) => f.slice(0, -4));

await mkdir(OUT, { recursive: true });
for (const name of species) {
  const src = path.join(SRC, `${name}.png`);
  // Trim the transparent margin so every flower fills its box the same way.
  const trimmed = await sharp(src).trim({ threshold: 1 }).toBuffer();
  for (const [suffix, size] of [['', 900], ['-640w', 640], ['-160w', 160]]) {
    const out = path.join(OUT, `${name}${suffix}.webp`);
    const info = await sharp(trimmed)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(out);
    console.log(`${out} ${(info.size / 1024).toFixed(1)} KB`);
  }
}
