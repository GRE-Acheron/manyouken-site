import { inventory } from './inventory.ts';
﻿import { submit, status as releaseStatus } from './release.ts';
import QRCode from 'qrcode';
// 万葉軒 v3 · Worker（API + 静态资源）
// 约定：所有失败都返回 {ok:false, code, message, hint?}，绝不静默

export interface Env {
  DB: D1Database;
  MEMBER_TRIAL?: { ticket(): Promise<string> };
  GITHUB_BRANCH?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  BUCKET: R2Bucket;
  ASSETS: Fetcher;
  ADMIN_PASSPHRASE: string;
  STAFF_PASSPHRASE?: string;
}

const PREFIX: Record<string, string> = { set: 'lunch-set', 'tea-party': 'tea-party', staple: 'staple', dimsum: 'dimsum', dish: 'dish', dessert: 'dessert', beverage: 'drink', course: 'course' };


async function ghCommit(env: Env, files: Record<string, string>, message: string) {
  const clean = (v: any) => String(v ?? '').replace(/^\uFEFF/, '').replace(/[\s\uFEFF]+$/g, '').trim();
  const token = clean(env.GITHUB_TOKEN);
  const repo = clean(env.GITHUB_REPO);
  if (!token || !repo) {
    return { ok: false, error: 'GITHUB_NOT_CONFIGURED', hint: '在 Cloudflare 里配置 GITHUB_TOKEN 与 GITHUB_REPO' };
  }
  const branch = env.GITHUB_BRANCH || 'main';
  const base = `https://api.github.com/repos/${repo}/git`;
  const h: Record<string, string> = {
    authorization: `Bearer ${token}`,
    accept: 'application/vnd.github+json',
    'user-agent': 'manyoken-admin',
    'content-type': 'application/json',
  };
  const b64 = (str: string) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
  };
  try {
    const refRes = await fetch(`${base}/ref/heads/${branch}`, { headers: h });
    if (!refRes.ok) return { ok: false, error: `GITHUB_REF_${refRes.status}` };
    const head = (await refRes.json()) as any;
    const headSha = head.object.sha;
    const commitRes0 = await fetch(`${base}/commits/${headSha}`, { headers: h });
    if (!commitRes0.ok) return { ok:false, error:'GITHUB_BASE' };
    const headCommit = (await commitRes0.json()) as any;
    const tree: any[] = [];
    for (const [path, content] of Object.entries(files)) {
      const br = await fetch(`${base}/blobs`, {
        method: 'POST', headers: h,
        body: JSON.stringify({ content: b64(content), encoding: 'base64' }),
      });
      if (!br.ok) return { ok: false, error: `GITHUB_BLOB_${br.status}` };
      const blob = (await br.json()) as any;
      tree.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    const tr = await fetch(`${base}/trees`, {
      method: 'POST', headers: h,
      body: JSON.stringify({ base_tree: headCommit.tree.sha, tree }),
    });
    if (!tr.ok) return { ok: false, error: `GITHUB_TREE_${tr.status}` };
    const treeOut = (await tr.json()) as any;
    const cr = await fetch(`${base}/commits`, {
      method: 'POST', headers: h,
      body: JSON.stringify({ message, tree: treeOut.sha, parents: [headSha] }),
    });
    if (!cr.ok) return { ok: false, error: `GITHUB_COMMIT_${cr.status}` };
    const commit = (await cr.json()) as any;
    // 长时间停顿后若管理员已经替换任务，旧请求不能推进分支。
    const active = await env.DB.prepare("SELECT json_extract(value,'$.id') AS id FROM settings WHERE key='release.pending'").first<{id:string}>();
    if (!active || message !== 'content: '+active.id) return { ok:false, error:'RELEASE_SUPERSEDED' };
    const ur = await fetch(`${base}/refs/heads/${branch}`, {
      method: 'PATCH', headers: h, body: JSON.stringify({ sha: commit.sha }),
    }).catch(() => null);
    if (!ur || ur.status >= 500 || ur.status === 408) return { ok:false, error:'GITHUB_UNCERTAIN', commit:commit.sha };
    if (!ur.ok) return { ok: false, error: `GITHUB_REF_UPDATE_${ur.status}` };
    return { ok: true, commit: commit.sha, files: tree.length };
  } catch (e: any) {
    return { ok: false, error: 'GITHUB_NETWORK', hint: String(e?.message ?? e) };
  }
}

function safeJson(v: any) {
  if (v == null) return undefined;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
}

const LANG_CODES = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];

/** 把任意脏数据（字符串 / 缺键 / null）收敛成 9 语言 map；空值保留为空串 */
function toLangMap(value: unknown, fallback: string): Record<string, string> {
  const src = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const seed = typeof value === 'string' ? value : '';
  const ja = typeof src.ja === 'string' && (src.ja as string).trim() ? (src.ja as string) : (seed || fallback);
  const out: Record<string, string> = {};
  for (const lang of LANG_CODES) {
    const v = src[lang];
    // 任何语言缺失或为空时回落到日文，避免发布出「某语言文案丢了」的半成品（CI 会因此判定失败）
    out[lang] = typeof v === 'string' && (v as string).trim() ? (v as string) : ja;
  }
  return out;
}

/** 发布前把每道菜收敛成合法结构，保证 CI 的 validate-data.mjs 不会因为脏数据挂掉 */
function normalizeDishItem(item: any): any {
  const name = toLangMap(item.name, item.id);
  const desc = toLangMap(item.desc, '');
  const ingredients = toLangMap(item.ingredients, '');
  const images = (Array.isArray(item.images) ? item.images : [])
    .filter((img: any) => img && typeof img.src === 'string' && img.src)
    .map((img: any) => {
      const alt: Record<string, string> = {};
      for (const lang of LANG_CODES) {
        const raw = img.alt && typeof img.alt === 'object' ? img.alt[lang] : undefined;
        alt[lang] = typeof raw === 'string' && raw.trim() ? raw : (name[lang] || name.ja || item.id);
      }
      const out: any = { src: img.src, alt };
      if (img.width) out.width = img.width;
      if (img.height) out.height = img.height;
      return out;
    });
  const asStringArray = (value: unknown) =>
    Array.isArray(value) ? value.filter((x) => typeof x === 'string' && x) : [];

  return {
    ...item,
    name,
    desc,
    ingredients,
    allergens: asStringArray(item.allergens),
    tags: asStringArray(item.tags),
    images,
    price: item.price,
  };
}

/** 发布前的兜底校验：发现问题就拒绝提交，避免把坏数据推到仓库导致 CI 白挂 */
function validatePublishPayload(items: any[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    if (seen.has(it.id)) problems.push(`${it.id} 重复`);
    seen.add(it.id);
    if (!it.name.ja) problems.push(`${it.id} 缺少日文名`);
    if (!Number.isInteger(it.price) || it.price <= 0) problems.push(`${it.id} 价格不是正整数`);
    for (const img of it.images) {
      if (!img.alt.ja) problems.push(`${it.id} 图片缺少 alt`);
    }
  }
  return problems.slice(0, 12);
}

function buildMenu(categoriesIn: any[], subsIn: any[], dishesIn: any[]): string {
  const categories = categoriesIn.map((c) => ({
    id: c.id, sort: c.sort, name: JSON.parse(c.name),
    ...(c.note ? { note: safeJson(c.note) } : {}), visible: !!c.visible,
    subs: subsIn.filter((x) => x.cat === c.id)
      .map((x) => ({ id: x.id, sort: x.sort, name: JSON.parse(x.name) })),
  }));
  const items = dishesIn.map((r) => {
    const d = JSON.parse(r.doc);
    return normalizeDishItem({
      id: r.id, cat: r.cat, subcat: r.subcat || undefined, sort: r.sort,
      visible: !!r.visible, price: r.price, oldPrice: r.old_price ?? undefined,
      status: r.status, statusNote: r.status_note ?? undefined, priceNote: d.priceNote ?? undefined,
      name: d.name ?? {}, desc: d.desc ?? {}, ingredients: d.ingredients ?? {},
      allergens: d.allergens ?? [], images: d.images ?? [], tags: d.tags ?? [], filterTagIds: d.filterTagIds ?? undefined,
      count: d.count ?? undefined, availability: d.availability ?? undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  });
  return JSON.stringify({
    schemaVersion: 3,
    updatedAt: new Date().toISOString().slice(0, 10),
    languages: ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'],
    currency: 'JPY', taxIncluded: true, categories, items,
  }, null, 2) + '\n';
}

const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'] as const;
const SESSION_COOKIE = 'mnk_sess';
const SESSION_DAYS = 365;

import { ROLES, roleForPhrase, userInfo, validRole, type Role } from './roles.ts';

/* ---------- 小工具 ---------- */

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

const fail = (status: number, code: string, message: string, hint?: string) =>
  json({ ok: false, code, message, ...(hint ? { hint } : {}) }, status);

const readCookie = (req: Request, name: string): string | null => {
  const raw = req.headers.get('cookie') ?? '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      try { return decodeURIComponent(rest.join('=')); } catch { return null; }
    }
  }
  return null;
};

const randomId = (n = 32) => {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
};

export async function currentRole(req: Request, env: Env): Promise<{ role: Role; sid: string } | null> {
  const sid = readCookie(req, SESSION_COOKIE);
  if (!sid) return null;
  const row = await env.DB.prepare('SELECT role, expires_at FROM sessions WHERE id = ?').bind(sid).first<{ role: string; expires_at: string }>();
  if (!row) return null;
  if (!validRole(row.role)) return null;
  if (!(Date.parse(row.expires_at) > Date.now())) {
    await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sid).run();
    return null;
  }
  return { role: row.role, sid };
}

/* ---------- 会话 ---------- */

async function handleLogin(req: Request, env: Env): Promise<Response> {
  let body: { passphrase?: string };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'BAD_JSON', '请求体不是合法 JSON');
  }
  const role = roleForPhrase(typeof body?.passphrase==='string'?body.passphrase:'', env);
  if (!role) return fail(401, 'BAD_PASSPHRASE', '合言葉が違います', '大小文字と前後の空白は無視されます');
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(new Date().toISOString()).run();
  const sid = randomId();
  const now = new Date();
  const exp = new Date(now.getTime() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.prepare('INSERT INTO sessions (id, role, created_at, expires_at, ua) VALUES (?,?,?,?,?)')
    .bind(sid, role, now.toISOString(), exp, req.headers.get('user-agent') ?? '')
    .run();
  const cookie = `${SESSION_COOKIE}=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}; Secure`;
  const r0 = ROLES[role];
  return json(
    {
      ok: true,
      role,
      label: r0.label,
      canPublish: r0.canPublish,
      canWage: r0.canWage,
      // 兼容旧后台的 user 结构
      user: userInfo(role),
    },
    200,
    { 'set-cookie': cookie }
  );
}

async function handleLogout(req: Request, env: Env): Promise<Response> {
  const sid = readCookie(req, SESSION_COOKIE);
  if (sid) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sid).run();
  return json({ ok: true }, 200, { 'set-cookie': `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure` });
}

/* ---------- 菜品 ---------- */

type DishRow = {
  id: string; cat: string; subcat: string | null; sort: number; visible: number;
  price: number; old_price: number | null; status: string; status_note: string | null;
  doc: string; pending: number | null;
};

