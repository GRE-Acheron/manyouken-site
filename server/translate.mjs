/**
 * 日语 → 目标语言的机翻（带 SQLite 缓存，避免重复请求）
 * 使用 Google 免费端点；失败时抛错，由调用方决定降级。
 */
import crypto from 'node:crypto';
import { db } from './db.mjs';

db.exec(`
  CREATE TABLE IF NOT EXISTS mt_cache (
    key TEXT PRIMARY KEY,
    text TEXT NOT NULL,
    to_lang TEXT NOT NULL,
    translated TEXT NOT NULL,
    at TEXT NOT NULL
  )
`);

const SUPPORTED = new Set(['en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru', 'ja']);

function keyOf(text, to) {
  return crypto.createHash('sha1').update(to + '\u0000' + text).digest('hex');
}

export async function translateJa(text, to) {
  const target = String(to);
  if (!SUPPORTED.has(target)) throw new Error(`不支持的语言：${target}`);
  if (target === 'ja') return { text, cached: true, machine: false };

  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (!clean) return { text: '', cached: true, machine: false };

  const key = keyOf(clean, target);
  const hit = db.prepare('SELECT translated FROM mt_cache WHERE key = ?').get(key);
  if (hit) return { text: hit.translated, cached: true, machine: true };

  // Google 免费接口：sl=ja, tl=<目标>；zh-TW 用 zh-TW
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&dt=t&tl=' +
    encodeURIComponent(target === 'zh-CN' ? 'zh-CN' : target) +
    '&q=' +
    encodeURIComponent(clean);

  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const parts = Array.isArray(data?.[0]) ? data[0] : [];
  const translated = parts.map((p) => (Array.isArray(p) ? p[0] : '')).join('').trim();
  if (!translated) throw new Error('返回为空');

  db.prepare(
    'INSERT OR REPLACE INTO mt_cache (key, text, to_lang, translated, at) VALUES (?, ?, ?, ?, ?)'
  ).run(key, clean, target, translated, new Date().toISOString());

  return { text: translated, cached: false, machine: true };
}


/* --------------------------------------------------------------
 * 菜品自动机翻：日语为准，其他语言为空时补机翻
 * -------------------------------------------------------------- */
export const TARGET_LANGS = ['en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];

export async function autoFillDish(dish, { langs = TARGET_LANGS, log = () => {} } = {}) {
  const next = { ...dish, name: { ...(dish.name ?? {}) }, desc: { ...(dish.desc ?? {}) } };
  const jaName = String(next.name.ja ?? '').trim();
  const jaDesc = String(next.desc.ja ?? '').trim();
  const filled = [];

  for (const lang of langs) {
    if (!String(next.name[lang] ?? '').trim() && jaName) {
      try {
        const r = await translateJa(jaName, lang);
        if (r.text) {
          next.name[lang] = r.text;
          filled.push(`${lang}.name`);
        }
      } catch (error) {
        log(`[mt] ${dish.id} name ${lang} 失败: ${error.message}`);
      }
    }
    if (!String(next.desc[lang] ?? '').trim() && jaDesc) {
      try {
        const r = await translateJa(jaDesc, lang);
        if (r.text) {
          next.desc[lang] = r.text;
          filled.push(`${lang}.desc`);
        }
      } catch (error) {
        log(`[mt] ${dish.id} desc ${lang} 失败: ${error.message}`);
      }
    }
  }

  next.mtAt = new Date().toISOString();
  return { dish: next, filled };
}
