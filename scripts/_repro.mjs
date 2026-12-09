import puppeteer from 'puppeteer-core';

const B = 'https://manyouken-site.zmy2118673613.workers.dev';
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--disable-gpu', '--no-first-run'],
});
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
page.on('requestfailed', (r) => errs.push('REQFAIL: ' + r.url() + ' ' + (r.failure()?.errorText ?? '')));
page.on('response', async (r) => {
  if (r.url().includes('/api/') && r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url()}`);
});

await page.setViewport({ width: 1200, height: 1000 });
await page.goto(B + '/admin/?v=' + Date.now(), { waitUntil: 'networkidle2' });
await page.type('#passphrase', 'LIN');
await page.click('button[type=submit]');
await page.waitForSelector('.dish', { timeout: 20000 });

// 新增
await page.click('#new-dish');
await page.waitForSelector('#f-price', { timeout: 10000 });
await page.type('#f-price', '777');
await page.type('#f-name', '新增测试ABC');
await page.screenshot({ path: 'docs/shots/v25-new-1.png' });
await page.click('#save');

await new Promise((r) => setTimeout(r, 1500));
const bodyText = await page.$eval('body', (el) => el.innerText);
console.log('after save, editor present:', !!(await page.$('#f-price')));
console.log('heading:', (await page.$$eval('h1,h2', els => els.map(e => e.textContent.trim()).slice(0, 3))).join(' | '));
await page.screenshot({ path: 'docs/shots/v25-new-2.png' });

// 找到刚建的条目并点开
await page.goto(B + '/admin/?v=' + Date.now(), { waitUntil: 'networkidle2' });
await page.waitForSelector('.dish', { timeout: 20000 });
await page.type('#q', '新增测试ABC');
await new Promise((r) => setTimeout(r, 800));
const rows = await page.$$eval('.dish', (els) => els.map((e) => e.dataset.id));
console.log('rows found by name:', JSON.stringify(rows));
if (rows.length) {
  await page.click(`.dish[data-id="${rows[0]}"]`);
  await new Promise((r) => setTimeout(r, 1500));
  console.log('opened editor:', !!(await page.$('#f-price')), 'value:', await page.$eval('#f-price', (e) => e.value).catch(() => 'n/a'));
  await page.screenshot({ path: 'docs/shots/v25-new-3.png' });
}

console.log('errors:', errs.slice(0, 12).join('\n  ') || 'none');
await browser.close();
