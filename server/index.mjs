/**
 * 万葉軒 管理サーバー
 *
 *   npm run serve   → http://127.0.0.1:8080/admin/
 *
 * ・同じ Wi-Fi のスマホからは http://<PC の IP>:8080/admin/
 * ・データは server/data/app.db（SQLite）、画像は public/images/dish/
 * ・「公開」ボタンで src/data/*.json に書き出し、必要ならデプロイフックを叩く
 */
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ROOT, db, seedIfEmpty, listDishes, getDish, saveDish, deleteDish,
  listCategories, saveCategories, getSetting, setSetting, listRevisions, logRevision,
} from './db.mjs';
import { roleForPhrase, login, logout, currentUser, ROLES } from './auth.mjs';
import { translateJa, autoFillDish } from './translate.mjs';
import { renderQrPng, qrModuleInfo, CM_TO_PX } from './qr.mjs';
import { publishAll } from './publish.mjs';
import { commitFiles, githubConfigured } from './github.mjs';

const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? '0.0.0.0';

const app = Fastify({ logger: { level: 'warn' }, bodyLimit: 25 * 1024 * 1024 });

await app.register(cookie);
await app.register(multipart, { limits: { fileSize: 12 * 1024 * 1024 } });

/* ------------------------------ 初期化 ------------------------------ */

const seeded = seedIfEmpty();

/* ------------------------------ 認証 ------------------------------ */

const PUBLIC = new Set([
  'POST /api/login',
  'GET /api/health',
]);

app.addHook('onRequest', async (request, reply) => {
  const key = `${request.method} ${request.url.split('?')[0]}`;
  if (PUBLIC.has(key)) return;
  if (!request.url.startsWith('/api/')) return;

  const user = currentUser(request);
  if (!user) return reply.code(401).send({ error: 'ログインが必要です' });
  request.user = user;
});

const requireAdmin = (request, reply) => {
  if (request.user?.role !== 'admin') {
    reply.code(403).send({ error: '管理者のみ操作できます' });
    return false;
  }
  return true;
};


/* ------------------- 自动机翻（后台跑，不阻塞响应） ------------------- */

const pendingFills = new Set();

function fillMissingTranslations(dish) {
  if (!dish?.id || pendingFills.has(dish.id)) return;
  pendingFills.add(dish.id);
  autoFillDish(dish, { log: (msg) => console.warn(msg) })
    .then(({ dish: next, filled }) => {
      if (!filled.length) return;
      saveDish(dish.id, next, { role: 'admin', name: '机翻' });
      console.log(`[机翻] ${dish.id}: ${filled.join(', ')}`);
    })
    .catch((error) => console.warn('[机翻] 失败', error.message))
    .finally(() => pendingFills.delete(dish.id));
}

/* ------------------------------ API ------------------------------ */

app.get('/api/health', async () => ({ ok: true, seeded, time: new Date().toISOString() }));

app.post('/api/login', async (request, reply) => {
  const { passphrase } = request.body ?? {};
  const role = roleForPhrase(passphrase);
  if (!role) return reply.code(401).send({ error: '合言葉が違います' });
  login(reply, role);
  return { user: { role, name: ROLES[role].label, canPublish: ROLES[role].canPublish } };
});

app.post('/api/logout', async (request, reply) => {
  logout(request, reply);
  return { ok: true };
});

app.get('/api/me', async (request) => ({ user: request.user }));

/* 机翻（日语 → 目标语言，带缓存） */
app.post('/api/translate', async (request, reply) => {
  const { text, to } = request.body ?? {};
  if (!text || !to) return reply.code(400).send({ error: 'text 与 to 必填' });
  try {
    const result = await translateJa(String(text), String(to));
    return result;
  } catch (error) {
    return reply.code(502).send({ error: '机翻失败：' + error.message });
  }
});

