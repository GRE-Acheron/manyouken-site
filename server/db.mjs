/**
 * データベース層（Node 標準の node:sqlite を使う。ネイティブ依存なし）
 *
 * 保存の考え方：
 *  - 一覧に必要な列（価格・状態・並び順など）は列として持つ
 *  - 多言語テキストや画像配列など、まとめて扱いたい塊は doc(JSON) として持つ
 *  - 初回起動時に src/data/*.json と src/i18n/*.json を取り込む（seed）
 *  - 書き出し（publish）で同じ JSON に戻す＝ Astro のビルドは今まで通り
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'server', 'data');
const DB_FILE = path.join(DATA_DIR, 'app.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_FILE);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'editor',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS dishes (
    id TEXT PRIMARY KEY,
    cat TEXT NOT NULL,
    subcat TEXT,
    sort INTEGER NOT NULL DEFAULT 100,
    visible INTEGER NOT NULL DEFAULT 1,
    price INTEGER NOT NULL DEFAULT 0,
    old_price INTEGER,
    status TEXT NOT NULL DEFAULT 'available',
    doc TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_dishes_cat ON dishes(cat, subcat, sort);

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    sort INTEGER NOT NULL DEFAULT 100,
    visible INTEGER NOT NULL DEFAULT 1,
    doc TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    doc TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS revisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    ref TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    at TEXT NOT NULL,
    before TEXT,
    after TEXT
  );

  CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    src TEXT NOT NULL,
    mime TEXT,
    bytes INTEGER,
    created_at TEXT NOT NULL,
    user_id TEXT
  );
`);

const now = () => new Date().toISOString();

/* ------------------------------------------------------------------ */
/* seed（初回だけ src/data から読み込む）                                */
/* ------------------------------------------------------------------ */

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM dishes').get().n;
  if (count > 0) return { seeded: false };

  const menu = readJson(path.join(ROOT, 'src', 'data', 'menu.json'));
  const store = readJson(path.join(ROOT, 'src', 'data', 'store.json'));
  const services = readJson(path.join(ROOT, 'src', 'data', 'services.json'));
  const site = readJson(path.join(ROOT, 'src', 'data', 'site.json'));

  const insertCat = db.prepare(
    'INSERT INTO categories (id, sort, visible, doc) VALUES (?, ?, ?, ?)'
  );
  for (const cat of menu.categories ?? []) {
    const { sort = 100, visible = true, ...rest } = cat;
    insertCat.run(cat.id, sort, visible ? 1 : 0, JSON.stringify(rest));
  }

  const insertDish = db.prepare(
    `INSERT INTO dishes (id, cat, subcat, sort, visible, price, old_price, status, doc)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const item of menu.items ?? []) {
    const {
      id, cat, subcat = null, sort = 100, visible = true, price = 0,
      oldPrice = null, status = 'available', ...rest
    } = item;
    insertDish.run(
      id, cat, subcat, sort, visible ? 1 : 0, price, oldPrice, status,
      JSON.stringify(rest)
    );
  }

  const setSetting = db.prepare(
    'INSERT INTO settings (key, doc) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET doc = excluded.doc'
  );
  setSetting.run('store', JSON.stringify(store));
  setSetting.run('services', JSON.stringify(services));
  setSetting.run('site', JSON.stringify(site));
  setSetting.run('menu-meta', JSON.stringify({
    schemaVersion: menu.schemaVersion ?? 1,
    currency: menu.currency ?? 'JPY',
    taxIncluded: menu.taxIncluded ?? true,
    allYouCanDrink: menu.allYouCanDrink ?? null,
  }));

  const i18nDir = path.join(ROOT, 'src', 'i18n');
  for (const file of fs.readdirSync(i18nDir).filter((f) => f.endsWith('.json'))) {
    const lang = file.replace(/\.json$/, '');
    setSetting.run(`i18n:${lang}`, JSON.stringify(readJson(path.join(i18nDir, file))));
  }

  return { seeded: true, dishes: (menu.items ?? []).length };
}

/* ------------------------------------------------------------------ */
/* 参照系                                                              */
/* ------------------------------------------------------------------ */

export function listDishes({ cat, subcat, q, visible } = {}) {
  let sql = 'SELECT * FROM dishes';
  const where = [];
  const args = [];
  if (cat) { where.push('cat = ?'); args.push(cat); }
  if (subcat) { where.push('subcat = ?'); args.push(subcat); }
  if (visible === true) where.push('visible = 1');
  if (visible === false) where.push('visible = 0');
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ` ORDER BY CASE cat
      WHEN 'set' THEN 0 WHEN 'tea-party' THEN 1 WHEN 'staple' THEN 2
      WHEN 'dimsum' THEN 3 WHEN 'dish' THEN 4 WHEN 'dessert' THEN 5
      WHEN 'beverage' THEN 6 WHEN 'course' THEN 7 ELSE 9 END, sort, id`;

  const rows = db.prepare(sql).all(...args).map(rowToDish);
  if (!q) return rows;
  const needle = String(q).toLowerCase();
  return rows.filter((d) =>
    Object.values(d.name ?? {}).some((v) => v && String(v).toLowerCase().includes(needle)) ||
    d.id.toLowerCase().includes(needle)
  );
}

export function rowToDish(row) {
  const doc = JSON.parse(row.doc);
  return {
    id: row.id,
    cat: row.cat,
    subcat: row.subcat,
    sort: row.sort,
    visible: !!row.visible,
    price: row.price,
    oldPrice: row.old_price,
    status: row.status,
    ...doc,
  };
}

export function getDish(id) {
  const row = db.prepare('SELECT * FROM dishes WHERE id = ?').get(id);
  return row ? rowToDish(row) : null;
}

export function listCategories() {
  return db.prepare('SELECT * FROM categories ORDER BY sort, id').all().map((row) => ({
    id: row.id,
    sort: row.sort,
    visible: !!row.visible,
    ...JSON.parse(row.doc),
  }));
}

export function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT doc FROM settings WHERE key = ?').get(key);
  return row ? JSON.parse(row.doc) : fallback;
}

export function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings (key, doc) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET doc = excluded.doc'
  ).run(key, JSON.stringify(value));
}

/* ------------------------------------------------------------------ */
/* 更新系（すべて履歴を残す）                                            */
/* ------------------------------------------------------------------ */

export function saveDish(id, patch, user) {
  const before = getDish(id);
  const isNew = !before;
  const merged = {
    ...(before ?? { id, name: {}, desc: {}, ingredients: {}, allergens: [], images: [], tags: [] }),
    ...patch,
    id,
  };

  const doc = {
    name: merged.name ?? {},
    desc: merged.desc ?? {},
    ingredients: merged.ingredients ?? {},
    allergens: merged.allergens ?? [],
    images: merged.images ?? [],
    tags: merged.tags ?? [],
    priceNote: merged.priceNote ?? null,
    statusNote: merged.statusNote ?? null,
    availability: merged.availability ?? null,
    count: merged.count ?? null,
  };

  if (isNew) {
    db.prepare(
      `INSERT INTO dishes (id, cat, subcat, sort, visible, price, old_price, status, doc)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, merged.cat, merged.subcat ?? null, merged.sort ?? 100,
      merged.visible === false ? 0 : 1, merged.price ?? 0,
      merged.oldPrice ?? null, merged.status ?? 'available', JSON.stringify(doc)
    );
  } else {
    db.prepare(
      `UPDATE dishes SET cat = ?, subcat = ?, sort = ?, visible = ?, price = ?,
         old_price = ?, status = ?, doc = ? WHERE id = ?`
    ).run(
      merged.cat, merged.subcat ?? null, merged.sort ?? 100,
      merged.visible === false ? 0 : 1, merged.price ?? 0,
      merged.oldPrice ?? null, merged.status ?? 'available', JSON.stringify(doc), id
    );
  }

  logRevision('dish', id, user, before, merged);
  return merged;
}

