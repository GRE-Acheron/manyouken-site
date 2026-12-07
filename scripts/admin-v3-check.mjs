import puppeteer from 'puppeteer-core';
const b = 'https://manyouken-site.zmy2118673613.workers.dev';
const browser = await puppeteer.launch({ executablePath: 'C://Program Files//Google//Chrome//Application//chrome.exe', headless: 'new', args: ['--disable-gpu','--no-first-run','--hide-scrollbars'] });
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0,120)); });
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(b + '/admin/', { waitUntil: 'networkidle2' });
console.log('login page has passphrase input:', !!(await page.$('#passphrase')));
if (await page.$('#passphrase')) {
  await page.type('#passphrase', 'MANYOUKEN2026');
  await page.click('button[type=submit]');
  await page.waitForSelector('.dish', { timeout: 20000 });
}
console.log('dishes rendered:', (await page.$$('.dish')).length);
await page.screenshot({ path: 'docs/shots/v3-admin-list.png' });
await page.click('.dish');
await page.waitForSelector('#f-price', { timeout: 20000 });
console.log('editor opened, price field:', await page.$eval('#f-price', (el) => el.value));
await page.screenshot({ path: 'docs/shots/v3-admin-editor.png' });
console.log('errors:', errs.length ? errs.slice(0,5).join(' | ') : 'none');
await browser.close();