/* 菜品 */
app.get('/api/dishes', async (request) => {
  const { cat, subcat, q, visible } = request.query ?? {};
  return {
    dishes: listDishes({
      cat, subcat, q,
      visible: visible === undefined ? undefined : visible === 'true' || visible === '1',
    }),
  };
});

app.get('/api/dishes/:id', async (request, reply) => {
  const dish = getDish(request.params.id);
  if (!dish) return reply.code(404).send({ error: 'not found' });
  return { dish };
});

app.post('/api/dishes', async (request, reply) => {
  const { id, cat } = request.body ?? {};
  if (!id || !cat) return reply.code(400).send({ error: 'id と cat は必須です' });
  if (getDish(id)) return reply.code(409).send({ error: '同じ id が既にあります' });
  const dish = saveDish(id, request.body, request.user);
  return reply.code(201).send({ dish });
});

app.patch('/api/dishes/:id', async (request, reply) => {
  if (!getDish(request.params.id)) return reply.code(404).send({ error: 'not found' });
  const dish = saveDish(request.params.id, request.body, request.user);
  fillMissingTranslations(dish);
  return { dish };
});

app.delete('/api/dishes/:id', async (request, reply) => {
  const ok = deleteDish(request.params.id, request.user);
  if (!ok) return reply.code(404).send({ error: 'not found' });
  return { ok: true };
});

/* 画像アップロード（1 枚ずつ） */
const DISH_DIR = path.join(ROOT, 'public', 'images', 'dish');
fs.mkdirSync(DISH_DIR, { recursive: true });

