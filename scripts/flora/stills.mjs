// Turns the flower photographs into the two images each flower ships with:
//   public/flora/<species>.webp        (1024px)
//   public/flora/<species>-640w.webp
//
// Usage: node scripts/flora/stills.mjs            (needs Python with numpy and opencv-python)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

/** The poppy's golden stamens look like its orange backdrop, so its inside is kept whole. */
const SPECIES = { lily: [], orchid: [], sunflower: [], rose: [], sakura: [], poppy: ['--solid'] };
const work = mkdtempSync(join(tmpdir(), 'flora-'));

for (const [name, flags] of Object.entries(SPECIES)) {
  const cut = join(work, `${name}.png`);
  execFileSync('python', ['scripts/flora/cutout.py', `brand/flora/photo/${name}.jpg`, cut, ...flags]);
  for (const [suffix, size] of [['', 1024], ['-640w', 640]]) {
    const { size: bytes } = await sharp(cut)
      .resize(size, size, { kernel: 'lanczos3' })
      .webp({ quality: 82, alphaQuality: 90, effort: 6, smartSubsample: true })
      .toFile(`public/flora/${name}${suffix}.webp`);
    console.log(`${name}${suffix}.webp ${Math.round(bytes / 1024)} KB`);
  }
}

rmSync(work, { recursive: true });
