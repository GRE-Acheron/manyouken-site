/**
 * 数据校验：src/data/*.json + src/i18n/*.json
 *
 * 运行：node scripts/validate-data.mjs          普通模式（缺失新语言算 warning）
 *      node scripts/validate-data.mjs --strict  严格模式（9 语言必须齐全，否则失败）
 *
 * 退出码：0 通过；1 有 ERROR（或 --strict 下的 WARNING 级语言缺失）
 */
import { imageIssue } from './image-check.mjs';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const STRICT = process.argv.includes('--strict');
const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];
const LEGACY = ['ja', 'en', 'zh-CN', 'zh-TW', 'ru'];
const STATUS = ['available', 'sold_out', 'off_hours'];

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const logo = '/brand/wordmark-vertical.png';
if (imageIssue(path.join(ROOT, 'public'), logo)) err('菜单默认 Logo 不可用 ' + logo);
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

/* ---------------- menu.json ---------------- */
const menu = read('src/data/menu.json');
const catMap = new Map(menu.categories.map((c) => [c.id, c]));
const seenIds = new Set();
const seenSort = new Set();
let noImg = 0;
let noAllergen = 0;
let legacyMissing = [];
let newLangMissing = 0;

for (const it of menu.items) {
  const tag = `menu.items[${it.id}]`;
  if (!it.id) err(`${tag} 缺 id`);
  if (seenIds.has(it.id)) err(`${tag} id 重复`);
  seenIds.add(it.id);

  if (!Number.isInteger(it.price) || it.price <= 0) err(`${tag} price 必须是正整数，实际 ${JSON.stringify(it.price)}`);
  if (!STATUS.includes(it.status)) err(`${tag} status 非法：${it.status}`);
  if (!Number.isInteger(it.sort)) err(`${tag} sort 必须是整数`);
  if (seenSort.has(it.sort)) warn(`${tag} sort 与其它菜重复：${it.sort}（只影响排序稳定性，不阻止发布）`);
  seenSort.add(it.sort);

  const cat = catMap.get(it.cat);
  if (!cat) err(`${tag} cat 不存在：${it.cat}`);
  else if (it.subcat && !cat.subs.some((s) => s.id === it.subcat)) err(`${tag} subcat 不存在：${it.cat}/${it.subcat}`);
  else if (!it.subcat && cat.subs.length && !['beverage'].includes(it.cat)) {
    // staple/dimsum 允许无 subcat？不允许，避免列表归类错位
    if (['staple', 'dimsum'].includes(it.cat)) err(`${tag} 缺 subcat（${it.cat} 必须归属子类）`);
  }

  for (const lang of LANGS) {
    if (!(lang in it.name)) err(`${tag} name 缺语言键 ${lang}`);
    if (!(lang in (it.desc ?? {}))) err(`${tag} desc 缺语言键 ${lang}`);
    if (!(lang in (it.ingredients ?? {}))) err(`${tag} ingredients 缺语言键 ${lang}`);
  }
  if (!it.name.ja) err(`${tag} name.ja 为空`);

  const needsText = it.cat !== 'beverage';
  const missLegacy = LEGACY.filter((l) => !it.name[l] || (needsText && !it.desc[l]));
  if (missLegacy.length) legacyMissing.push(`${it.id}:${missLegacy.join('/')}`);
  const missNew = ['ko', 'de', 'fr', 'es'].filter((l) => !it.name[l]);
  if (missNew.length) newLangMissing++;

  if (!Array.isArray(it.images)) err(`${tag} images 必须是数组`);
  else {
    if (!it.images.length) noImg++;
    for (const [i, img] of it.images.entries()) {
      if (!img?.src || typeof img.src !== 'string') err(`${tag} images[${i}].src 缺失`);
      else {
        const issue = imageIssue(path.join(ROOT, "public"), img.src);
        if (issue) err(tag + " " + img.src + " " + issue);
      }
      if (!img?.alt || !img.alt.ja) err(`${tag} images[${i}].alt.ja 缺失`);
    }
  }
  if (!Array.isArray(it.allergens)) err(`${tag} allergens 必须是数组`);
  else if (!it.allergens.length && it.cat !== 'beverage') noAllergen++;

}

const blob = JSON.stringify(menu);
for (const bad of ['[Placeholder', '"null"', 'TODO', 'undefined']) {
  if (blob.includes(bad)) err(`menu.json 含脏值 ${bad}`);
}
if (legacyMissing.length) err(`menu.json 有 ${legacyMissing.length} 项缺现有 5 语言文案：${legacyMissing.slice(0, 5).join(', ')}…`);

