import puppeteer from 'puppeteer-core';

const shots = 'docs/shots';
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--disable-gpu', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--hide-scrollbars'],
});

async function withPage(width, height, fn) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:8080/admin/', { waitUntil: 'networkidle2' });
  await fn(page);
  await new Promise((r) => setTimeout(r, 500));
  await context.close();
  return page;
}

const login = async (page) => {
  const pass = await page.$('#password');
  if (pass) {
    await page.type('#password', 'manyoken2026');
    await page.click('button[type=submit]');
    await page.waitForSelector('.dish', { timeout: 15000 });
  }
};

await withPage(1440, 900, async (page) => {
  await page.screenshot({ path: `${shots}/admin-login.png` });
  console.log('shot admin-login');
});

await withPage(1440, 1050, async (page) => {
  await login(page);
  await page.screenshot({ path: `${shots}/admin-dishes.png` });
  console.log('shot admin-dishes');
});

await withPage(1440, 1150, async (page) => {
  await login(page);
  await page.click('.dish');
  await page.waitForSelector('#f-price', { timeout: 15000 });
  await page.screenshot({ path: `${shots}/admin-editor.png` });
  console.log('shot admin-editor');
});

await withPage(390, 844, async (page) => {
  await login(page);
  await page.screenshot({ path: `${shots}/admin-mobile.png` });
  console.log('shot admin-mobile');
});

await browser.close();
