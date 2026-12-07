import fs from 'node:fs';

const seedPath = 'worker/seed.sql';
const menuPath = 'src/data/menu.json';

function extractDoc(line) {
  const start = line.indexOf("'{\"");
  if (start < 0) return null;
  let i = start + 1;
  let out = '';
  let depth = 0;
  let inStr = false;
  let esc = false;
  while (i < line.length) {
    const ch = line[i];
    if (inStr) {
      if (esc) {
        out += ch;
        esc = false;
        i += 1;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        esc = true;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inStr = false;
        out += ch;
        i += 1;
        continue;
      }
      if (ch === "'" && line[i + 1] === "'") {
        out += "'";
        i += 2;
        continue;
      }
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '{') depth += 1;
    if (ch === '}') {
      depth -= 1;
      out += ch;
      i += 1;
      if (depth === 0) break;
      continue;
    }
    out += ch;
    i += 1;
  }
  try {
    return JSON.parse(out);
  } catch (error) {
    return null;
  }
}

const seedDocs = new Map();
for (const line of fs.readFileSync(seedPath, 'utf8').split('\n')) {
  if (!line.startsWith('INSERT INTO dishes_published')) continue;
  const idMatch = line.match(/VALUES \('([^']+)'/);
  if (!idMatch) continue;
  const doc = extractDoc(line);
  if (doc) seedDocs.set(idMatch[1], doc);
}
console.log('seed docs parsed:', seedDocs.size);

const menu = JSON.parse(fs.readFileSync(menuPath, 'utf8'));
const polluted = (v) => typeof v === 'string' && (v.includes('[object Object]') || v.includes('[物件'));
const LANGS = 7;

let fixed = 0;
const updates = [];

for (const item of menu.items) {
  const seed = seedDocs.get(item.id);
  if (!seed) continue;
  let changed = false;
  for (const field of ['name', 'desc', 'ingredients', 'allergens']) {
    const ref = seed[field];
    if (!ref || typeof ref !== 'object') continue;
    const cur = item[field] && typeof item[field] === 'object' ? item[field] : {};
    const merged = { ...cur };
    for (const [lang, value] of Object.entries(ref)) {
      const cv = merged[lang];
      if (!cv || polluted(cv)) {
        merged[lang] = value;
        changed = true;
      }
    }
    if (Object.keys(merged).length > Object.keys(cur).length) changed = true;
    item[field] = merged;
  }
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
console.log('sql statements:', sql.length, '| bytes:', sql.join('\n').length);