/* ---------------- i18n ---------------- */
const i18n = {};
for (const lang of LANGS) i18n[lang] = read(`src/i18n/${lang}.json`);
const baseKeys = Object.keys(i18n.ja).sort();
for (const lang of LANGS) {
  const keys = Object.keys(i18n[lang]).sort();
  const missing = baseKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !baseKeys.includes(k));
  if (missing.length) err(`i18n/${lang}.json 缺 key：${missing.join(', ')}`);
  if (extra.length) err(`i18n/${lang}.json 多出 key：${extra.join(', ')}`);
  const nulls = keys.filter((k) => i18n[lang][k] === null);
  if (nulls.length) warn(`i18n/${lang}.json 有 ${nulls.length}/${keys.length} 个 key 未翻译`);
  const empty = keys.filter((k) => i18n[lang][k] === '');
  if (empty.length) err(`i18n/${lang}.json 有 ${empty.length} 个 key 为空字符串：${empty.slice(0, 5).join(', ')}`);
}

/* ---------------- store.json ---------------- */
const store = read('src/data/store.json');
const needStore = ['brand', 'address', 'tel', 'hours', 'seats', 'smoking', 'access'];
for (const k of needStore) if (!(k in store)) err(`store.json 缺字段 ${k}`);
for (const lang of LANGS) if (!store.address?.[lang]) err(`store.json address 缺语言 ${lang}`);
for (const key of ['weekday', 'weekend']) {
  const h = store.hours?.[key];
  if (!h?.open || !h?.close || !h?.lastOrder) err(`store.json hours.${key} 不完整`);
  else if (h.lastOrder >= h.close) err(`store.json hours.${key}.lastOrder (${h.lastOrder}) 必须早于 close (${h.close})`);
}
if (store.seats && store.seats.total !== store.seats.counter + store.seats.table) {
  err(`store.json seats.total (${store.seats.total}) ≠ counter + table (${store.seats.counter + store.seats.table})`);
}
if (store.links) {
  const empty = Object.entries(store.links).filter(([, v]) => !v).map(([k]) => k);
  if (empty.length) warn(`store.json 外部链接未填：${empty.join(', ')}`);
}

/* ---------------- services.json ---------------- */
const services = read('src/data/services.json');
const svcIds = new Set();
for (const s of services.items) {
  if (svcIds.has(s.id)) err(`services.json id 重复：${s.id}`);
  svcIds.add(s.id);
  if (typeof s.enabled !== 'boolean') err(`services.json ${s.id}.enabled 必须是布尔`);
  for (const lang of LANGS) if (!(lang in s.label)) err(`services.json ${s.id}.label 缺语言 ${lang}`);
}

/* ---------------- site.json ---------------- */
const site = read('src/data/site.json');
const codes = site.languages.map((l) => l.code);
if (new Set(codes).size !== codes.length) err('site.json languages.code 重复');
const paths = site.languages.map((l) => l.path);
if (new Set(paths).size !== paths.length) err('site.json languages.path 重复');
if (!codes.includes(site.defaultLang)) err(`site.json defaultLang (${site.defaultLang}) 不在 languages 中`);
if (codes.length !== 9) err(`site.json 语言数应为 9，实际 ${codes.length}`);
if (!site.siteUrl) warn('site.json siteUrl 未设置（canonical / sitemap 暂不可生成）');

/* ---------------- 汇总 ---------------- */
const byCat = {};
for (const it of menu.items) byCat[it.cat] = (byCat[it.cat] ?? 0) + 1;
console.log('=== 菜单 ===');
console.log('items=' + menu.items.length, JSON.stringify(byCat));
console.log(`未配照片 ${noImg} 项（允许，图位显示 Logo） / 无过敏原 ${noAllergen} 项 / 缺 ko-de-fr-es 菜名 ${newLangMissing} 项`);
console.log(`有变更价 ${menu.items.filter((i) => i.oldPrice !== null && i.oldPrice !== i.price).length} 项`);
console.log('=== 校验 ===');
console.log(`ERROR ${errors.length} / WARNING ${warnings.length}`);
for (const w of warnings.slice(0, 12)) console.log('  WARN ' + w);
for (const e of errors.slice(0, 20)) console.log('  ERR  ' + e);

const failed = errors.length > 0 || (STRICT && warnings.some((w) => w.includes('未翻译')));
console.log(failed ? `\n结果：FAIL${STRICT ? '（strict）' : ''}` : `\n结果：PASS${STRICT ? '（strict）' : ''}`);
process.exit(failed ? 1 : 0);
