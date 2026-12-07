import fs from 'node:fs';

const seedPath = 'worker/seed.sql';
const menuPath = 'src/data/menu.json';

const seedLines = fs.readFileSync(seedPath, 'utf8').split('\n');
const seedDocs = new Map();
for (const line of seedLines) {
  if (!line.startsWith('INSERT INTO dishes_published')) continue;
  const m = line.match(/VALUES \('([^']+)',(.*?),\s*'((?:[^']|'')*)'\);\s*$/);
  if (!m) continue;
  const id = m[1];
  const docText = m[3].replace(/''/g, "'");
  try {
    seedDocs.set(id, JSON.parse(docText));
  } catch {
    /* ignore */
  }
}
console.log('seed docs parsed:', seedDocs.size);

const menu = JSON.parse(fs.readFileSync(menuPath, 'utf8'));
const isPolluted = (v) => typeof v !== 'string' ? false : (v.includes('[object Object]') || v.includes('[物件'));

let fixed = 0;
const updates = [];

for (const item of menu.items) {
  const seed = seedDocs.get(item.id);
  if (!seed) continue;

  let changed = false;
  for (const field of ['name', 'desc', 'ingredients', 'allergens']) {
    const cur = item[field];
    const ref = seed[field];
    if (!ref) continue;
    if (!cur || Object.keys(cur).length < 6) { item[field] = ref; changed = true; continue; }
    const merged = { ...cur };
    for (const [lang, value] of Object.entries(ref)) {
      const cv = merged[lang];
      if (!cv || isPolluted(cv)) { merged[lang] = value; changed = true; }
    }
    item[field] = merged;
  }

  // 图片：当前没有就用种子里的（种子里多为 null 占位，跳过）
  if ((!item.images || !item.images.length) && Array.isArray(seed.images) && seed.images.length) {
    item.images = seed.images;
    changed = true;
  }

  if (changed) {
    fixed += 1;
    const doc = {
      ...seed,
      name: item.name,
      desc: item.desc,
      ingredients: item.ingredients,
      allergens: item.allergens,
      images: item.images ?? [],
      priceNote: item.priceNote ?? seed.priceNote ?? '',
      count: item.count ?? seed.count ?? '',
    };
    updates.push({ id: item.id, doc: JSON.stringify(doc) });
  }
}

fs.writeFileSync(menuPath, JSON.stringify(menu, null, 2) + '\n');
console.log('items repaired:', fixed);

const sql = ['DELETE FROM dishes_draft;'];
for (const u of updates) {
  sql.push(`UPDATE dishes_published SET doc = '${u.doc.replace(/'/g, "''")}' WHERE id = '${u.id}';`);
}
fs.writeFileSync('worker/repair-docs.sql', sql.join('\n') + '\n');
console.log('sql statements:', sql.length);