app.post('/api/dishes/:id/image', async (request, reply) => {
  const dish = getDish(request.params.id);
  if (!dish) return reply.code(404).send({ error: 'not found' });

  const data = await request.file();
  if (!data) return reply.code(400).send({ error: 'ファイルがありません' });

  const ext = ({
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif',
  })[data.mimetype] ?? 'jpg';

  const id = 'm_' + crypto.randomBytes(6).toString('hex');
  const filename = `${request.params.id}-${id}.${ext}`;
  const target = path.join(DISH_DIR, filename);

  await new Promise((resolve, reject) => {
    const out = fs.createWriteStream(target);
    data.file.pipe(out);
    out.on('finish', resolve);
    out.on('error', reject);
    data.file.on('error', reject);
  });

  const bytes = fs.statSync(target).size;
  const src = `/images/dish/${filename}`;
  db.prepare(
    'INSERT INTO media (id, filename, src, mime, bytes, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, filename, src, data.mimetype, bytes, new Date().toISOString(), String(request.user?.role ?? request.user?.id ?? 'admin'));

  const images = [...(dish.images ?? []), { src, width: 1600, height: 1600 }];
  const updated = saveDish(request.params.id, { ...dish, images }, request.user);

  // Render 是临时磁盘，重启就会丢图：配了 GitHub 就顺手把图片提交进仓库，
  // 这样 Cloudflare 重新构建后图片是仓库里的文件，不会消失。
  let github = null;
  if (githubConfigured()) {
    try {
      github = await commitFiles(
        ROOT,
        [`public/images/dish/${filename}`],
        `image: ${request.params.id} (${filename})`
      );
    } catch (err) {
      request.log?.error?.({ err }, 'image commit failed');
      github = { ok: false, error: String(err?.message ?? err) };
    }
  }

  return reply.code(201).send({ dish: updated, src, github });
});

app.delete('/api/dishes/:id/image/:index', async (request, reply) => {
  const dish = getDish(request.params.id);
  if (!dish) return reply.code(404).send({ error: 'not found' });
  const index = Number(request.params.index);
  const images = [...(dish.images ?? [])];
  if (!images[index]) return reply.code(404).send({ error: 'no image' });
  const [removed] = images.splice(index, 1);
  const updated = saveDish(request.params.id, { ...dish, images }, request.user);

  const file = path.join(ROOT, 'public', removed.src.replace(/^\//, ''));
  if (fs.existsSync(file)) fs.rmSync(file);
  return { dish: updated };
});

/* 分類 */
app.get('/api/categories', async () => ({ categories: listCategories() }));

app.patch('/api/categories', async (request) => {
  const { categories } = request.body ?? {};
  return { categories: saveCategories(categories ?? [], request.user) };
});

/* 店舗情報・サービス・サイト設定 */
for (const key of ['store', 'services', 'site']) {
  app.get(`/api/${key}`, async () => ({ data: getSetting(key) }));

  app.patch(`/api/${key}`, async (request) => {
    const before = getSetting(key);
    setSetting(key, request.body ?? {});
    logRevision(key, key, request.user, before, request.body ?? {});
    return { data: getSetting(key) };
  });
}

/* 翻訳ファイル */
app.get('/api/i18n', async () => {
  const rows = db.prepare("SELECT key FROM settings WHERE key LIKE 'i18n:%'").all();
  return { languages: rows.map((r) => r.key.slice(5)).sort() };
});

app.get('/api/i18n/:lang', async (request, reply) => {
  const data = getSetting(`i18n:${request.params.lang}`);
  if (!data) return reply.code(404).send({ error: 'not found' });
  return { lang: request.params.lang, data };
});

app.patch('/api/i18n/:lang', async (request) => {
  const key = `i18n:${request.params.lang}`;
  const before = getSetting(key);
  setSetting(key, request.body ?? {});
  logRevision('i18n', request.params.lang, request.user, before, request.body ?? {});
  return { ok: true };
});

/* ユーザー管理 */

/* 変更履歴 */
app.get('/api/revisions', async () => ({ revisions: listRevisions() }));

/* 公開 */
app.post('/api/publish', async (request, reply) => {
  if (!requireAdmin(request, reply)) return;
  const result = await publishAll({ user: request.user });
  return result;
});

/* ------------------------------ 静的配信 ------------------------------ */

await app.register(fastifyStatic, {
  root: path.join(ROOT, 'admin'),
  prefix: '/admin/',
  decorateReply: true,
});

const DIST = path.join(ROOT, 'dist');
if (fs.existsSync(DIST)) {
  await app.register(fastifyStatic, {
    root: DIST,
    prefix: '/',
    decorateReply: false,
    index: ['index.html'],
  });
}

/* ---------------- 二维码（印刷用） ---------------- */
app.get('/api/qr', async (request, reply) => {
  if (!request.user) return reply.code(401).send({ error: '未登录' });
  const q = request.query ?? {};
  const url = String(q.url ?? '').trim();
  const cm = Math.min(30, Math.max(3, Number(q.cm ?? 10) || 10));
  const dpi = Math.min(600, Math.max(150, Number(q.dpi ?? 300) || 300));
  if (!/^https?:\/\//i.test(url)) {
    return reply.code(400).send({ error: 'url must start with http(s)://' });
  }
  const png = await renderQrPng({ url, cm, dpi });
  const info = await qrModuleInfo(url);
  reply.header('content-type', 'image/png');
  reply.header('cache-control', 'no-store');
  reply.header('x-qr-cm', String(cm));
  reply.header('x-qr-px', String(CM_TO_PX(cm, dpi)));
  reply.header('x-qr-modules', String(info.modules));
  return reply.send(png);
});

app.get('/', async (_, reply) => reply.redirect('/admin/'));

/* ------------------------------ 起動 ------------------------------ */

await app.listen({ port: PORT, host: HOST });

const nets = Object.values((await import('node:os')).networkInterfaces())
  .flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal)
  .map((n) => `http://${n.address}:${PORT}/admin/`);

console.log(`\n  万葉軒 管理画面: http://127.0.0.1:${PORT}/admin/`);
for (const url of nets) console.log(`  スマホから（同じ Wi-Fi）: ${url}`);
console.log(`  データ: server/data/app.db  /  画像: public/images/dish/\n`);