export function deleteDish(id, user) {
  const before = getDish(id);
  if (!before) return false;
  db.prepare('DELETE FROM dishes WHERE id = ?').run(id);
  logRevision('dish:delete', id, user, before, null);
  return true;
}

export function saveCategories(cats, user) {
  const before = listCategories();
  db.prepare('DELETE FROM categories').run();
  const insert = db.prepare(
    'INSERT INTO categories (id, sort, visible, doc) VALUES (?, ?, ?, ?)'
  );
  cats.forEach((cat, i) => {
    const { id, sort = (i + 1) * 10, visible = true, ...rest } = cat;
    insert.run(id, sort, visible ? 1 : 0, JSON.stringify(rest));
  });
  logRevision('categories', 'all', user, before, cats);
  return listCategories();
}

export function logRevision(kind, ref, user, before, after) {
  db.prepare(
    `INSERT INTO revisions (kind, ref, user_id, user_name, at, before, after)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    kind, ref, user?.id ?? null, user?.name ?? null, now(),
    before ? JSON.stringify(before) : null,
    after ? JSON.stringify(after) : null
  );
}

export function listRevisions(limit = 60) {
  return db.prepare(
    'SELECT id, kind, ref, user_name, at FROM revisions ORDER BY id DESC LIMIT ?'
  ).all(limit);
}