async function listDishes(env: Env, url: URL): Promise<Response> {
  const cat = url.searchParams.get('cat');
  const q = (url.searchParams.get('q') ?? '').trim();
  const sql = `
    SELECT p.id, COALESCE(d.cat,p.cat) AS cat,
           CASE WHEN d.id IS NULL THEN p.subcat ELSE d.subcat END AS subcat,
           COALESCE(d.sort,p.sort) AS sort, COALESCE(d.visible,p.visible) AS visible,
           COALESCE(d.price, p.price) AS price,
           CASE WHEN d.id IS NULL THEN p.old_price ELSE d.old_price END AS old_price,
           COALESCE(d.status, p.status) AS status,
           COALESCE(d.status_note, p.status_note) AS status_note,
           COALESCE(d.doc, p.doc) AS doc,
           CASE WHEN d.id IS NULL THEN 'p:' || p.updated_at ELSE 'd:' || d.updated_at END AS editVersion,
           CASE WHEN d.updated_at IS NOT NULL AND d.deleted = 0 THEN 1 ELSE 0 END AS pending
    FROM dishes_published p
    LEFT JOIN dishes_draft d ON d.id = p.id
    LEFT JOIN categories c ON c.id = COALESCE(d.cat,p.cat)
    WHERE (?1 IS NULL OR COALESCE(d.cat,p.cat) = ?1)
      AND (d.id IS NULL OR d.deleted = 0)
      AND (?2 = '' OR p.id LIKE '%' || ?2 || '%' OR COALESCE(d.doc,p.doc) LIKE '%' || ?2 || '%')
    ORDER BY COALESCE(c.sort, 999), p.sort, p.id`;
  const { results } = await env.DB.prepare(sql).bind(cat, q).all<DishRow>();
  // 新增但还没发布的菜，也要出现在列表里（带 pending 标记）
  const extraSql = `
    SELECT d.id, d.cat, d.subcat, d.sort, d.visible, d.price, d.old_price, d.status, d.status_note, d.doc, 'd:' || d.updated_at AS editVersion, 1 AS pending
    FROM dishes_draft d
    WHERE d.deleted = 0
      AND NOT EXISTS (SELECT 1 FROM dishes_published p WHERE p.id = d.id)
      AND (?1 IS NULL OR d.cat = ?1)
      AND (?2 = '' OR d.id LIKE '%' || ?2 || '%' OR d.doc LIKE '%' || ?2 || '%')
    ORDER BY d.cat, d.sort, d.id`;
  const extra = await env.DB.prepare(extraSql).bind(cat, q).all<DishRow>();
  const merged = [...(results ?? []), ...(extra.results ?? [])];
  const links = await env.DB.prepare('SELECT dish_id, tag_id FROM dish_tags').all<any>();
  const tagMap = new Map<string, string[]>();
  for (const l of links.results ?? []) {
    const a = tagMap.get(l.dish_id) ?? [];
    a.push(l.tag_id);
    tagMap.set(l.dish_id, a);
  }
  const out = merged.map((r: any) => {
    const doc = JSON.parse(r.doc ?? '{}');
    /* 顺序很重要：先 doc 后 row，保证 id/cat/price 等列不被脏 doc 覆盖 */
    return { ...doc, ...r, doc, visible: !!r.visible, pending: !!r.pending, tagIds: doc.filterTagIds ?? tagMap.get(r.id) ?? [] };
  });
  const trash = await env.DB.prepare(`SELECT id, updated_at,doc FROM dishes_draft
    WHERE deleted=1 ORDER BY updated_at DESC`).all<any>();
  const removed = (trash.results ?? []).map(r=>{
    const name = JSON.parse(r.doc).name;
    return {id:r.id,name:name?.['zh-CN'] || name?.ja || r.id,editVersion:'d:'+r.updated_at};
  });
  return json({ ok: true, items: out, dishes: out, deletedDrafts: removed.length, removed });
}

// Keep the complete draft until publication, including items that have never been live.
async function changeRemoval(req:Request, env: Env, id:string, role:Role, remove:boolean) {
  const snapshot = await readDishVersion(env,id);
  const row = snapshot.row;
  if (!row || req.headers.get('x-dish-version') !== snapshot.version ||
      Boolean(row.deleted) === remove) return draftConflict();
  const saved = await writeDraft(env,id,snapshot,row,role,remove ? 1 : 0);
  if (!saved) return fail(409,'REMOVE_CONFLICT','菜品已变化或正在发布，请刷新后重新核对');
  return json({ok:true,id,pending:true,needsPublish:true,editVersion:'d:'+saved});
}

const draftConflict = () => fail(409, 'DRAFT_CHANGED', '菜品已被更新。本次未保存，请先复制修改内容，再重新打开菜品。');

async function readDishVersion(env: Env, id: string) {
  const draft = await env.DB.prepare('SELECT * FROM dishes_draft WHERE id = ?').bind(id).first<any>();
  const row = draft ?? await env.DB.prepare('SELECT * FROM dishes_published WHERE id = ?').bind(id).first<any>();
  return { row, draft: !!draft, version: (draft ? 'd:' : 'p:') + row?.updated_at };
}

// Check the observed version inside the write, including first edit and publish races.
async function writeDraft(env: Env, id: string, snapshot: Awaited<ReturnType<typeof readDishVersion>>, next: any, role: Role, removal?: 0 | 1) {
  const previous = snapshot.row.updated_at;
  const now = new Date(Math.max(Date.now(), (Date.parse(previous) || 0) + 1)).toISOString();
  const unlocked = removal === undefined ? '' : "AND NOT EXISTS (SELECT 1 FROM settings WHERE key='release.pending')";
  const source = snapshot.draft
    ? 'EXISTS (SELECT 1 FROM dishes_draft WHERE id=? AND updated_at=? AND deleted=?)'
    : 'EXISTS (SELECT 1 FROM dishes_published WHERE id=? AND updated_at=?) AND NOT EXISTS (SELECT 1 FROM dishes_draft WHERE id=?)';
  const result = await env.DB.prepare(
    `INSERT INTO dishes_draft (id,cat,subcat,sort,visible,price,old_price,status,status_note,doc,deleted,updated_by,updated_at)
     SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ${source} ${unlocked}
     ON CONFLICT(id) DO UPDATE SET cat=excluded.cat, subcat=excluded.subcat, sort=excluded.sort, visible=excluded.visible,
       price=excluded.price, old_price=excluded.old_price, status=excluded.status, status_note=excluded.status_note,
       doc=excluded.doc, deleted=excluded.deleted, updated_by=excluded.updated_by, updated_at=excluded.updated_at`
  ).bind(id, next.cat, next.subcat, next.sort, next.visible, next.price, next.old_price, next.status, next.status_note,
    next.doc, removal ?? 0, role, now, id, previous, snapshot.draft ? (removal === 0 ? 1 : 0) : id).run();
  return result.meta.changes === 1 ? now : null;
}

async function patchDish(req: Request, env: Env, id: string, role: Role): Promise<Response> {
  const snapshot = await readDishVersion(env, id);
  const existing = snapshot.row;
  const expected = req.headers.get('x-dish-version');
  if (expected && expected !== snapshot.version) return draftConflict();
  if (existing?.deleted) return fail(409, 'DISH_REMOVED', '菜品已待删除，请刷新列表');
  if (!existing) return fail(404, 'DISH_NOT_FOUND', `菜品 ${id} 不存在`);
  let body: any;
  try {
    body = await req.json();
  } catch {
    return fail(400, 'BAD_JSON', '请求体不是合法 JSON');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'BAD_JSON', '请提交菜品资料');
  // Photos are saved separately. A stale form must not undo a replacement.
  delete body.images;
  if (body.doc && typeof body.doc === 'object') delete body.doc.images;
  const merged = {
    cat: body.cat ?? existing.cat,
    subcat: body.subcat === undefined ? existing.subcat : body.subcat,
    sort: body.sort ?? existing.sort,
    visible: body.visible === undefined ? existing.visible : body.visible ? 1 : 0,
    price: body.price ?? existing.price,
    old_price: 'oldPrice' in body ? body.oldPrice : ('old_price' in body ? body.old_price : existing.old_price),
    status: body.status ?? existing.status,
    status_note: body.status_note ?? existing.status_note,
    doc: JSON.stringify((() => {
      /* 先拿库里现有的 doc，再叠前端整包 doc（保住图片等），最后用扁平字段覆盖（前端改的就是这些） */
      const base = JSON.parse(existing.doc ?? '{}');
      if (body.doc && typeof body.doc === 'object') Object.assign(base, body.doc);
      for (const key of ['name', 'desc', 'ingredients', 'allergens', 'tags', 'filterTagIds', 'count', 'availability', 'priceNote', 'statusNote', 'badges']) {
        if (body[key] !== undefined) base[key] = body[key];
      }
      // 防止把数组/对象写进文案字段（前端曾因此出现 [object Object]）
      for (const field of ['name', 'desc', 'ingredients']) {
        if (!base[field] || typeof base[field] !== 'object' || Array.isArray(base[field])) continue;
        const cleaned: Record<string, string> = {};
        for (const [lang, value] of Object.entries(base[field])) {
          if (Array.isArray(value)) cleaned[lang] = value.map((v: any) => String(v)).join('、');
          else if (typeof value === 'string') cleaned[lang] = value;
          else if (value && typeof value === 'object') cleaned[lang] = Object.values(value as any).map((v) => String(v)).join(' / ');
        }
        base[field] = cleaned;
      }
      return base;
    })()),
  };
  if (!Number.isInteger(merged.price) || merged.price <= 0) return fail(422, 'PRICE_INVALID', '价格必须是正整数（日元）');
  const now = await writeDraft(env, id, snapshot, merged, role);
  if (!now) return draftConflict();
  await env.DB.prepare('INSERT INTO revisions (id,at,by_role,action,entity,entity_id,diff) VALUES (?,?,?,?,?,?,?)')
    .bind(randomId(16), now, role, 'draft.save', 'dish', id, JSON.stringify(body)).run();
  return json({ ok: true, id, pending: true, savedAt: now });
}


/* ---------- 图片：直接提交到 GitHub 的 public/images/dish ---------- */

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(bin);
}

function ghEnv(env: Env) {
  const clean = (v: any) => String(v ?? '').replace(/^\uFEFF/, '').replace(/[\s\uFEFF]+$/g, '').trim();
  return { token: clean(env.GITHUB_TOKEN), repo: clean(env.GITHUB_REPO), branch: 'main' };
}

