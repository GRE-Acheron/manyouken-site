#!/usr/bin/env node
/**
 * サイン（掲示物）の書き出し
 *
 *   node scripts/signs/render.mjs
 *
 * scripts/signs/signs.html を Chrome で描画し、
 * public/signs/ に PNG を書き出す（2倍解像度）。
 *   restroom-9x16.png / restroom-4x3.png / restroom-16x9.png / 同 smoking
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.join(ROOT, 'public', 'signs');
const SRC = pathToFileURL(path.join(HERE, 'signs.html')).href;

const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const SIZES = {
  '9x16': { width: 1080, height: 1920, ratio: '916', scale: 1 },
  '4x3': { width: 1440, height: 1080, ratio: '43', scale: 1 },
  '16x9': { width: 1920, height: 1080, ratio: '169', scale: 1 },
};

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--disable-lcd-text'],
});

for (const kind of ['restroom', 'smoking']) {
  for (const [label, size] of Object.entries(SIZES)) {
    const page = await browser.newPage();
    await page.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 2 });
    await page.goto(`${SRC}?kind=${kind}&ratio=${size.ratio}`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 250));
    const file = path.join(OUT, `${kind}-${label}.png`);
    await page.screenshot({ path: file });
    await page.close();
    console.log('→', file);
  }
}

await browser.close();
