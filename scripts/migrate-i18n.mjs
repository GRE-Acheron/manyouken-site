/**
 * 迁移脚本：旧 js/i18n.js 的 translations → src/i18n/{lang}.json
 *
 * 运行：node scripts/migrate-i18n.mjs
 *
 * 说明：
 *  - 逐语言产出扁平 key→文本 的 JSON，key 命名空间不变（nav / hero / about 等）
 *  - `info.*` 不迁移：店铺信息改为结构化 src/data/store.json
 *  - 现有 5 语言（ja/en/zh-CN/zh-TW/ru）原样保留文字
 *  - 新增 4 语言（ko/de/fr/es）先建出同构空壳（值为 null），P3 阶段补译
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'js', 'i18n.js');
const OUT = path.join(ROOT, 'src', 'i18n');

const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];
const LEGACY = ['ja', 'en', 'zh-CN', 'zh-TW', 'ru'];

const src = fs.readFileSync(SRC, 'utf8');
const ctx = { localStorage: { getItem: () => null, setItem: () => {} }, document: undefined };
vm.createContext(ctx);
vm.runInContext(
  src.replace(/^function[\s\S]*$/m, '') + '\n;globalThis.__T = translations;',
  ctx,
);
const T = ctx.__T;

const keys = Object.keys(T)
  .filter((k) => !k.startsWith('info.'))
  .sort();

fs.mkdirSync(OUT, { recursive: true });
const stats = {};

for (const lang of LANGS) {
  const out = {};
  let filled = 0;
  for (const k of keys) {
    const v = LEGACY.includes(lang) ? T[k]?.[lang] ?? null : null;
    out[k] = v;
    if (v) filled++;
  }
  fs.writeFileSync(path.join(OUT, `${lang}.json`), JSON.stringify(out, null, 2) + '\n', 'utf8');
  stats[lang] = `${filled}/${keys.length}`;
}

console.log('keys=' + keys.length, JSON.stringify(stats));