async function ghPutFile(env: Env, filePath: string, bytes: Uint8Array, message: string) {
  const { token, repo } = ghEnv(env);
  if (!token || !repo) return { ok: false, error: 'GITHUB_NOT_CONFIGURED', hint: '在 Cloudflare 里配置 GITHUB_TOKEN 与 GITHUB_REPO' };
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/${filePath}`, {
      method: 'PUT',
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'content-type': 'application/json', 'user-agent': 'manyoken-worker' },
      body: JSON.stringify({ message, content: toBase64(bytes), branch: 'main' }),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) {
      return {
        ok: false,
        error: r.status === 401 ? 'GITHUB_401' : r.status === 403 ? 'GITHUB_403' : r.status === 409 ? 'GITHUB_CONFLICT' : 'GITHUB_PUT_FAILED',
        hint: `${r.status} ${j?.message ?? ''}`.trim(),
      };
    }
    return { ok: true, commit: j?.commit?.sha, path: filePath };
  } catch (e: any) {
    return { ok: false, error: 'GITHUB_THROW', hint: String(e?.message ?? e) };
  }
}

/** 把 doc 写进草稿表（不动价格等列，只合并 doc） */



/* ---------- 二维码（PNG，300dpi，按厘米出图） ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

const crc32 = (buf: Uint8Array): number => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const pngChunk = (type: string, data: Uint8Array): Uint8Array => {
  const typeBytes = new TextEncoder().encode(type);
  const body = new Uint8Array(typeBytes.length + data.length);
  body.set(typeBytes, 0);
  body.set(data, typeBytes.length);
  const crc = crc32(body);
  const out = new Uint8Array(4 + body.length + 4);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set(body, 4);
  dv.setUint32(4 + body.length, crc);
  return out;
};

async function grayscalePng(width: number, height: number, pixels: Uint8Array): Promise<Uint8Array> {
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0;
    raw.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }
  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  void writer.write(raw);
  void writer.close();
  const idat = new Uint8Array(await new Response(cs.readable).arrayBuffer());

  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width);
  dv.setUint32(4, height);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 0;   // grayscale
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const total = parts.reduce((n, x) => n + x.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const part of parts) { out.set(part, off); off += part.length; }
  return out;
}

async function handleQr(url: URL): Promise<Response> {
  const target = (url.searchParams.get('url') ?? '').trim();
  const cm = Number(url.searchParams.get('cm') ?? 10);
  if (!/^https?:\/\//i.test(target)) return fail(400, 'BAD_URL', '请填写完整网址（https://…）');
  if (!Number.isFinite(cm) || cm < 2 || cm > 40) return fail(400, 'BAD_SIZE', '尺寸需在 2–40cm 之间');

  const qr = QRCode.create(target, { errorCorrectionLevel: 'M' });
  const modules = qr.modules.size;
  const quiet = 4;
  const px = Math.round((cm / 2.54) * 300);          // 300dpi
  const scale = Math.max(1, Math.floor(px / (modules + quiet * 2)));
  const size = scale * (modules + quiet * 2);
  const pixels = new Uint8Array(size * size).fill(255);
  for (let my = 0; my < modules; my++) {
    for (let mx = 0; mx < modules; mx++) {
      if (!qr.modules.get(my, mx)) continue;
      const x0 = (mx + quiet) * scale;
      const y0 = (my + quiet) * scale;
      for (let y = 0; y < scale; y++) pixels.fill(0, (y0 + y) * size + x0, (y0 + y) * size + x0 + scale);
    }
  }
  const png = await grayscalePng(size, size, pixels);
  return new Response(png, {
    headers: {
      'content-type': 'image/png',
      'content-disposition': `inline; filename="qr-${Math.round(cm)}cm.png"`,
      'cache-control': 'no-store',
    },
  });
}

/* ---------- 入口 ---------- */

async function saveSetting(env:Env,key:string,previous:string|undefined,value:unknown,
  role:Role,action:string,entity:string,diff:unknown) {
  const revision=randomId(16);
  const encoded=JSON.stringify(value);
  const [saved]=await env.DB.batch([
    env.DB.prepare(`INSERT INTO revisions (id,at,by_role,action,entity,diff)
      SELECT ?,?,?,?,?,? WHERE (SELECT value FROM settings WHERE key=?) IS ? RETURNING id`)
      .bind(revision,new Date().toISOString(),role,action,entity,JSON.stringify(diff),key,previous??null),
    env.DB.prepare(`INSERT INTO settings(key,value) SELECT ?,? WHERE EXISTS(SELECT 1 FROM revisions WHERE id=?)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value`).bind(key,encoded,revision)
  ]);
  return !!saved.results.length;
}

function validAuditDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const stamp = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === date;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return await handle(req, env);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const url0 = new URL(req.url);
      if (url0.pathname.startsWith('/api/')) {
        return json({ ok: false, code: 'WORKER_EXCEPTION', error: message, message }, 500);
      }
      return new Response(`Internal error: ${message}`, { status: 500 });
    }
  },
};

async function handle(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;

    if (!path.startsWith('/api/')) {
      const internal = ['/guide','/assets'].find(root=>path===root || path.startsWith(root+'/'));
      if (internal) {
        const who = await currentRole(req, env);
        if (!who) {
          return Response.redirect(`${url.origin}/admin/?next=${internal}/`, 302);
        }
      }
      // 目录路径自己补 index.html（assets.html_handling 设为 none，避免 301 循环）
      if (internal && path===internal) return Response.redirect(url.origin+internal+'/',302);
      if (path === '/admin') return Response.redirect(`${url.origin}/admin/`, 301);
      // 页面 HTML 一律绕过边缘缓存：后台随时改内容，缓存会把旧页面钉住
      if (path.endsWith('/') || path.endsWith('.html')) {
        const target = new URL(path.endsWith('/') ? path + 'index.html' : path, url.origin);
        target.searchParams.set('v', String(Date.now()));
        const r = await env.ASSETS.fetch(new Request(target.toString(), req));
        if (r.status !== 404) {
          const out = new Response(r.body, r);
          out.headers.set('cache-control', 'no-store, must-revalidate');
          out.headers.delete('etag');
          out.headers.delete('last-modified');
          return out;
        }
      }
      const asset = await env.ASSETS.fetch(req);
      // 后台前端不进边缘缓存：否则新部署的 app.js 会被旧缓存顶住，
      // 页面报 bindPublish is not defined 之类「代码明明在却找不到」的怪错
      if (internal || path.startsWith('/admin/')) {
        const fresh = new Response(asset.body, asset);
        fresh.headers.set('cache-control', 'no-store, must-revalidate');
        fresh.headers.delete('etag');
        fresh.headers.delete('last-modified');
        return fresh;
      }
      // 后台上传的照片先进 GitHub，构建没跟上时从 raw 兜底，避免裂图
      if (asset.status === 404 && path.startsWith('/images/dish/')) {
        try {
          const { repo } = ghEnv(env);
          if (repo) {
            const raw = await fetch(`https://raw.githubusercontent.com/${repo}/main/public${path}`, { cf: { cacheTtl: 300 } } as any);
            if (raw.ok) {
              return new Response(raw.body, {
                headers: {
                  'content-type': raw.headers.get('content-type') ?? 'image/jpeg',
                  'cache-control': 'public, max-age=300',
                },
              });
            }
          }
        } catch { /* 忽略，返回原 404 */ }
      }
      return asset;
    }

    if (path === '/api/qr' && method === 'GET') return handleQr(url);
    if (path === '/api/health') {
      const counts = await env.DB.prepare(
        `SELECT (SELECT COUNT(*) FROM dishes_published) AS dishes,
                (SELECT COUNT(*) FROM categories) AS cats,
                (SELECT COUNT(*) FROM tags) AS tags,
                (SELECT COUNT(*) FROM dishes_draft) AS drafts,
                (SELECT COUNT(*) FROM dishes_draft WHERE deleted = 1) AS deletedDrafts`
      ).first();
      return json({ ok: true, version: 'v3', ...counts });
    }

    if (path === '/api/public/tags' && method === 'GET') {
      const groups = await env.DB.prepare(
        `SELECT id, sort, title, purpose, multi FROM tag_groups WHERE visible = 1 ORDER BY sort, id`
      ).all<any>();
      const tags = await env.DB.prepare(
        `SELECT id, group_id, kind, name FROM tags ORDER BY group_id, id`
      ).all<any>();
      const list = (groups.results ?? []).map((g: any) => ({
        id: g.id,
        purpose: g.purpose ?? 'filter',
        multi: !!g.multi,
        title: safeJson(g.title),
        tags: (tags.results ?? [])
          .filter((t: any) => t.group_id === g.id)
          .map((t: any) => ({ id: t.id, kind: t.kind ?? 'choose', name: safeJson(t.name) })),
      }));
      return json({ ok: true, groups: list }, 200, { 'cache-control': 'public, max-age=60' });
    }

    if (path === '/api/public/menu' && method === 'GET') {
      // 店长关闭页面后，第一次菜单读取也能完成已验证的任务。
      // A Worker rollback does not restore D1. Never overlay a different release on static prices.
      const fallback = () => json({ ok: false, code: 'MENU_SYNC_PENDING' }, 503, { 'retry-after': '15' });
      let releaseId:string|null=null;
      try {
        const state = await releaseStatus(env, url.origin);
        releaseId=state.published?.id??null;
        if (state.pending && !state.deployed?.sha) return fallback();
        if (state.published?.id && state.deployed?.releaseId !== state.published.id) return fallback();
        if (state.deployed?.releaseId && !state.published?.id) return fallback();
        if (state.published?.id && !state.deployed?.sha) return fallback();
      } catch {
        console.error('Menu sync failed; keeping static page');
        return fallback();
      }
      const lang = (url.searchParams.get('lang') ?? 'ja').toLowerCase();
      // Keep the price list, tags and publication identity on the same D1 snapshot.
      const [rows,links,version]=await env.DB.batch<any>([
        env.DB.prepare('SELECT id, price, old_price, status, status_note, doc FROM dishes_published WHERE visible = 1'),
        env.DB.prepare('SELECT dish_id, tag_id FROM dish_tags'),
        env.DB.prepare("SELECT json_extract(value,'$.id') AS id FROM settings WHERE key='last_published'")
      ]);
      if ((version.results[0]?.id??null)!==releaseId) return fallback();
      const tagMap = new Map<string, string[]>();
      for (const row of links.results ?? []) {
        const key = (row as any).dish_id;
        const arr = tagMap.get(key) ?? [];
        arr.push((row as any).tag_id);
        tagMap.set(key, arr);
      }
      const STATUS_LABEL: Record<string, Record<string, string>> = {
        sold_out: { ja: '本日完売', en: 'Sold out', 'zh-cn': '今日售罄', 'zh-tw': '今日售罄', ko: '오늘 매진', de: 'Heute ausverkauft', fr: "Épuisé aujourd'hui", es: 'Agotado hoy', ru: 'Продано сегодня' },
        off_hours: { ja: '提供時間外', en: 'Outside hours', 'zh-cn': '非供应时段', 'zh-tw': '非供應時段', ko: '제공 시간 외', de: 'Außerhalb der Zeiten', fr: 'Hors horaires', es: 'Fuera de horario', ru: 'Вне часов' },
      };
      // 语言键大小写不一致（zh-CN vs zh-cn），统一按小写匹配，避免简中/繁中被回落成英文
      const pick = (obj: any) => {
        if (!obj) return '';
        if (typeof obj === 'string') return obj;
        const low: Record<string, any> = {};
        for (const key of Object.keys(obj)) low[key.toLowerCase()] = obj[key];
        const order = [lang, 'zh-cn', 'zh-tw', 'ja', 'en'];
        for (const key of order) {
          const v = low[key];
          if (typeof v === 'string' && v.trim()) return v;
        }
        return '';
      };
      const items = (rows.results ?? []).map((r: any) => {
        const doc = JSON.parse(r.doc ?? '{}');
        const label = r.status && r.status !== 'available' ? STATUS_LABEL[r.status]?.[lang] ?? STATUS_LABEL[r.status]?.ja ?? '' : '';
        return {
          id: r.id,
          price: r.price,
          oldPrice: r.old_price,
          status: r.status,
          statusLabel: label,
          name: pick(doc.name),
          desc: pick(doc.desc),
          count: (() => { const c = doc.count; if (!c) return null; if (typeof c === 'string') return c; if (typeof c === 'object') { const v = c[lang] ?? c['zh-cn'] ?? c.en ?? c.ja; return typeof v === 'string' ? v : null; } return null; })(),
          countText: pick(doc.count),
          src: doc.images?.[0]?.src ?? null,
          tags: doc.tags ?? [],
          tagIds: tagMap.get(r.id) ?? [],
        };
      });
      return json({ ok: true, lang, items, releaseId });
    }

    if (path === '/api/login' && method === 'POST') return handleLogin(req, env);
    if (path === '/api/logout' && method === 'POST') return handleLogout(req, env);

    const auth = await currentRole(req, env);
    if (!auth) return fail(401, 'UNAUTHENTICATED', '请先登录');

    if (path === '/api/member-trial' && method === 'POST') {
      if (auth.role !== 'manager' || req.headers.get('origin') !== url.origin)
        return fail(403, 'FORBIDDEN', '请从后台进入会员收银');
      try {
        const ticket = await env.MEMBER_TRIAL?.ticket();
        if (!ticket || !/^[a-f0-9]{64}$/.test(ticket)) throw Error();
        return json({ok:true,ticket});
      } catch {
        return new Response('会员试用暂时无法连接，请返回后台重试。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
      }
    }
    if (path === '/api/me') {
      return json({ ok: true, role: auth.role, ...ROLES[auth.role], user: userInfo(auth.role) });
    }
    if (path === '/api/dishes' && method === 'POST') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以新增');
      const body: any = await req.json().catch(() => ({}));
      const prefix = PREFIX[body.cat] || 'new';
      const ids = await env.DB.prepare(
        `SELECT id FROM dishes_published WHERE id GLOB ?1 UNION SELECT id FROM dishes_draft WHERE id GLOB ?1`
      ).bind(`${prefix}-*`).all<{ id: string }>();
      let max = 0;
      for (const r of ids.results ?? []) {
        const n = parseInt(String(r.id).split('-').pop() ?? '0', 10);
        if (!Number.isNaN(n) && n > max) max = n;
      }
      const price = Number(body.price ?? 0);
      if (!Number.isInteger(price) || price <= 0) return fail(422, 'PRICE_INVALID', '价格必须是正整数（日元），先填个价再保存');
      const id = `${prefix}-${String(max + 1).padStart(3, '0')}`;
      const now = new Date().toISOString();
      const doc: any = { ...(body.doc ?? { name: typeof body.name === 'object' ? body.name : { ja: body.name ?? '新しい料理' }, desc: {}, ingredients: {}, allergens: [], images: [], tags: [] }) };
      /* 客户端会把编辑态整包塞进 doc（含 id:'' 与 isNew），必须清掉，
         否则它会盖住数据库里的真实 id，导致列表点不开、删不掉、传不了图 */
      delete doc.id;
      delete doc.isNew;
      delete doc.pending;
      delete doc.doc;
      delete doc.draftDoc;
      const insert = env.DB.prepare(
        `INSERT INTO dishes_draft (id,cat,subcat,sort,visible,price,old_price,status,status_note,doc,deleted,updated_by,updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,0,?,?)`
      ).bind(id, body.cat, body.subcat ?? null, body.sort ?? doc.sort ?? 900,
        (body.visible ?? doc.visible ?? true) ? 1 : 0, price, body.oldPrice ?? doc.oldPrice ?? null,
        body.status ?? doc.status ?? 'available', body.statusNote ?? doc.statusNote ?? null,
        JSON.stringify(doc), auth.role, now);
      const key = req.headers.get('x-create-id');
      if (!key) await insert.run();
      else {
        if (!/^[a-zA-Z0-9-]{16,64}$/.test(key)) return fail(400,'BAD_KEY','新增标识无效');
        // Keep the receipt and the draft atomic even when the response never reaches the phone.
        const receipt = 'dish-create:' + key;
        const signature = JSON.stringify(body);
        const prior = async () => {
          const hit = await env.DB.prepare("SELECT entity_id,diff FROM revisions WHERE id=? AND action='dish.create'")
            .bind(receipt).first<any>();
          if (!hit) return null;
          if (hit.diff !== signature) return fail(409,'CREATE_CHANGED','上次新增已保存，当前改动未提交。请从菜品列表打开原草稿继续编辑。');
          return json({ok:true,id:hit.entity_id,replayed:true});
        };
        const existing = await prior();
        if (existing) return existing;
        try {
          await env.DB.batch([
            env.DB.prepare("INSERT INTO revisions(id,at,by_role,action,entity,entity_id,diff) VALUES(?,?,?,'dish.create','dish',?,?)")
              .bind(receipt,now,auth.role,id,signature),
            insert
          ]);
        } catch (error) {
          const replay = await prior();
          if (replay) return replay;
          if (String(error).includes('UNIQUE constraint failed')) return fail(409,'CREATE_BUSY','另一台设备刚新增了菜品，请重新保存');
          throw error;
        }
      }
      return json({ ok: true, id });
    }
    if (path === '/api/dishes' && method === 'GET') return listDishes(env, url);
    /* ---------------- 排班 ---------------- */
    if (path === '/api/staff' && method === 'GET') {
      const rows = await env.DB.prepare('SELECT id, name, name_kana, role, hourly_wage, active FROM staff ORDER BY active DESC, name').all<any>();
      const visible = (rows.results ?? []).map((r: any) => (
        ROLES[auth.role]?.canWage ? r : { ...r, hourly_wage: null }
      ));
      return json({ ok: true, items: visible, canWage: !!ROLES[auth.role]?.canWage });
    }

    if (path === '/api/staff' && method === 'POST') {
      if (!ROLES[auth.role]?.canWage) return fail(403, 'FORBIDDEN_MANAGER', '仅店长可加员工');
      const body = (await req.json().catch(() => ({}))) as any;
      const name = String(body.name ?? '').trim();
      if (!name) return fail(400, 'NAME_REQUIRED', '请填姓名');
      const id = 'st-' + crypto.randomUUID().slice(0, 8);
      await env.DB.prepare(
        "INSERT INTO staff (id, name, name_kana, role, hourly_wage, active, joined_at) VALUES (?,?,?,?,?,1,date('now'))"
      ).bind(id, name, body.nameKana ?? null, body.role === 'manager' ? 'manager' : 'staff', Number(body.hourlyWage ?? 1200)).run();
      return json({ ok: true, id });
    }

    if (path === '/api/shifts' && method === 'GET') {
      const ym = url.searchParams.get('ym') ?? new Date().toISOString().slice(0, 7);
      const rows = await env.DB.prepare(
        'SELECT id, staff_id, date, start, end, break_min, actual_min, status, note FROM shifts WHERE date LIKE ? ORDER BY date, start'
      ).bind(ym + '%').all<any>();
      return json({ ok: true, ym, items: rows.results ?? [] });
    }

    if (path === '/api/shifts' && method === 'POST') {
      if (auth.role !== 'manager') return fail(403, 'FORBIDDEN_MANAGER', '仅店长可排班');
      const body = (await req.json().catch(() => ({}))) as any;
      const { staffId, date, start, end } = body;
      if (!staffId || !date || !start || !end) return fail(400, 'SHIFT_FIELDS', '员工、日期、起止时间都要填');
      const id = 'sh-' + crypto.randomUUID().slice(0, 8);
      await env.DB.prepare(
        "INSERT INTO shifts (id, staff_id, date, start, end, break_min, actual_min, status, note) VALUES (?,?,?,?,?,?,NULL,'scheduled',?)"
      ).bind(id, staffId, date, start, end, Number(body.breakMin ?? 0), body.note ?? null).run();
      return json({ ok: true, id });
    }

    const sh = path.match(/^\/api\/shifts\/([\w-]+)$/);
    if (sh) {
      if (auth.role !== 'manager') return fail(403, 'FORBIDDEN_MANAGER', '仅店长可改排班');
      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM shifts WHERE id = ?').bind(sh[1]).run();
        return json({ ok: true, deleted: sh[1] });
      }
      if (method === 'PATCH') {
        const body = (await req.json().catch(() => ({}))) as any;
        await env.DB.prepare(
          'UPDATE shifts SET start = COALESCE(?, start), end = COALESCE(?, end), break_min = COALESCE(?, break_min), actual_min = COALESCE(?, actual_min), status = COALESCE(?, status), note = COALESCE(?, note) WHERE id = ?'
        ).bind(body.start ?? null, body.end ?? null, body.breakMin ?? null, body.actualMin ?? null, body.status ?? null, body.note ?? null, sh[1]).run();
        return json({ ok: true, id: sh[1] });
      }
    }

    /* ---------------- 工薪（时薪仅店长） ---------------- */
    if (path === '/api/payroll' && method === 'GET') {
      if (!ROLES[auth.role]?.canWage) return fail(403, 'FORBIDDEN_WAGE', '时薪与工资仅店长可看');
      const ym = url.searchParams.get('ym') ?? new Date().toISOString().slice(0, 7);
      const staff = await env.DB.prepare('SELECT id, name, hourly_wage, active FROM staff WHERE active = 1 ORDER BY name').all<any>();
      const shifts = await env.DB.prepare('SELECT staff_id, start, end, break_min, actual_min, status FROM shifts WHERE date LIKE ?').bind(ym + '%').all<any>();
      const lines = await env.DB.prepare('SELECT * FROM payroll_lines WHERE ym = ?').bind(ym).all<any>();
      const toMin = (a: string, b: string) => {
        const [h1, m1] = a.split(':').map(Number);
        const [h2, m2] = b.split(':').map(Number);
        return Math.max(0, (h2 * 60 + m2) - (h1 * 60 + m1));
      };
      const out = (staff.results ?? []).map((p: any) => {
        const mine = (shifts.results ?? []).filter((x: any) => x.staff_id === p.id);
        let normal = 0, work = 0, leave = 0, overtime = 0;
        for (const x of mine) {
          const planned = Math.max(0, toMin(x.start, x.end) - (x.break_min ?? 0));
          normal += planned;
          if (x.status === 'leave' || x.status === 'absent') leave += planned;
          else if (x.actual_min != null) {
            work += x.actual_min;
            if (x.actual_min > planned) overtime += x.actual_min - planned;
          } else work += planned;
        }
        const saved = (lines.results ?? []).find((l: any) => l.staff_id === p.id);
        const hourly = saved?.hourly_wage || p.hourly_wage || 1200;
        const gross = Math.round(((work + overtime) / 60) * hourly / 10) * 10;
        const adjust = saved?.adjust ?? 0;
        return {
          staffId: p.id, name: p.name, hourlyWage: hourly,
          normalMin: normal, workMin: work, leaveMin: leave, overtimeMin: overtime,
          gross, adjust, net: gross + adjust, saved: !!saved,
        };
      });
      return json({ ok: true, ym, lines: out });
    }

    if (path === '/api/payroll' && method === 'POST') {
      if (!ROLES[auth.role]?.canWage) return fail(403, 'FORBIDDEN_WAGE', '仅店长可结算');
      const body = (await req.json().catch(() => ({}))) as any;
      const ym = String(body.ym ?? '');
      if (!/^\d{4}-\d{2}$/.test(ym)) return fail(400, 'BAD_YM', '月份格式应为 2026-12');
      const rows = Array.isArray(body.lines) ? body.lines : [];
      for (const l of rows) {
        await env.DB.prepare(
          "INSERT INTO payroll_lines (id, ym, staff_id, normal_min, work_min, leave_min, overtime_min, hourly_wage, gross, adjust, net, computed_at) " +
          "VALUES (?,?,?,?,?,?,?,?,?,?,?,datetime('now')) " +
          "ON CONFLICT(id) DO UPDATE SET normal_min=excluded.normal_min, work_min=excluded.work_min, leave_min=excluded.leave_min, " +
          "overtime_min=excluded.overtime_min, hourly_wage=excluded.hourly_wage, gross=excluded.gross, adjust=excluded.adjust, net=excluded.net, computed_at=datetime('now')"
        ).bind(
          `${ym}-${l.staffId}`, ym, l.staffId, l.normalMin ?? 0, l.workMin ?? 0, l.leaveMin ?? 0,
          l.overtimeMin ?? 0, l.hourlyWage ?? 0, l.gross ?? 0, l.adjust ?? 0, l.net ?? 0
        ).run();
      }
      return json({ ok: true, ym, saved: rows.length });
    }

    /* ---------------- 记名会员 ---------------- */
    if (path === '/api/members' && method === 'GET') {
      const rows = await env.DB.prepare(
        'SELECT id, name, name_kana, phone, note, tags, visit_count, last_visit, created_at FROM members ORDER BY COALESCE(last_visit, created_at) DESC'
      ).all<any>();
      return json({ ok: true, items: rows.results ?? [] });
    }

    if (path === '/api/members' && method === 'POST') {
      if (auth.role !== 'manager') return fail(403, 'FORBIDDEN_MANAGER', '仅店长可登记会员');
      const body = (await req.json().catch(() => ({}))) as any;
      const name = String(body.name ?? '').trim();
      if (!name) return fail(400, 'NAME_REQUIRED', '请填姓名');
      const id = 'm-' + crypto.randomUUID().slice(0, 8);
      await env.DB.prepare(
        "INSERT INTO members (id, name, name_kana, phone, note, tags, visit_count, last_visit, created_at, created_by) VALUES (?,?,?,?,?,?,0,NULL,datetime('now'),?)"
      ).bind(id, name, body.nameKana ?? null, body.phone ?? null, body.note ?? null, body.tags ?? null, auth.role).run();
      return json({ ok: true, id });
    }

    const mb = path.match(/^\/api\/members\/([\w-]+)$/);
    if (mb && method === 'PATCH') {
      if (auth.role !== 'manager') return fail(403, 'FORBIDDEN_MANAGER', '仅店长可改会员');
      const body = (await req.json().catch(() => ({}))) as any;
      const cur = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(mb[1]).first<any>();
      if (!cur) return fail(404, 'NOT_FOUND', '会员不存在');
      const bump = body.visit ? 1 : 0;
      await env.DB.prepare(
        "UPDATE members SET name=?, name_kana=?, phone=?, note=?, tags=?, visit_count=visit_count+?, last_visit=CASE WHEN ?=1 THEN date('now') ELSE last_visit END WHERE id=?"
      ).bind(
        body.name ?? cur.name,
        body.nameKana ?? cur.name_kana,
        body.phone ?? cur.phone,
        body.note ?? cur.note,
        body.tags ?? cur.tags,
        bump, bump, mb[1]
      ).run();
      return json({ ok: true, id: mb[1] });
    }

    /* ---------------- 员工手册 ---------------- */
    if (path === '/api/handbook' && method === 'GET') {
      const rows = await env.DB.prepare(
        'SELECT id, sort, parent_id, title, body, visible, updated_at FROM handbook WHERE visible = 1 ORDER BY sort, id'
      ).all<any>();
      const media = await env.DB.prepare('SELECT id, handbook_id, r2_key, mime FROM handbook_media').all<any>();
      const items = (rows.results ?? []).map((r: any) => ({
        ...r,
        media: (media.results ?? []).filter((m: any) => m.handbook_id === r.id),
      }));
      return json({ ok: true, items });
    }

    const hb = path.match(/^\/api\/handbook\/([\w-]+)$/);
    if (hb && method === 'PATCH') {
      if (auth.role !== 'manager') return fail(403, 'FORBIDDEN_MANAGER', '仅店长可编辑手册');
      const body = (await req.json().catch(() => ({}))) as any;
      const cur = await env.DB.prepare('SELECT * FROM handbook WHERE id = ?').bind(hb[1]).first<any>();
      if (!cur) return fail(404, 'NOT_FOUND', '手册条目不存在');
      const title = body.title ?? cur.title;
      const text = body.body ?? cur.body;
      const visible = body.visible === undefined ? cur.visible : body.visible ? 1 : 0;
      const sort = body.sort ?? cur.sort;
      await env.DB.prepare(
        "UPDATE handbook SET title = ?, body = ?, visible = ?, sort = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(title, text, visible, sort, auth.role, hb[1]).run();
      await env.DB.prepare('INSERT INTO revisions (id,at,by_role,action,entity,entity_id,diff) VALUES (?,datetime(\'now\'),?,?,?,?,?)')
        .bind(crypto.randomUUID(), auth.role, 'handbook.update', 'handbook', hb[1], JSON.stringify({ title, visible }))
        .run();
      return json({ ok: true, item: { ...cur, title, body: text, visible, sort } });
    }

    /* ---------------- 日程本 ---------------- */
    // ---- 日历事件（一次性 / 每天 / 每周 / 每月）----
    if (path==='/api/events' && method==='GET') {
      const from=url.searchParams.get('from')??'0001-01-01';
      const to=url.searchParams.get('to')??'9999-12-31';
      if (!validAuditDate(from)||!validAuditDate(to)||to<from)
        return fail(422,'EVENT_RANGE','请检查日历日期范围');
      const rows=await env.DB.prepare(`SELECT * FROM schedule_events WHERE status='active'
        AND start_date<=? AND (CASE WHEN recurrence='once' THEN start_date>=?
          ELSE COALESCE(end_date,'')='' OR end_date>=? END) ORDER BY start_date,id`)
        .bind(to,from,from).all();
      return json({ok:true,items:rows.results??[]});
    }

    const eventRoute=path.match(/^\/api\/events\/([\w-]+)$/);
    if ((path==='/api/events' && method==='POST') || (eventRoute && ['PATCH','DELETE'].includes(method))) {
      const b=await req.json().catch(()=>null) as any;
      const stale=()=>fail(409,'EVENT_CHANGED','日程已变更或删除，请重新打开日历核对');
      const columns=['title','note','start_date','end_date','recurrence','weekday','monthday'];
      const where="id=? AND status='active' AND "+columns.map(k=>k+' IS ?').join(' AND ');
      if (eventRoute && (!b?.base || b.base.id!==eventRoute[1])) return stale();
      const match=eventRoute?[eventRoute[1],...columns.map(k=>b.base[k]??null)]:[];
      if (method==='DELETE') {
        const deleted=await env.DB.prepare(`UPDATE schedule_events SET status='deleted' WHERE ${where} RETURNING id`)
          .bind(...match).first();
        return deleted?json({ok:true}):stale();
      }
      const title=typeof b?.title==='string'?b.title.trim():'';
      const start=b?.start_date, end=b?.end_date??'', recurrence=b?.recurrence??'once';
      if (!title||!validAuditDate(start)||typeof end!=='string'||(end&&(!validAuditDate(end)||end<start))||
          !['once','daily','weekly','monthly'].includes(recurrence))
        return fail(422,'EVENT_INVALID','请检查标题、起止日期和重复方式');
      const values=[title,String(b.note??''),start,end,recurrence,
        recurrence==='weekly'?new Date(start).getUTCDay():-1,recurrence==='monthly'?Number(start.slice(8)):0];
      if (eventRoute) {
        const updated=await env.DB.prepare(`UPDATE schedule_events SET ${columns.map(k=>k+'=?').join(',')}
          WHERE ${where} RETURNING id`).bind(...values,...match).first();
        return updated?json({ok:true}):stale();
      }
      const id='evt-'+(typeof b.key==='string' && /^[a-f0-9-]{36}$/.test(b.key)?b.key:randomId(12));
      const inserted=await env.DB.prepare(`INSERT INTO schedule_events(id,${columns.join(',')},status,created_at)
        VALUES (?,?,?,?,?,?,?,?,'active',?) ON CONFLICT(id) DO NOTHING RETURNING id`)
        .bind(id,...values,new Date().toISOString()).first();
      if (!inserted && !await env.DB.prepare('SELECT id FROM schedule_events WHERE '+where).bind(id,...values).first()) return stale();
      return json({ok:true,id});
    }

    if (path === '/api/schedule' && method === 'GET') {
      const from = url.searchParams.get('from') ?? new Date().toISOString().slice(0, 10);
      const tpl = await env.DB.prepare(
        'SELECT id, sort, title, icon, default_time FROM schedule_templates WHERE active = 1 ORDER BY sort'
      ).all<any>();
      const rows = await env.DB.prepare(
        'SELECT id, date, template_id, title, note, done, done_by, done_at FROM schedules WHERE date >= ? ORDER BY date, title'
      ).bind(from).all<any>();
      const existing = new Set((rows.results ?? []).map((r: any) => r.date + '|' + r.template_id));
      // 店长默认看未来 14 天，缺的按模板补齐
      if (auth.role === 'manager') {
        const days: string[] = [];
        const base = new Date(from + 'T00:00:00Z');
        for (let i = 0; i < 14; i += 1) {
          const d = new Date(base.getTime() + i * 86400000);
          days.push(d.toISOString().slice(0, 10));
        }
        for (const date of days) {
          for (const t of tpl.results ?? []) {
            if (existing.has(date + '|' + t.id)) continue;
            await env.DB.prepare(
              "INSERT OR IGNORE INTO schedules (id, date, template_id, title, note, done, created_at) VALUES (?, ?, ?, ?, NULL, 0, datetime('now'))"
            ).bind(`${date}-${t.id}`, date, t.id, t.title).run();
            existing.add(date + '|' + t.id);
          }
        }
      }
      const all = await env.DB.prepare(
        'SELECT id, date, template_id, title, note, done, done_by, done_at FROM schedules WHERE date >= ? ORDER BY date, title'
      ).bind(from).all<any>();
      return json({ ok: true, templates: tpl.results ?? [], items: all.results ?? [] });
    }

    const sc = path.match(/^\/api\/schedule\/([\w-]+)$/);
    if (sc && method === 'PATCH') {
      const body = (await req.json().catch(() => ({}))) as any;
      const done = body.done ? 1 : 0;
      await env.DB.prepare(
        "UPDATE schedules SET done = ?, done_by = ?, done_at = CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END, note = COALESCE(?, note) WHERE id = ?"
      ).bind(done, auth.role, done, body.note ?? null, sc[1]).run();
      await env.DB.prepare('INSERT INTO revisions (id,at,by_role,action,entity,entity_id,diff) VALUES (?,datetime(\'now\'),?,?,?,?,?)')
        .bind(crypto.randomUUID(), auth.role, done ? 'schedule.done' : 'schedule.undo', 'schedule', sc[1], null)
        .run();
      return json({ ok: true, id: sc[1], done });
    }

    if (path === '/api/inventory') {
      if (auth.role !== 'manager') return fail(403,'FORBIDDEN_MANAGER','仅店长可以管理物资');
      return inventory(req,env.DB,json,fail,randomId);
    }

    const deadlineRoute = path.match(/^\/api\/deadlines(?:\/([\w-]+))?$/);
    if (deadlineRoute) {
      if (auth.role !== 'manager') return fail(403,'FORBIDDEN_MANAGER','仅店长可以管理长期事务');
      const id = deadlineRoute[1];
      if (!id && method === 'GET') {
        const rows = await env.DB.prepare('SELECT * FROM store_deadlines ORDER BY closed,due,title').all<any>();
        return json({ok:true,items:(rows.results ?? []).map(r=>({...r,history:JSON.parse(r.history)}))});
      }
      const b = await req.json().catch(()=>null) as any;
      const conflict = () => fail(409,'STALE','记录已变动，请刷新后核对');
      if (id && method === 'POST' && b?.action === 'cancel' && Number.isInteger(b.version)) {
        const updated = await env.DB.prepare(
          'UPDATE store_deadlines SET closed=2,version=version+1 WHERE id=? AND version=? AND closed=0 RETURNING id'
        ).bind(id,b.version).first();
        return updated ? json({ok:true,id}) : conflict();
      }
      if (id && method === 'POST' && b?.action === 'finish') {
        const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date());
        if (!Number.isInteger(b.version) || !validAuditDate(b.finished) || b.finished > today ||
            typeof b.proof !== 'string' || b.proof.length > 500 ||
            (b.close !== true && (!validAuditDate(b.next) || b.next <= b.finished))) {
          return fail(400,'BAD_INPUT','请检查完成日期、下次日期和记录内容');
        }
        // Append the snapshot and advance the same row in one conditional write.
        const updated = await env.DB.prepare(`
          UPDATE store_deadlines SET history=json_insert(history,'$[#]',
            json_object('title',title,'due',due,'note',note,'finished',?,'proof',?,'next',?)),
            due=COALESCE(?,due),closed=?,version=version+1
          WHERE id=? AND version=? AND closed=0 RETURNING id
        `).bind(b.finished,b.proof.trim(),b.close===true?null:b.next,b.close===true?null:b.next,
          Number(b.close===true),id,b.version).first();
        return updated ? json({ok:true,id}) : conflict();
      }
      if ((!id && method==='POST') || (id && method==='PATCH')) {
        const title = typeof b?.title==='string' ? b.title.trim() : '';
        if (!title || title.length>100 || !validAuditDate(b.due) || typeof b.note!=='string' ||
            b.note.length>500 || !Number.isInteger(b.lead) || b.lead<0 || b.lead>365 ||
            !Number.isInteger(b.months) || b.months<0 || b.months>120)
          return fail(400,'BAD_INPUT','请检查名称、日期和提醒设置');
        const fields = [title,b.due,b.lead,b.months,b.note.trim()];
        if (id) {
          if (!Number.isInteger(b.version)) return conflict();
          const updated = await env.DB.prepare(
            'UPDATE store_deadlines SET title=?,due=?,lead=?,months=?,note=?,version=version+1 WHERE id=? AND version=? AND closed=0 RETURNING id'
          ).bind(...fields,id,b.version).first();
          return updated ? json({ok:true,id}) : conflict();
        }
        const key = randomId(16);
        await env.DB.prepare('INSERT INTO store_deadlines(title,due,lead,months,note,id) VALUES (?,?,?,?,?,?)')
          .bind(...fields,key).run();
        return json({ok:true,id:key});
      }
      return fail(400,'BAD_INPUT','请核对操作');
    }

    const todoRoute = path.match(/^\/api\/todos(?:\/([\w-]+))?$/);
    if (todoRoute) {
      if (auth.role !== 'manager') return fail(403, 'FORBIDDEN_MANAGER', '仅店长可管理待办');
      const id = todoRoute[1];
      if (!id && method === 'GET') {
        const rows = await env.DB.prepare(
          `SELECT t.id,t.title,t.done,json_extract(c.details,'$.priority') AS priority,
            json_extract(c.details,'$.category') AS category,
            json_extract(c.details,'$.action') AS action
           FROM manager_todos t LEFT JOIN stock_cards c ON json_extract(c.details,'$.todo')=t.id
           WHERE t.archived=0 ORDER BY t.done,COALESCE(priority,1),t.rowid DESC`
        ).all<any>();
        return json({ok:true,items:(rows.results??[]).map((r:any)=>r.id.startsWith('stock-')?r:{id:r.id,title:r.title,done:r.done})});
      }
      const body = await req.json().catch(() => null) as any;
      const title = typeof body?.title === 'string' ? body.title.trim() : '';
      if (title.length > 200) return fail(400,'BAD_INPUT','待办请控制在 200 字以内');
      if (!id && method === 'POST' && title) {
        const supplied=body.requestId;
        if (supplied !== undefined && !/^[a-zA-Z0-9-]{16,64}$/.test(String(supplied))) return fail(400,'BAD_INPUT','待办标识无效');
        const key = 'todo-' + (supplied || randomId(12));
        const added=await env.DB.prepare('INSERT INTO manager_todos(id,title) VALUES (?,?) ON CONFLICT(id) DO NOTHING RETURNING id')
          .bind(key,title).first();
        if (!added) {
          const current=await env.DB.prepare('SELECT title,archived FROM manager_todos WHERE id=?').bind(key).first<any>();
          if (current?.archived || current?.title!==title) return fail(409,'STALE','该待办已保存并有变动，请刷新列表');
        }
        return json({ok:true,id:key});
      }
      if (id && (method === 'PATCH' || method === 'DELETE')) {
        const base = body?.base;
        if (base !== undefined && (typeof base?.title!=='string'||![0,1].includes(base?.done)))
          return fail(400,'BAD_INPUT','待办内容不完整');
        const guard = base ? ' AND title=? AND done=?' : '';
        const params = base ? [base.title,base.done] : [];
        const stale=()=>fail(409,'STALE','待办已变动，本次未修改，请核对最新内容');
        if (method==='PATCH' && body?.restore===true && id.startsWith('todo-') && base) {
          const ref=await env.DB.prepare('UPDATE manager_todos SET archived=0 WHERE id=? AND archived=1'+guard+' RETURNING id')
            .bind(id,...params).first();
          return ref ? json({ok:true,id}) : stale();
        }
        const change = method === 'DELETE' ? ['archived',1] :
          typeof body?.done === 'boolean' ? ['done',Number(body.done)] : title ? ['title',title] : null;
        if (!change) return fail(400,'BAD_INPUT','请核对待办内容');
        if (id.startsWith('stock-') && change[0]!=='title') {
          const removing=method==='DELETE';
          const stamp=randomId(12);
          const next=removing?'watch':body.done?'ok':'low';
          // Both writes use the same pre-edit snapshot. A stale request must not touch stock.
          const [,result]=await env.DB.batch([
            env.DB.prepare(`UPDATE stock_cards SET mark=?,rev=rev+1,stamp=?,
              details=CASE WHEN ?=1 THEN json_remove(details,'$.todo') ELSE details END
              WHERE json_extract(details,'$.todo')=? AND COALESCE(json_extract(details,'$.hidden'),0)=0
              AND (?=0 OR mark='low') AND EXISTS(SELECT 1 FROM manager_todos WHERE id=? AND archived=0 ${guard})`)
              .bind(next,stamp,Number(removing),id,Number(removing),id,...params),
            env.DB.prepare(`UPDATE manager_todos SET ${change[0]}=? WHERE id=? AND archived=0 ${guard}
              AND ((?=1 AND done=1) OR EXISTS(SELECT 1 FROM stock_cards WHERE stamp=?)) RETURNING id`)
              .bind(change[1],id,...params,Number(removing),stamp)
          ]);
          if (!result.results.length) return stale();
          return json({ok:true,id});
        }
        const row = await env.DB.prepare(
          'UPDATE manager_todos SET ' + change[0] + '=? WHERE id=? AND archived=0'+guard+' RETURNING id'
        ).bind(change[1],id,...params).first();
        if (!row && base) return stale();
        if (!row) return fail(404,'NOT_FOUND','待办已移除，请刷新');
        return json({ok:true,id});
      }
      return fail(400,'BAD_INPUT','请填写待办');
    }

    // ---- 日程审计：开店前 / 营业中 / 闭店前（每天零点自然归零，因为按日期存勾选）----
    if (path === '/api/audit' && method === 'GET') {
      const date = url.searchParams.get('date') ?? new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo'}).format(new Date());
      if (!validAuditDate(date)) return fail(400, 'BAD_INPUT', '清单日期无效');
      const tpl = await env.DB.prepare(
        "SELECT id, phase, sort, title, weekday FROM schedule_templates LEFT JOIN work_weekdays ON item_id=id WHERE active = 1 AND (weekday IS NULL OR weekday=?) ORDER BY CASE phase WHEN 'open' THEN 0 WHEN 'busy' THEN 1 ELSE 2 END, sort, id"
      ).bind(new Date(date).getUTCDay()).all<any>();
      const doneRows = await env.DB.prepare(
        'SELECT template_id FROM schedules WHERE date = ? AND done = 1'
      ).bind(date).all<any>();
      const done = new Set((doneRows.results ?? []).map((r: any) => r.template_id));
      return json({
        ok: true,
        date,
        items: (tpl.results ?? []).map((t: any) => ({
          id: t.id,
          phase: t.phase ?? 'open', weekday: t.weekday,
          title: t.title,
          done: done.has(t.id),
        })),
      });
    }

    if (path === '/api/audit' && method === 'PATCH') {
      const body = (await req.json().catch(() => ({}))) as any;
      const date = body?.date;
      const itemId = body?.itemId;
      if (!validAuditDate(date) || typeof itemId !== 'string' || !itemId || typeof body.done !== 'boolean')
        return fail(400, 'BAD_INPUT', '请核对清单日期、事项和勾选状态');
      const done = body.done ? 1 : 0;
      // Validate the template and weekday inside the write, including a simultaneous removal.
      const saved = await env.DB.prepare(
        `INSERT INTO schedules (id,date,template_id,title,note,done,done_by,done_at,created_at)
         SELECT ?,?,id,title,NULL,?,?,CASE WHEN ?=1 THEN datetime('now') ELSE NULL END,datetime('now')
         FROM schedule_templates LEFT JOIN work_weekdays ON item_id=id
         WHERE id=? AND active=1 AND (weekday IS NULL OR weekday=?)
         ON CONFLICT(id) DO UPDATE SET done=excluded.done,done_by=excluded.done_by,done_at=excluded.done_at`
      ).bind(`${date}-${itemId}`,date,done,auth.role,done,itemId,new Date(date).getUTCDay()).run();
      if (!saved.meta.changes) return fail(404, 'ITEM_NOT_FOUND', '事项已移除或不适用于这一天');
      return json({ ok: true, date, itemId, done: !!done });
    }

    if (path === '/api/audit/items' && method === 'POST') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以维护事项');
      const body = (await req.json().catch(() => ({}))) as any;
      const phase = ['open', 'busy', 'close'].includes(body.phase) ? body.phase : 'open';
      const title = String(body.title ?? '').trim();
      if (!title) return fail(400, 'TITLE_REQUIRED', '请填写事项名称');
      const maxRow = await env.DB.prepare(
        'SELECT COALESCE(MAX(sort), 0) AS m FROM schedule_templates WHERE phase = ?'
      ).bind(phase).first<{ m: number }>();
      if (body.requestId !== undefined && !/^[a-zA-Z0-9-]{16,64}$/.test(String(body.requestId)))
        return fail(400,'BAD_INPUT','事项标识无效');
      const id = 'aud-' + (body.requestId || randomId(8));
      const weekday = body.weekday ?? null;
      if (weekday !== null && (!Number.isInteger(weekday) || weekday < 0 || weekday > 6))
        return fail(400,'BAD_INPUT','请选择星期');
      const writes = [env.DB.prepare(
        'INSERT INTO schedule_templates (id, sort, title, icon, default_time, active, phase) VALUES (?,?,?,NULL,NULL,1,?)'
      ).bind(id, (maxRow?.m ?? 0) + 10, title, phase)];
      if (weekday !== null) writes.push(env.DB.prepare(
        'INSERT INTO work_weekdays(item_id,weekday) VALUES (?,?)'
      ).bind(id,weekday));
      try {await env.DB.batch(writes);}
      catch (error) {
        if (!body.requestId) throw error;
        const previous=await env.DB.prepare('SELECT phase,title,active,weekday FROM schedule_templates LEFT JOIN work_weekdays ON item_id=id WHERE id=?')
          .bind(id).first<any>();
        if (!previous) throw error;
        if (!previous.active || previous.phase!==phase || previous.title!==title || previous.weekday!==weekday)
          return fail(409,'STALE','这条事项已改变，请刷新工作清单');
      }
      return json({ ok: true, id, phase, title, weekday });
    }

    const auditItem = path.match(/^\/api\/audit\/items\/([\w-]+)$/);
    if (auditItem && method === 'DELETE') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以维护事项');
      const id=auditItem[1], token='audit-remove:'+randomId(16);
      const [,removed]=await env.DB.batch([
        env.DB.prepare(`INSERT INTO revisions(id,at,by_role,action,entity,entity_id)
          SELECT ?,?,?,'audit.remove','schedule',id FROM schedule_templates WHERE id=? AND active=1`)
          .bind(token,new Date().toISOString(),auth.role,id),
        env.DB.prepare('UPDATE schedule_templates SET active=0 WHERE id=? AND active=1 RETURNING id').bind(id)
      ]);
      if (!removed.results.length) return fail(409,'STALE','事项已移除，请刷新清单');
      return json({ok:true,id,deleted:true,token});
    }
    if (auditItem && method==='PATCH' && ROLES[auth.role].canPublish) {
      const body=await req.json().catch(()=>null) as any;
      if (typeof body?.restore!=='string') return fail(400,'BAD_INPUT','缺少撤销记录');
      const restored=await env.DB.prepare(`UPDATE schedule_templates SET active=1 WHERE id=? AND active=0
        AND ?=(SELECT id FROM revisions WHERE action='audit.remove' AND entity_id=? ORDER BY rowid DESC LIMIT 1)`)
        .bind(auditItem[1],body.restore,auditItem[1]).run();
      if (!restored.meta.changes) return fail(409,'STALE','事项已发生变化，请刷新清单');
      return json({ok:true,id:auditItem[1]});
    }

    // ---- 日程模板（快捷添加常用事项）----
    if (path === '/api/event-templates' && method === 'GET') {
      const rows = await env.DB.prepare(
        'SELECT id, title, recurrence, note, sort FROM event_templates WHERE active = 1 ORDER BY sort, id'
      ).all<any>();
      return json({ ok: true, items: rows.results ?? [] });
    }

    if (path === '/api/event-templates' && method === 'POST') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以维护模板');
      const body = (await req.json().catch(() => ({}))) as any;
      const title = String(body.title ?? '').trim();
      if (!title) return fail(400, 'TITLE_REQUIRED', '请填写模板名称');
      const id = 'etpl-' + randomId(8);
      await env.DB.prepare(
        'INSERT INTO event_templates (id, title, recurrence, note, sort, active, created_at) VALUES (?,?,?,?,?,1,datetime(\'now\'))'
      ).bind(id, title, body.recurrence ?? 'once', body.note ?? null, Number(body.sort ?? 100)).run();
      return json({ ok: true, id, title });
    }

    const evtTpl = path.match(/^\/api\/event-templates\/([\w-]+)$/);
    if (evtTpl && method === 'DELETE') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以维护模板');
      await env.DB.prepare('UPDATE event_templates SET active = 0 WHERE id = ?').bind(evtTpl[1]).run();
      return json({ ok: true, id: evtTpl[1], deleted: true });
    }

    if (path === '/api/publish/status' && method === 'GET') {
      try { return json(await releaseStatus(env, url.origin)); }
      catch {
        return fail(503,'CONFIRM_RETRY','构建状态暂时无法确认，已保留草稿，稍后自动重试');
      }
    }
    if ((path === '/api/publish' || path === '/api/publish/preview') && method === 'POST') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_PUBLISH', '只有店长可以发布');
      return submit(env, req, ghCommit, buildMenu, validatePublishPayload, path.endsWith('/preview'));
    }

    // ---- 图片上传 / 删除（写进 GitHub 的 public/images/dish）----
    const imgUp = path.match(/^\/api\/dishes\/([\w-]+)\/image$/);
    if (imgUp && method === 'POST') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以上传照片');
      const id = imgUp[1];
      const snapshot = await readDishVersion(env, id);
      const expected = req.headers.get('x-dish-version');
      if (!snapshot.row || snapshot.row.deleted || (expected && expected !== snapshot.version)) return draftConflict();
      const doc = JSON.parse(snapshot.row.doc ?? '{}');
      const form = await req.formData().catch(() => null);
      const file: any = form?.get('file');
      if (!file || typeof file === 'string') return fail(422, 'FILE_EMPTY', '没有收到图片文件');
      if (file.size > 8 * 1024 * 1024) return fail(413, 'FILE_TOO_LARGE', '照片请小于 8MB');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const rawExt = String(file.name ?? '').split('.').pop() ?? '';
      const ext = /^(jpe?g|png|webp|avif)$/i.test(rawExt) ? rawExt.toLowerCase().replace('jpeg', 'jpg') : 'jpg';
      const fname = `${id}-${randomId(8)}.${ext}`;
      const up = await ghPutFile(env, `public/images/dish/${fname}`, bytes, `media: ${id} 写真追加`);
      if (!up.ok) return fail(502, up.error!, `照片没能提交到仓库：${up.error}`, up.hint);
      const previous = Array.isArray(doc.images) ? doc.images : [];
      const src = `/images/dish/${fname}`;
      // 每道菜只留一张：上传即替换
      const altMap: Record<string, string> = {};
      for (const l of LANGS) {
        const nm = doc?.name?.[l] ?? doc?.name?.ja ?? '';
        altMap[l] = typeof nm === 'string' && nm.trim() ? nm : id;
      }
      doc.images = [{ src, alt: altMap }];
      const saved = await writeDraft(env, id, snapshot, { ...snapshot.row, doc: JSON.stringify(doc) }, auth.role);
      if (!saved) return draftConflict();
      await env.DB.prepare('INSERT INTO revisions (id,at,by_role,action,entity,entity_id,diff) VALUES (?,?,?,?,?,?,?)')
        .bind(randomId(16), new Date().toISOString(), auth.role, 'dish.image.replace', 'dish', id, JSON.stringify({ src, replaced: previous.map((x: any) => x?.src).filter(Boolean) })).run();
      return json({ ok: true, editVersion: "d:" + saved, src, images: doc.images, replaced: previous.length, commit: up.commit, dish: { ...doc, id, images: doc.images } });
    }
    const imgDel = path.match(/^\/api\/dishes\/([\w-]+)\/image\/(\d+)$/);
    if (imgDel && method === 'DELETE') {
      if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以删除照片');
      const id = imgDel[1];
      const snapshot = await readDishVersion(env, id);
      const expected = req.headers.get('x-dish-version');
      if (!snapshot.row || snapshot.row.deleted || (expected && expected !== snapshot.version)) return draftConflict();
      const doc = JSON.parse(snapshot.row.doc ?? '{}');
      const index = parseInt(imgDel[2], 10);
      if (!doc || !Array.isArray(doc.images)) return fail(404, 'IMAGE_NOT_FOUND', '这张照片不存在');
      if (!doc.images[index]) return fail(404, 'IMAGE_NOT_FOUND', '这张照片不存在');
      const removed = doc.images.splice(index, 1)[0];
      doc.images = doc.images.filter(Boolean);
      const saved = await writeDraft(env, id, snapshot, { ...snapshot.row, doc: JSON.stringify(doc) }, auth.role);
      if (!saved) return draftConflict();
      await env.DB.prepare('INSERT INTO revisions (id,at,by_role,action,entity,entity_id,diff) VALUES (?,?,?,?,?,?,?)')
        .bind(randomId(16), new Date().toISOString(), auth.role, 'dish.image.delete', 'dish', id, JSON.stringify({ src: removed?.src ?? null })).run();
      return json({ ok: true, editVersion: "d:" + saved, removed: removed?.src ?? null, images: doc.images, dish: { ...doc, id, images: doc.images } });
    }

    // Restore only against the exact draft and published baseline shown on the phone.
    const revert=path.match(/^\/api\/dishes\/([\w-]+)\/revert$/);
    if (revert && method==='POST') {
      if (!ROLES[auth.role].canPublish) return fail(403,'FORBIDDEN_EDIT','没有撤回权限');
      const body=await req.json().catch(()=>null) as any;
      const version=req.headers.get('x-dish-version');
      if (!version?.startsWith('d:') || typeof body?.publishedAt!=='string' ||
          !['photo','draft'].includes(body.scope)) return draftConflict();
      const id=revert[1];
      const guard=`WHERE id=? AND updated_at=? AND deleted=0
        AND EXISTS(SELECT 1 FROM dishes_published WHERE id=? AND updated_at=?)
        AND NOT EXISTS(SELECT 1 FROM settings WHERE key='release.pending')`;
      const args=[id,version.slice(2),id,body.publishedAt];
      if (body.scope==='draft') {
        const dropped=await env.DB.prepare('DELETE FROM dishes_draft '+guard).bind(...args).run();
        return dropped.meta.changes ? json({ok:true,id}) : draftConflict();
      }
      const stamp=new Date(Math.max(Date.now(),(Date.parse(version.slice(2))||0)+1)).toISOString();
      const row=await env.DB.prepare(`UPDATE dishes_draft SET updated_at=?,updated_by=?,
        doc=json_set(doc,'$.images',json(COALESCE((SELECT json_extract(doc,'$.images')
        FROM dishes_published WHERE id=?),'[]'))) ${guard} RETURNING doc`)
        .bind(stamp,auth.role,id,...args).first<any>();
      if (!row) return draftConflict();
      return json({ok:true,id,editVersion:'d:'+stamp,images:JSON.parse(row.doc).images});
    }
    const restore = path.match(/^\/api\/dishes\/([\w-]+)\/restore$/);
    if (restore && method === 'POST') {
      if (!ROLES[auth.role].canDeleteDish) return fail(403,'FORBIDDEN_EDIT','没有恢复权限');
      return changeRemoval(req,env,restore[1],auth.role,false);
    }
    const dishMatch = path.match(/^\/api\/dishes\/([\w-]+)$/);
    if (dishMatch) {
      const id = dishMatch[1];
      if (method === 'GET') {
        const row = await env.DB.prepare(
      `SELECT p.id, COALESCE(d.cat,p.cat) AS cat, CASE WHEN d.id IS NULL THEN p.subcat ELSE d.subcat END AS subcat, COALESCE(d.sort,p.sort) AS sort, COALESCE(d.visible,p.visible) AS visible, COALESCE(d.price,p.price) AS price, CASE WHEN d.id IS NULL THEN p.old_price ELSE d.old_price END AS old_price, COALESCE(d.status,p.status) AS status, COALESCE(d.status_note,p.status_note) AS status_note, p.doc AS doc, p.updated_at, d.doc AS draft_doc, d.updated_at AS draft_at, d.deleted AS removed FROM dishes_published p
           LEFT JOIN dishes_draft d ON d.id = p.id WHERE p.id = ?`
        ).bind(id).first<any>();
        if (row?.removed) return fail(409,'DISH_REMOVED','菜品已待删除，请先恢复');
        if (!row) {
          const draftRow = await env.DB.prepare('SELECT * FROM dishes_draft WHERE id = ? AND deleted = 0').bind(id).first<any>();
          if (!draftRow) return fail(404, 'DISH_NOT_FOUND', `菜品 ${id} 不存在`);
          const draftOnlyDoc = JSON.parse(draftRow.doc ?? '{}');
          const dt = await env.DB.prepare('SELECT tag_id FROM dish_tags WHERE dish_id = ?').bind(draftRow.id).all<any>();
          const draftOnly = {
            ...draftOnlyDoc,
            ...draftRow,
            editVersion: "d:" + draftRow.updated_at,
            doc: draftOnlyDoc,
            oldPrice: draftRow.old_price,
            pending: true,
            tagIds: draftOnlyDoc.filterTagIds ?? (dt.results ?? []).map((x: any) => x.tag_id),
          };
          return json({ ok: true, ...draftOnly, dish: draftOnly });
        }
        const publishedDoc = JSON.parse(row.doc ?? '{}');
        const draftDoc = row.draft_doc ? JSON.parse(row.draft_doc) : null;
        /* 草稿覆盖已发布，否则改完再打开会回到旧值 */
        const doc = { ...publishedDoc, ...(draftDoc ?? {}) };
        const tagRows = await env.DB.prepare('SELECT tag_id FROM dish_tags WHERE dish_id = ?').bind(row.id).all<any>();
        const dish = {
          ...doc,
          ...(draftDoc ?? {}),
          ...row,
          publishedAt: row.updated_at,
          publishedImages: publishedDoc.images ?? [],
          oldPrice: row.old_price,
          doc,
          draftDoc,
          editVersion: row.draft_at ? "d:" + row.draft_at : "p:" + row.updated_at,
          pending: !!row.draft_at,
          tagIds: doc.filterTagIds ?? (tagRows.results ?? []).map((x: any) => x.tag_id),
        };
        delete (dish as any).doc;
        (dish as any).doc = doc;
        return json({ ok: true, ...dish, dish });
      }
      if (method === 'PATCH') return patchDish(req, env, id, auth.role);
      if (method === 'DELETE') {
        if (!ROLES[auth.role].canDeleteDish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以删除菜品');
        return changeRemoval(req, env, id, auth.role,true);
      }
    }

    // ---- 文案（i18n）：存 settings key = i18n:<lang> ----
    const i18nMatch = path.match(/^\/api\/i18n\/([A-Za-z-]+)$/);
    if (i18nMatch) {
      const lang=i18nMatch[1];
      if (!(LANGS as readonly string[]).includes(lang)) return fail(404,'LANGUAGE','不支持此语言');
      const key='i18n:'+lang;
      const row=await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first<{value:string}>();
      const flat=(v:any)=>Object.fromEntries(Object.entries(v||{}).filter(([k,x])=>k!=='dict' && typeof x==='string'));
      let data=flat(row?JSON.parse(row.value):{});
      // Filling gaps on a read must never overwrite the store's edits.
      if (Object.keys(data).length<50) {
        try {
          const asset=await env.ASSETS.fetch(new URL('/i18n/'+lang+'.json',req.url));
          if (asset.ok) data={...flat(await asset.json()),...data};
        } catch { /* An incomplete translation set is read-only until the source returns. */ }
      }
      if (Object.keys(data).length<50) return fail(503,'I18N_INCOMPLETE','文案未能完整读取，请重试');
      if (method==='GET') return json({ok:true,lang,data,value:data});
      if (method==='PATCH'||method==='PUT') {
        if (!ROLES[auth.role].canPublish) return fail(403,'FORBIDDEN_EDIT','没有编辑权限');
        const b=await req.json().catch(()=>null) as any;
        const changes=b?.changes;
        if (!changes || typeof changes!=='object' || Array.isArray(changes) ||
            !Object.keys(changes).length || b.lang!==lang) return fail(422,'I18N_INPUT','请刷新文案页再保存');
        const conflict=()=>fail(409,'I18N_CHANGED','文案已在其他设备修改，请重新打开核对');
        for (const [k,v] of Object.entries(changes)) {
          if (!Object.hasOwn(data,k)||typeof v!=='string'||!v.trim()) return fail(422,'I18N_VALUE','请保留有效的文案内容');
          if (b.base?.[k]!==data[k]) return conflict();
        }
        const value={...data,...changes};
        if (!await saveSetting(env,key,row?.value,value,auth.role,'i18n.save',lang,changes)) return conflict();
        return json({ok:true,lang,data:value,pending:true,count:Object.keys(changes).length});
      }
    }

    // ---- 设置类（store / services / site），旧后台可直接复用 ----
    const settingMatch = path.match(/^\/api\/(store|services|site)$/);
    if (settingMatch) {
      const key = settingMatch[1];
      if (method === 'GET') {
        const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first<{ value: string }>();
        const value = row ? JSON.parse(row.value) : {};
        /* 旧后台读的是 res.store / res.services / res.site，这里两种形状都给 */
        return json({ ok: true, data: value, value, [key]: value });
      }
      if (method === 'PATCH' || method === 'PUT') {
        if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以改这里');
        const body = await req.json().catch(()=>null) as any;
        const conflict=()=>fail(409,'SETTINGS_CHANGED','其他设备已修改资料，请重新打开本页核对后再保存');
        const guarded=key==='store'||key==='services';
        const value=guarded?body?.value:body;
        if (guarded && !body?.base) return conflict();
        if (!value || typeof value!=='object' || Array.isArray(value) ||
            (key==='store' && (!value.brand || !value.hours)) ||
            (key==='services' && !Array.isArray(value.items)))
          return fail(422,'INVALID_SETTINGS','设置不完整，请重新读取');
        const row=await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first<{value:string}>();
        if (guarded && JSON.stringify(row?JSON.parse(row.value):{})!==JSON.stringify(body.base)) return conflict();
        if (!await saveSetting(env,key,row?.value,value,auth.role,'settings.save',key,value)) return conflict();
        return json({ ok: true, key, pending: true });
      }
    }

    // ---- 机翻（日语 → 目标语言）：Workers AI 优先，Google gtx 兜底 ----
    if (path === '/api/translate' && method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as { text?: string; to?: string; force?: boolean; googleOnly?: boolean };
      const text = (body.text ?? '').trim();
      const to = body.to ?? '';
      if (!text) return fail(422, 'TEXT_EMPTY', '没有需要翻译的原文');
      if (!/^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(to)) return fail(422, 'LANG_INVALID', `目标语言不合法：${to}`);

      const cacheKey = `mt:${to}:${text.slice(0, 180)}`;
      if (!body.force) {
        const cached = await env.DB.prepare('SELECT value FROM copies WHERE key = ? AND lang = ?')
          .bind(cacheKey, to).first<{ value: string }>().catch(() => null);
        if (cached?.value) return json({ ok: true, text: cached.value, cached: true });
      }

      const remember = async (out: string) => {
        await env.DB.prepare('INSERT INTO copies (key,lang,value,updated_at) VALUES (?,?,?,?) ON CONFLICT(key,lang) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at')
          .bind(cacheKey, to, out, new Date().toISOString()).run().catch(() => null);
      };

      // 首选：Google gtx（质量明显更好，带重试与退避）
      let lastErr = '';
      const tries = body.googleOnly ? 6 : 3;
      for (let attempt = 0; attempt < tries; attempt++) {
        if (attempt) await new Promise((r) => setTimeout(r, (body.googleOnly ? 1200 : 600) * attempt));
        try {
          const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&dt=t&tl=${encodeURIComponent(to)}&q=${encodeURIComponent(text)}`;
          const r = await fetch(url, { headers: { 'user-agent': 'manyoken-admin/1.0' } });
          if (r.status === 429 || r.status >= 500) { lastErr = `翻译服务返回 ${r.status}`; continue; }
          if (!r.ok) return fail(502, 'MT_UPSTREAM', `翻译服务返回 ${r.status}`, '稍后再试，或手动填写');
          const data = (await r.json()) as any[];
          const out = (data?.[0] ?? []).map((seg: any[]) => seg?.[0] ?? '').join('').trim();
          if (!out) return fail(502, 'MT_EMPTY', '翻译服务没有返回内容');
          await remember(out);
          return json({ ok: true, text: out, via: 'google' });
        } catch (e) {
          lastErr = (e as Error).message;
        }
      }
      if (body.googleOnly) {
        return fail(502, 'MT_UPSTREAM', lastErr || '翻译服务暂时不可用', '过一会儿再试，或手动填写');
      }
      // 兜底：Workers AI（按语种出译文）
      const LANG_NAME: Record<string, string> = {
        en: 'English', ko: 'Korean', 'zh-CN': 'Simplified Chinese', 'zh-TW': 'Traditional Chinese',
        de: 'German', fr: 'French', es: 'Spanish', ru: 'Russian', ja: 'Japanese',
      };
      const langName = LANG_NAME[to] ?? to;
      let aiErr = '';
      if (env.AI && LANG_NAME[to]) {
        const MODELS = ['@cf/meta/llama-3.2-3b-instruct', '@cf/qwen/qwen2.5-7b-instruct', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
        let out = '';
        for (const model of MODELS) {
          if (out) break;
          try {
            const res = (await env.AI.run(model, {
              messages: [
                { role: 'system', content: `You are a professional menu translator for a Hong Kong dim sum restaurant in Tokyo. Translate the Japanese text into ${langName}. Keep dish names appetizing and natural, keep numerals and units as they are. Output ONLY the translation, no quotes, no explanation.` },
                { role: 'user', content: text },
              ],
              max_tokens: 400,
            })) as { response?: string };
            out = (res?.response ?? '').trim().replace(/^["“]|["”]$/g, '');
          } catch (e) {
            aiErr = (e as Error).message;
          }
        }
        if (out) {
          await remember(out);
          return json({ ok: true, text: out, via: 'ai' });
        }
      }
      return fail(502, 'MT_UPSTREAM', lastErr || '翻译服务无响应', aiErr ? 'AI: ' + aiErr.slice(0, 120) : '稍后再试，或手动填写');
    }

    // ---- 修改记录 ----
    if (path === '/api/revisions' && method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT id,at,by_role,action,entity,entity_id FROM revisions ORDER BY at DESC LIMIT 100'
      ).all();
      const rv = results ?? [];
      return json({ ok: true, items: rv, revisions: rv });
    }

    // ---- 分类 ----
    if (path === '/api/tags' && method === 'GET') {
      const groups = await env.DB.prepare('SELECT id, sort, title, purpose, multi FROM tag_groups ORDER BY sort').all<any>();
      const tags = await env.DB.prepare('SELECT id, group_id, kind, name FROM tags ORDER BY group_id, id').all<any>();
      const out = (groups.results ?? []).map((g: any) => ({
        ...g,
        title: safeJson(g.title),
        tags: (tags.results ?? [])
          .filter((t: any) => t.group_id === g.id)
          .map((t: any) => ({ id: t.id, kind: t.kind, name: safeJson(t.name) })),
      }));
      return json({ ok: true, groups: out });
    }

    if (path === '/api/categories') {
      if (method === 'GET') {
        const cats = await env.DB.prepare('SELECT id,sort,name,note,visible FROM categories ORDER BY sort, id').all<any>();
        const subs = await env.DB.prepare('SELECT id,cat,sort,name FROM subcategories ORDER BY cat, sort, id').all<any>();
        return json({
          ok: true,
          categories: (cats.results ?? []).map((c) => ({
            ...c, name: JSON.parse(c.name),
            subs: (subs.results ?? []).filter((x) => x.cat === c.id).map((x) => ({ ...x, name: JSON.parse(x.name) })),
          })),
        });
      }
      if (method === 'PATCH') {
        if (!ROLES[auth.role].canPublish) return fail(403, 'FORBIDDEN_EDIT', '只有店长可以改分类');
        const body = (await req.json()) as { categories?: any[] };
        for (const c of body.categories ?? []) {
          await env.DB.prepare('UPDATE categories SET sort=?, name=?, note=?, visible=? WHERE id=?')
            .bind(c.sort ?? 100, JSON.stringify(c.name ?? {}), c.note ?? '', c.visible === false ? 0 : 1, c.id).run();
        }
        return json({ ok: true, updated: (body.categories ?? []).length, pending: true });
      }
    }

    return fail(404, 'NOT_FOUND', `未实现的接口：${method} ${path}`);
}
