// Usage:
//   node render.mjs stills out_dir t1 t2 ...        -> PNG stills at the given times
//   node render.mjs frames out_dir start end         -> numbered PNG frames [start, end) at 30 fps
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [mode, outDir, ...rest] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--disable-web-security', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', e => { console.error('[pageerror]', e.message); process.exitCode = 1; });
await page.goto('file://' + path.resolve('film.html'));
const info = await page.evaluate(() => window.filmReady);
if (info.missing.length) { console.error('fonts missing:', info.missing); process.exit(2); }

async function shot(t, file) {
  await page.evaluate(([t, f]) => window.renderFrame(t, f), [t, Math.round(t * 30)]);
  const b64 = await page.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
}
if (mode === 'stills') {
  for (const t of rest.map(Number)) await shot(t, path.join(outDir, `t${t.toFixed(2).padStart(6, '0')}.png`));
} else {
  const [start, end] = rest.map(Number);
  for (let f = start; f < end; f++) {
    await shot(f / 30, path.join(outDir, `f${String(f).padStart(5, '0')}.png`));
    if (f % 150 === 0) console.log('frame', f);
  }
}
await browser.close();
