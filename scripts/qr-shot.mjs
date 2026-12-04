import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--disable-gpu', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1100 });
await page.goto('http://127.0.0.1:8080/admin/', { waitUntil: 'networkidle2' });
await page.type('#passphrase', 'MANYOKEN');
await page.click('button[type=submit]');
await page.waitForSelector('.dish', { timeout: 15000 });
await page.click('[data-tab="qr"]');
await page.waitForSelector('#qr-10');
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: 'docs/shots/admin-qr.png', fullPage: true });
console.log('shot admin-qr');

// 同时落一份 10cm 原始 PNG 到工作区，方便直接看
const r = await fetch('http://127.0.0.1:8080/api/qr?cm=10&url=' + encodeURIComponent('https://manyoken.jp/ja/'), {
  headers: { cookie: (await page.cookies()).map((c) => `${c.name}=${c.value}`).join('; ') },
});
fs.writeFileSync('docs/shots/qr-10cm-sample.png', Buffer.from(await r.arrayBuffer()));
console.log('saved qr-10cm-sample.png');
await browser.close();
