#!/usr/bin/env node
/**
 * 视觉验收脚本：用本机 Chrome（puppeteer-core）截图 + 溢出诊断
 *
 * 用法:
 *   node scripts/shoot.mjs                  # 默认截 ja 首页/菜单/コース/店舗 × 桌面+手机
 *   node scripts/shoot.mjs --diag            # 只跑横向溢出诊断，不截图
 *   node scripts/shoot.mjs --base=http://127.0.0.1:4321 --lang=zh-cn --full
 *
 * 说明: 预览服务（astro preview）需先启动；它有时会缓存旧 HTML，
 *      改了 src 之后要重新 build 并重启 preview 才能看到变化。
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const [k, v] = a.replace(/^--/, '').split('=');
      return [k, v ?? true];
    })
);

const BASE = args.base ?? 'http://127.0.0.1:4321';
const LANG = args.lang ?? 'ja';
const CHROME =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'shots');

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 800 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
};

const ALL_PAGES = {
  home: `/${LANG}/`,
  menu: `/${LANG}/menu/`,
  'menu-dimsum': `/${LANG}/menu/dimsum/`,
  'menu-drinks': `/${LANG}/menu/beverage/`,
  'menu-course': `/${LANG}/menu/course/`,
  store: `/${LANG}/store/`,
};
const only = typeof args.only === 'string' ? args.only.split(',') : null;
const PAGES = only
  ? Object.fromEntries(Object.entries(ALL_PAGES).filter(([k]) => only.includes(k)))
  : Object.fromEntries(
      Object.entries(ALL_PAGES).filter(([k]) => k !== 'menu-dimsum' && k !== 'menu-drinks')
    );

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--disable-lcd-text'],
});

const report = [];

for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const page = await browser.newPage();
  await page.setViewport({ ...vp, deviceScaleFactor: 1 });
  await page.setCacheEnabled(false);

  for (const [name, route] of Object.entries(PAGES)) {
    const url = BASE + route;
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => document.fonts?.ready);
    // 全页截图前把懒加载图全部唤醒，否则折叠下方全是空白块
    if (args.full) {
      await page.evaluate(() => {
        document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
          img.loading = 'eager';
        });
        window.scrollTo(0, document.body.scrollHeight);
      });
      await new Promise((r) => setTimeout(r, 900));
      await page.evaluate(() => window.scrollTo(0, 0));
      await new Promise((r) => setTimeout(r, 250));
    }

    const diag = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const bad = [];
      for (const el of document.querySelectorAll('body *')) {
        // SVG 内部图形会被 <svg> 自身裁切，不算溢出；侧栏关闭时整体负位移也不算
        if (el.closest('svg') || el.closest('.rail')) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > w + 1 || r.left < -1)) {
          const cls = typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '';
          bad.push(
            `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}[${Math.round(r.left)}..${Math.round(r.right)}]`
          );
        }
      }
      return { w, sw: document.documentElement.scrollWidth, bad: bad.slice(0, 10) };
    });

    if (diag.bad.length || diag.sw > diag.w) {
      report.push({ vpName, name, ...diag });
    }

    if (!args.diag) {
      const file = path.join(OUT, `${vpName}-${name}.png`);
      await page.screenshot({ path: file, fullPage: Boolean(args.full) });
    }
  }
  await page.close();
}

await browser.close();

if (report.length) {
  console.log('== 横向溢出 ==');
  for (const r of report) {
    console.log(`[${r.vpName}/${r.name}] w=${r.w} scrollWidth=${r.sw}`);
    for (const b of r.bad) console.log('   ', b);
  }
} else {
  console.log('== 无横向溢出 ==');
}

if (!args.diag) console.log('截图输出:', OUT);
