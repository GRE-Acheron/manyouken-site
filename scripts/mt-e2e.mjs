import puppeteer from 'puppeteer-core';

const B = 'https://manyouken-site.zmy2118673613.workers.dev';
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--disable-gpu', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('response', (r) => {
  if (/\/api\/(translate|dishes|publish)/.test(r.url())) {
    console.log('  HTTP', r.status(), r.request().method(), r.url().replace(B, '').slice(0, 70));
  }
});

await page.goto(B + '/admin/', { waitUntil: 'networkidle2' });
if (await page.$('#passphrase')) {
  await page.click('#passphrase');
  await page.keyboard.type('MANYOUKEN2026', { delay: 30 });
  await page.click('button[type=submit]');
}
await page.waitForSelector('.dish', { timeout: 20000 });
console.log('logged in, dishes:', (await page.$$('.dish')).length);

// 搜索「烏龍茶」
await page.click('input.input');
await page.keyboard.type('烏龍茶', { delay: 40 });
await new Promise((r) => setTimeout(r, 900));
console.log('rows:', (await page.$$('.dish')).length);
await page.click('.dish');
await page.waitForSelector('#f-name', { timeout: 15000 });
console.log('opened:', await page.$eval('#f-name', (e) => e.value));

const langBtns = await page.$$('.langbar button[data-lang]');
for (const b of langBtns) {
  const l = await (await b.getProperty('data-lang')).jsonValue();
  if (l === 'ko') { await b.click(); break; }
}
await new Promise((r) => setTimeout(r, 300));
console.log('before MT desc(ko):', JSON.stringify(await page.$eval('#f-desc', (e) => e.value)));

const t0 = Date.now();
await page.click('#mt-all');
await page.waitForFunction(() => {
  const b = document.getElementById('mt-all');
  return b && !b.disabled && !/机翻中/.test(b.textContent);
}, { timeout: 120000, polling: 500 });
console.log('bulk MT done in', Date.now() - t0, 'ms');

const langs = ['en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];
const filled = {};
const btns = await page.$$('.langbar button[data-lang]');
for (const l of langs) {
  for (const b of btns) {
    const lv = await (await b.getProperty('data-lang')).jsonValue();
    if (lv === l) { await b.click(); break; }
  }
  await new Promise((r) => setTimeout(r, 150));
  filled[l] = (await page.$eval('#f-desc', (e) => e.value)).slice(0, 40);
}
console.log(JSON.stringify(filled, null, 1));

await page.click('#save');
await new Promise((r) => setTimeout(r, 2000));
console.log('pageerrors:', errs.length ? errs : 'none');
await page.screenshot({ path: 'docs/shots/v6-mt-admin.png' });
await browser.close();
