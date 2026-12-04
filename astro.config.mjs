// @ts-check
import { defineConfig } from 'astro/config';

/**
 * 万葉軒 — Astro 静态输出
 * - 纯静态（static）：产物可直接放 Vercel / Cloudflare Pages / Netlify / 任意静态托管
 * - trailingSlash: 'always' → /ja/ 而不是 /ja，避免托管层 308 抖动
 * - site 暂空：正式域名确定后填（会用于 canonical / sitemap / OG）
 */
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    inlineStylesheets: 'auto',
    assets: '_assets',
  },
  devToolbar: { enabled: false },
  vite: {
    build: {
      cssMinify: 'lightningcss',
    },
  },
});
