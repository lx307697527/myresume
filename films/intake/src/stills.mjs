// Still images from the film's renderer:
//   node stills.mjs cover <out.png>   -> 1080×1920 Douyin cover (film.html, renderCover)
//   node stills.mjs og <out.png>      -> 1200×630 share card (og.html, renderOg)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [kind, out] = process.argv.slice(2);
if (!['cover', 'og'].includes(kind) || !out) { console.error('usage: node stills.mjs cover|og <out.png>'); process.exit(2); }
const browser = await chromium.launch({ args: ['--disable-web-security', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: kind === 'og' ? { width: 1200, height: 630 } : { width: 1080, height: 1920 } });
page.on('pageerror', e => { console.error('[pageerror]', e.message); process.exitCode = 1; });
await page.goto('file://' + path.resolve(kind === 'og' ? 'og.html' : 'film.html'));
const info = await page.evaluate(() => window.filmReady);
if (info.missing.length) { console.error('fonts missing:', info.missing); process.exit(2); }
const b64 = kind === 'og'
  ? await page.evaluate(() => window.renderOg())
  : await page.evaluate(() => { window.renderCover(); return document.getElementById('c').toDataURL('image/png').split(',')[1]; });
fs.writeFileSync(out, Buffer.from(b64, 'base64'));
await browser.close();
