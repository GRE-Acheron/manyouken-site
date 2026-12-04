/**
 * 公開用データの書き出し（publish）
 *
 * 管理画面で編集した内容を src/data/*.json と src/i18n/*.json に書き戻す。
 * その後 Astro をビルドすればサイトに反映される。
 * DEPLOY_HOOK_URL を設定しておけば、書き出し後に Vercel 等のデプロイを叩く。
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, db, listDishes, listCategories, getSetting } from './db.mjs';
import { commitFiles, githubConfigured } from './github.mjs';

const j = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, data) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf8');
};

export function buildMenuJson() {
  const meta = getSetting('menu-meta', {});
  const categories = listCategories().map((c) => ({
    id: c.id,
    sort: c.sort,
    ...(c.visible === false ? { visible: false } : {}),
    ...JSON.parse(db.prepare('SELECT doc FROM categories WHERE id = ?').get(c.id).doc),
  }));

  const items = listDishes().map((d) => {
    const item = {
      id: d.id,
      cat: d.cat,
      ...(d.subcat ? { subcat: d.subcat } : {}),
      sort: d.sort,
      visible: d.visible,
      price: d.price,
      ...(d.oldPrice != null ? { oldPrice: d.oldPrice } : {}),
      status: d.status,
      name: d.name ?? {},
      desc: d.desc ?? {},
      ingredients: d.ingredients ?? {},
      allergens: d.allergens ?? [],
      images: d.images ?? [],
      tags: d.tags ?? [],
    };
    for (const key of ['priceNote', 'statusNote', 'availability', 'count']) {
      if (d[key] !== null && d[key] !== undefined) item[key] = d[key];
    }
    return item;
  });

  const byCat = new Map();
  for (const item of items) {
    const k = item.cat + '/' + (item.subcat ?? '');
    byCat.set(k, (byCat.get(k) ?? 0) + 1);
  }

  return {
    schemaVersion: meta.schemaVersion ?? 1,
    updatedAt: new Date().toISOString().slice(0, 10),
    languages: ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'],
    legacyLanguages: ['ja', 'en', 'zh-CN', 'zh-TW', 'ru'],
    currency: meta.currency ?? 'JPY',
    taxIncluded: meta.taxIncluded ?? true,
    ...(meta.allYouCanDrink ? { allYouCanDrink: meta.allYouCanDrink } : {}),
    categories,
    items,
    counts: Object.fromEntries(byCat),
  };
}

export function publish({ user = null } = {}) {
  const menu = buildMenuJson();
  const written = [];
  writeJson(path.join(ROOT, 'src', 'data', 'menu.json'), menu);
  written.push('src/data/menu.json');

  for (const key of ['store', 'services', 'site']) {
    const doc = getSetting(key);
    if (!doc) continue;
    writeJson(path.join(ROOT, 'src', 'data', `${key}.json`), doc);
    written.push(`src/data/${key}.json`);
  }

  const rows = db.prepare("SELECT key, doc FROM settings WHERE key LIKE 'i18n:%'").all();
  for (const row of rows) {
    const lang = row.key.slice(5);
    writeJson(path.join(ROOT, 'src', 'i18n', `${lang}.json`), JSON.parse(row.doc));
    written.push(`src/i18n/${lang}.json`);
  }

  if (user) {
    db.prepare(
      `INSERT INTO revisions (kind, ref, user_id, user_name, at, before, after)
       VALUES ('publish', 'all', ?, ?, ?, NULL, ?)`
    ).run(String(user.role ?? user.id ?? 'admin'), String(user.name ?? user.role ?? 'admin'), new Date().toISOString(), JSON.stringify({ items: menu.items.length }));
  }

  return { items: menu.items.length, categories: menu.categories.length, written };
}

/** ビルド or デプロイフックの実行（失敗しても publish 自体は成功扱い） */
export async function triggerDeploy() {
  const hook = process.env.DEPLOY_HOOK_URL;
  if (!hook) return { triggered: false, reason: 'DEPLOY_HOOK_URL 未設定' };
  try {
    const res = await fetch(hook, { method: 'POST' });
    return { triggered: true, status: res.status };
  } catch (error) {
    return { triggered: false, reason: String(error) };
  }
}

/**
 * 書き出し → GitHub へコミット → デプロイフック
 * GitHub が未設定ならローカルに書いたまま（開発用）。
 */
export async function publishAll({ user = null } = {}) {
  const result = publish({ user });

  let github = { ok: false, skipped: 'GITHUB_TOKEN / GITHUB_REPO 未設定' };
  if (githubConfigured()) {
    try {
      github = {
        ok: true,
        ...(await commitFiles(
          ROOT,
          result.written,
          `content: 管理画面から更新 (${new Date().toISOString().slice(0, 16).replace('T', ' ')})`
        )),
      };
    } catch (error) {
      github = { ok: false, error: error.message };
    }
  }

  const deploy = await triggerDeploy();
  return { ok: true, ...result, github, deploy };
}

if (process.argv[1]?.endsWith('publish.mjs')) {
  const result = await publishAll();
  console.log('書き出し完了', result);
}
