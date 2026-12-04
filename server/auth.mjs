/**
 * 認証：口頭合言葉（パスフレーズ）＋ Cookie セッション
 *
 * 店長：MANYOKEN（admin）
 * 店員：MYK（staff）
 *
 * メールアカウントは使わない。大文字・小文字は区別しない。
 * 合言葉は環境変数で差し替え可能：
 *   ADMIN_PHRASE / STAFF_PHRASE
 */
import crypto from 'node:crypto';
import { db } from './db.mjs';

const COOKIE = 'mnk_sess';
const TTL_DAYS = 365;

const ADMIN_PHRASE = String(process.env.ADMIN_PHRASE || 'MANYOKEN').trim().toUpperCase();
const STAFF_PHRASE = String(process.env.STAFF_PHRASE || 'MYK').trim().toUpperCase();

export const ROLES = {
  admin: { label: '店長', canPublish: true },
  staff: { label: '店員', canPublish: false },
};

export function roleForPhrase(input) {
  const value = String(input ?? '').trim().toUpperCase();
  if (!value) return null;
  if (value === ADMIN_PHRASE) return 'admin';
  if (value === STAFF_PHRASE) return 'staff';
  return null;
}

export function login(reply, role) {
  const token = crypto.randomBytes(24).toString('hex');
  const expires = new Date(Date.now() + TTL_DAYS * 86400_000);
  db.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    token,
    role, // パスフレーズ運用なので user_id には役割を入れる
    new Date().toISOString(),
    expires.toISOString()
  );
  reply.setCookie(COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: TTL_DAYS * 86400,
  });
  return token;
}

export function logout(request, reply) {
  const token = request.cookies?.[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE id = ?').run(token);
  reply.clearCookie(COOKIE, { path: '/' });
}

export function currentUser(request) {
  const token = request.cookies?.[COOKIE];
  if (!token) return null;
  const row = db.prepare('SELECT id, user_id, expires_at FROM sessions WHERE id = ?').get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(token);
    return null;
  }
  const role = row.user_id === 'admin' ? 'admin' : 'staff';
  return { role, name: ROLES[role].label, canPublish: ROLES[role].canPublish };
}

export const COOKIE_NAME = COOKIE;
