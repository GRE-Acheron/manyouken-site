import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'admin');
const dst = path.join(root, 'dist', 'admin');
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('admin → dist/admin 完成');

// 把 src/i18n/*.json 复制到 dist/i18n/，供后台首次读取时播种（Worker 用 ASSETS 取）
const i18nSrc = path.join(root, 'src', 'i18n');
const i18nDst = path.join(root, 'dist', 'i18n');
fs.mkdirSync(i18nDst, { recursive: true });
for (const f of fs.readdirSync(i18nSrc)) {
  if (f.endsWith('.json')) fs.copyFileSync(path.join(i18nSrc, f), path.join(i18nDst, f));
}
console.log(`copied i18n -> dist/i18n`);
