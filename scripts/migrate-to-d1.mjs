// 把 src/data/*.json + src/i18n/*.json 导出成 D1 可执行的 seed.sql
// 用法：node scripts/migrate-to-d1.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const menu = read('src/data/menu.json');
const store = read('src/data/store.json');
const services = read('src/data/services.json');
const site = read('src/data/site.json');
const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];

const q = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const j = (o) => q(JSON.stringify(o ?? {}));

// ---- 过敏原推断（保守：只打能从菜名/材料里确认的） ----
const RULES = [
  [/海老|えび|エビ|ワンタン|シューマイ|焼売/, ['alg-shrimp']],
  [/蟹|カニ|かに/, ['alg-crab']],
  [/豚|チャーシュー|スペアリブ|ポーク/, ['alg-pork']],
  [/牛|ビーフ|バラ麺/, ['alg-beef']],
  [/鶏|チキン|蒸し鶏/, ['alg-chicken']],
  [/ふかひれ|魚|サーモン/, ['alg-fish']],
  [/アワビ|ホタテ|貝|カニ味噌/, ['alg-shell']],
  [/卵|玉子|たまご|カスタード|杏仁/, ['alg-egg']],
  [/小麦|麺|ワンタン|餃子|春巻|饅頭|小籠包|パン/, ['alg-wheat']],
  [/醤油|しょうゆ|大豆|豆腐|豆鼓|豆板醤|味噌|ラー油|XO醤|オイスター/, ['alg-soy']],
  [/ごま|ゴマ|担々|芝麻/, ['alg-sesame']],
  [/ピーナッツ|落花生/, ['alg-peanut']],
  [/ナッツ|アーモンド|カシュー/, ['alg-nuts']],
  [/ゼラチン/, ['alg-gelatin']],
  [/そば|蕎麦/, ['alg-buckwheat']],
];
const inferAllergens = (dish) => {
  const hay = [dish.name?.ja ?? '', dish.desc?.ja ?? '', dish.ingredients?.ja ?? ''].join(' ');
  const out = new Set();
  for (const [re, ids] of RULES) if (re.test(hay)) ids.forEach((id) => out.add(id));
  return [...out];
};

// ---- 温度（只对能确定的） ----
const inferTemp = (dish) => {
  if (['staple', 'set', 'course', 'tea-party'].includes(dish.cat)) return ['temp-hot'];
  if (/冷菜|冷たい|アイス/.test(dish.name?.ja ?? '')) return ['temp-cold'];
  if (dish.cat === 'dimsum' && dish.subcat === 'steam') return ['temp-hot'];
  return [];
};

const lines = [];
lines.push('DELETE FROM dish_tags; DELETE FROM dish_badges; DELETE FROM dishes_draft; DELETE FROM dishes_published;');
lines.push('DELETE FROM subcategories; DELETE FROM categories; DELETE FROM copies;');

for (const c of menu.categories) {
  lines.push(`INSERT INTO categories (id,sort,name,note,visible) VALUES (${q(c.id)},${c.sort ?? 100},${j(c.name)},${q(c.note?.ja ?? '')},1);`);
  for (const s of c.subs ?? []) {
    lines.push(`INSERT INTO subcategories (id,cat,sort,name) VALUES (${q(s.id)},${q(c.id)},${s.sort ?? 100},${j(s.name)});`);
  }
}

const now = new Date().toISOString();
let tagRows = 0;
for (const d of menu.items) {
  const doc = {
    name: d.name, desc: d.desc ?? {}, ingredients: d.ingredients ?? {}, allergens: d.allergens ?? [],
    availability: d.availability ?? null, images: d.images ?? [], tags: d.tags ?? [],
    count: d.count ?? null, priceNote: d.priceNote ?? null,
  };
  lines.push(
    `INSERT INTO dishes_published (id,cat,subcat,sort,visible,price,old_price,status,status_note,doc,updated_at) VALUES (` +
      `${q(d.id)},${q(d.cat)},${q(d.subcat ?? null)},${d.sort ?? 10},${d.visible === false ? 0 : 1},${d.price},` +
      `${d.oldPrice ?? 'NULL'},${q(d.status ?? 'available')},${q(d.statusNote ?? null)},${j(doc)},${q(now)});`
  );
  const tags = new Set([...inferAllergens(d), ...inferTemp(d)]);
  for (const t of tags) lines.push(`INSERT OR IGNORE INTO dish_tags (dish_id,tag_id) VALUES (${q(d.id)},${q(t)});`);
  tagRows += tags.size;
  for (const b of d.tags ?? []) {
    if (b === '名物') lines.push(`INSERT OR IGNORE INTO dish_badges (dish_id,badge_id) VALUES (${q(d.id)},'meibutsu');`);
    if (b === '看板商品') lines.push(`INSERT OR IGNORE INTO dish_badges (dish_id,badge_id) VALUES (${q(d.id)},'kanban');`);
  }
}

// 文案
for (const lang of LANGS) {
  const dict = read(`src/i18n/${lang}.json`);
  for (const [k, v] of Object.entries(dict)) {
    if (v === null || v === '') continue;
    lines.push(`INSERT INTO copies (key,lang,value,updated_at) VALUES (${q(k)},${q(lang)},${q(v)},${q(now)}) ON CONFLICT(key,lang) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at;`);
  }
}

// 店铺 / 服务 / 站点设置
lines.push(`INSERT OR REPLACE INTO settings (key,value) VALUES ('store',${j(store)});`);
lines.push(`INSERT OR REPLACE INTO settings (key,value) VALUES ('services',${j(services)});`);
lines.push(`INSERT OR REPLACE INTO settings (key,value) VALUES ('site',${j(site)});`);
lines.push(`INSERT OR REPLACE INTO settings (key,value) VALUES ('seeded_at',${q(now)});`);

const out = path.join(root, 'worker/seed.sql');
fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
console.log(`seed.sql 写出：${lines.length} 条语句，${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
console.log(`菜品 ${menu.items.length} 道；分类 ${menu.categories.length} 个；标签关联 ${tagRows} 条`);
const noTag = menu.items.filter((d) => inferAllergens(d).length === 0).length;
console.log(`其中没有任何过敏原标签的：${noTag} 道（需人工在后台补）`);

