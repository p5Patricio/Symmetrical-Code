/**
 * Renders the 3D logo (src/lib/logo3d/scene.ts) to the favicon set, the site mark
 * and a binary glTF model. Run it after changing brand/logo-mark.svg:
 *
 *   node scripts/render-logo.mjs
 *
 * Uses Vite to serve scripts/logo-render/ and headless Chrome (puppeteer) with
 * SwiftShader so it works without a GPU.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';
import puppeteer from 'puppeteer';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (...p) => path.join(root, ...p);
const THEME_BG = '#040810';

const decode = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');

/** Minimal .ico writer: each entry embeds a PNG (supported by all current browsers). */
const buildIco = (pngs) => {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
};

const server = await createServer({
  root,
  logLevel: 'error',
  server: { port: 5199, strictPort: true },
});
await server.listen();

const browser = await puppeteer.launch({
  headless: true,
  // Set PUPPETEER_EXECUTABLE_PATH to reuse an already installed Chrome.
  executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage();
  page.on('pageerror', (err) => console.error('[page]', err.message));
  await page.goto('http://localhost:5199/scripts/logo-render/index.html');
  await page.waitForFunction(() => document.title === 'ready', { timeout: 60_000 });

  const render = (opts) => page.evaluate((o) => window.logoRender.render(o), opts).then(decode);
  // Tiny icons read better with a gentler tilt.
  const flat = { x: -0.12, y: 0.22 };

  const jobs = [
    ['public/logo-mark-3d.webp', { size: 512, mime: 'image/webp' }],
    ['brand/logo-mark-3d.png', { size: 512, mime: 'image/png' }],
    ['public/favicon-16x16.png', { size: 16, mime: 'image/png', rotation: flat }],
    ['public/favicon-32x32.png', { size: 32, mime: 'image/png', rotation: flat }],
    ['public/android-chrome-192x192.png', { size: 192, mime: 'image/png' }],
    ['public/android-chrome-512x512.png', { size: 512, mime: 'image/png' }],
    ['public/apple-touch-icon.png', { size: 180, mime: 'image/png', background: THEME_BG, padding: 18 }],
  ];
  for (const [file, opts] of jobs) {
    await writeFile(out(file), await render(opts));
    console.log('[logo]', file);
  }

  const icoPngs = [];
  for (const size of [16, 32, 48]) {
    icoPngs.push({ size, data: await render({ size, mime: 'image/png', rotation: flat }) });
  }
  await writeFile(out('public/favicon.ico'), buildIco(icoPngs));
  console.log('[logo] public/favicon.ico');

  const glb = await page.evaluate(() => window.logoRender.exportGlb());
  await writeFile(out('brand/symmetrical-code-logo.glb'), Buffer.from(glb, 'base64'));
  console.log('[logo] brand/symmetrical-code-logo.glb');
} finally {
  await browser.close();
  await server.close();
}
