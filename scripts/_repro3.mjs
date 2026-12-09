import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const B = 'https://manyouken-site.zmy2118673613.workers.dev';
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--disable-gpu', '--no-first-run'],
});
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
page.on('response', async (r) => {
  if (r.url().includes('/api/') && r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url().replace(B, '')}`);
});
page.on('dialog', async (d) => { console.log('DIALOG:', d.message().replace(/\n/g, ' ')); await d.accept(); });

await page.setViewport({ width: 1200, height: 1000 });
const login = async () => {
  await page.goto(B + '/admin/?v=' + Date.now(), { waitUntil: 'networkidle2' });
  await page.type('#passphrase', 'LIN');
  await page.click('button[type=submit]');
  await page.waitForSelector('.dish', { timeout: 20000 });
};
await login();

// 1) 打开一条已有测试条目
await page.type('#q', '无效测试');
await new Promise((r) => setTimeout(r, 800));
const id = await page.$eval('.dish', (e) => e.dataset.id);
console.log('opening', id);
await page.click('.dish');
await new Promise((r) => setTimeout(r, 1200));
console.log('editor opened:', !!(await page.$('#f-price')), 'price value:', await page.$eval('#f-price', (e) => e.value).catch(() => 'n/a'));

// 2) 编辑器删除
await page.click('#del');
await new Promise((r) => setTimeout(r, 1500));
console.log('after editor delete, list rows:', await page.$$eval('.dish', (els) => els.length));

// 3) 新增并上传图片
await login();
await page.click('#new-dish');
await page.waitForSelector('#f-price', { timeout: 10000 });
await page.type('#f-price', '888');
await page.type('#f-name', '上传测试XYZ');
await page.click('#save');
await new Promise((r) => setTimeout(r, 2000));
console.log('after save, editor open:', !!(await page.$('#f-price')));
const state = await page.evaluate(() => ({ id: document.querySelector('#f-id')?.value ?? null }));
console.log('current editing id:', state.id);

const fileInput = await page.$('input[type=file]');
const photos = fs.readdirSync('public/images/dish').filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
const sample = path.join('public/images/dish', photos[0]);
console.log('uploading sample:', sample);
if (fileInput) {
  await fileInput.uploadFile(sample);
  await new Promise((r) => setTimeout(r, 6000));
} else {
  console.log('NO FILE INPUT FOUND');
}
const thumbs = await page.$$eval('.thumbs img, .thumb img', (els) => els.length).catch(() => 0);
const toastText = await page.evaluate(() => document.querySelector('.toast')?.textContent ?? '');
console.log('thumbs:', thumbs, 'toast:', toastText);
await page.screenshot({ path: 'docs/shots/v26-upload.png' });

console.log('errors:', errs.slice(0, 10).join('\n  ') || 'none');
await browser.close();
