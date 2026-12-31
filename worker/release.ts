// 发布任务只保存本次菜品草稿。文案、分类在同一读取批次中生成不可变的 Git 文件。
// Git 与 D1 之间没有分布式事务。只有构建产物携带同一发布编号时才确认本次快照。
import type { Env } from './index';

type Row = Record<string, any>;
type Task = { id: string; at: string; drafts: Row[]; sha?: string; uncertain?: boolean };
type Commit = (env: Env, files: Record<string,string>, message: string) =>
  Promise<{ ok: boolean; commit?: string; error?: string; files?: number }>;
const pending = 'release.pending';
const retryAfter = 5 * 60_000;
const reply = (status: number, message: string, extra: Row = {}) =>
  Response.json({ ok: status < 400, message, ...extra }, { status, headers: { 'cache-control': 'no-store' } });

async function readState(db: D1Database) {
  const { results } = await db.prepare(
    "SELECT key,value FROM settings WHERE key IN ('release.pending','last_published')"
  ).all<{key:string; value:string}>();
  const values = Object.fromEntries(results.map(r => [r.key, JSON.parse(r.value)]));
  return { task: values[pending] as Task | undefined, published: values.last_published };
}

// 每个写语句都受同一个持久化任务编号约束。D1 batch 内没有逐菜品的网络请求。
// 重复轮询、迟到响应或并行确认不会重复应用，也不能清掉其他任务。
async function confirm(db: D1Database, task: Task, sha: string) {
  const now = new Date().toISOString();
  const guard = "key='release.pending' AND json_extract(value,'$.id')=?";
  const fields = ['id','cat','subcat','sort','visible','price','old_price','status','status_note',
    'count_value','count_unit','doc','updated_at'];
  const draftFields = [...fields, 'deleted','updated_by'];
  const rows = `WITH snapshot AS (
    SELECT ${draftFields.map(f => `json_extract(j.value,'$.${f}') AS ${f}`).join(',')}
    FROM (SELECT value FROM settings WHERE ${guard}) s, json_each(s.value,'$.drafts') j
  ) `;
  const statement = (sql: string, ...args: string[]) => db.prepare(rows + sql).bind(task.id, ...args);
  const last = { id: task.id, at: now, sha: task.sha || sha, deployedSha: sha };
  const summary = JSON.stringify({ sha:last.sha, deployedSha:sha, applied: task.drafts.length, deleted: task.drafts.filter(r => r.deleted).length });
  await db.batch([
    statement('DELETE FROM dish_badges WHERE dish_id IN (SELECT id FROM snapshot WHERE deleted=1)'),
    // 旧自由文本不属于勾选项。只替换显式编辑的结构化标签，删除菜品时清掉全部关联。
    statement(`DELETE FROM dish_tags WHERE dish_id IN (SELECT id FROM snapshot WHERE deleted=1)
      OR (tag_id IN (SELECT id FROM tags) AND dish_id IN
        (SELECT id FROM snapshot WHERE json_type(doc,'$.filterTagIds')='array'))`),
    statement('DELETE FROM dishes_published WHERE id IN (SELECT id FROM snapshot WHERE deleted=1)'),
    statement(`INSERT INTO dishes_published (${fields.join(',')})
      SELECT ${fields.slice(0,-1).join(',')}, ? FROM snapshot WHERE deleted=0
      ON CONFLICT(id) DO UPDATE SET ${fields.slice(1).map(f => f+'=excluded.'+f).join(',')}`, now),
    statement(`INSERT OR IGNORE INTO dish_tags (dish_id,tag_id)
      SELECT s.id,t.id FROM snapshot s, json_each(s.doc,'$.filterTagIds') j
      JOIN tags t ON t.id=j.value WHERE s.deleted=0`),
    statement(`DELETE FROM dishes_draft WHERE EXISTS (SELECT 1 FROM snapshot s WHERE
      ${draftFields.map(f => 's.'+f+' IS dishes_draft.'+f).join(' AND ')})`),
    db.prepare(`INSERT INTO revisions (id,at,by_role,action,entity,diff)
      SELECT ?,?,'manager','publish','content',? FROM settings WHERE ${guard}`)
      .bind(task.id, now, summary, task.id),
    db.prepare(`INSERT OR REPLACE INTO settings(key,value) SELECT 'last_published',? FROM settings WHERE ${guard}`)
      .bind(JSON.stringify(last), task.id),
    db.prepare('DELETE FROM settings WHERE '+guard).bind(task.id),
  ]);
}

export async function status(env: Env, origin: string) {
  let deployed: Row | null = null;
  try {
    const res = await env.ASSETS.fetch(new Request(origin + '/build-meta.json'));
    if (res.ok) deployed = await res.json();
  } catch { /* 无法验证上线时不确认草稿 */ }
  let { task, published } = await readState(env.DB);
  if (task && deployed?.sha && deployed.releaseId === task.id) {
    await confirm(env.DB, task, deployed.sha);
    ({ task, published } = await readState(env.DB));
  }
  const upToDate = !!(!task && deployed?.sha && published &&
    (published.id ? deployed.releaseId === published.id : deployed.sha === published.sha));
  const retry = task && Date.now() - Date.parse(task.at) > retryAfter;
  const hint = upToDate ? '网站已更新到最近一次发布' :
    !task ? '无法确认最近一次发布，请核对线上版本' :
    retry ? '尚未确认上线。请先检查构建记录，确认失败后再重新提交。' :
    task.uncertain ? '提交结果待核对，已保留草稿' : '等待构建上线，已保留草稿';
  return { ok: true, hint, upToDate, deployed, published, pending: task ?
    { id: task.id, at: task.at, sha: task.sha, retry: !!retry } : null };
}

export async function submit(env: Env, req: Request, commit: Commit,
  build: (categories: Row[], subs: Row[], dishes: Row[]) => string,
  validate: (items: Row[]) => string[], preview = false) {
  const db = env.DB;
  const before = await readState(db);
  const { pending: active } = await status(env, new URL(req.url).origin);
  if (before.task && !active) return reply(200, '上次发布已确认，请核对剩余草稿');
  const options = await req.json().catch(() => ({})) as Row;
  const busy = () => reply(409, '已有发布任务，请先核对上线状态', { code: 'PUBLISH_BUSY' });
  if (active && (!active.retry || active.id !== options?.replace)) return busy();
  if (!active && options?.replace) return busy();

  const [cats, subs, live, drafts, copies, previous, tags] = (await db.batch<Row>([
    'SELECT * FROM categories ORDER BY sort,id',
    'SELECT * FROM subcategories ORDER BY cat,sort,id',
    'SELECT * FROM dishes_published',
    'SELECT * FROM dishes_draft',
    "SELECT key,value FROM settings WHERE key LIKE 'i18n:%'",
    "SELECT value FROM settings WHERE key='last_published'",
    'SELECT id FROM tags',
  ].map(sql => db.prepare(sql)))).map(result => result.results);
  const merged = new Map(live.map(r => [r.id,r]));
  for (const r of drafts) {
    if (r.deleted) merged.delete(r.id);
    else merged.set(r.id,r);
  }
  const compare = (a: string,b: string) => a === b ? 0 : a < b ? -1 : 1;
  const dishes = [...merged.values()].sort((a,b) => compare(a.cat,b.cat) || a.sort-b.sort || compare(a.id,b.id));
  const files: Record<string,string> = {};
  const problems: string[] = [];
  try {
    if (!dishes.length) problems.push('菜单为空');
    for (const r of dishes) {
      const doc = JSON.parse(r.doc);
      if (doc.images != null && (!Array.isArray(doc.images) ||
        doc.images.some((img: Row) => typeof img?.src !== 'string' || !img.src.trim()))) problems.push(r.id+' 图片路径无效');
      if (!doc.name?.ja?.trim()) problems.push(r.id+' 缺日文名');
      if (!Number.isSafeInteger(r.price) || r.price <= 0) problems.push(r.id+' 价格无效');
      if (!cats.some(c => c.id === r.cat)) problems.push(r.id+' 分类不存在');
      const children = subs.filter(s => s.cat === r.cat);
      if (r.subcat ? !children.some(s => s.id === r.subcat) :
        children.length && ['staple','dimsum'].includes(r.cat)) problems.push(r.id+' 子分类无效');
      if (doc.filterTagIds != null && (!Array.isArray(doc.filterTagIds) ||
        doc.filterTagIds.some((id: string) => !tags.some(t => t.id === id)))) problems.push(r.id+' 筛选标签无效');
    }
    const content = build(cats, subs, dishes);
    if (['[Placeholder','"null"','TODO','undefined'].some(v=>content.includes(v))) problems.push('菜单含占位内容');
    problems.push(...validate(JSON.parse(content).items));
    files['src/data/menu.json'] = content;
    for (const row of copies) {
      const lang = row.key.slice(5);
      if (!['ja','en','zh-CN','zh-TW','ko','de','fr','es','ru'].includes(lang)) {
        problems.push('文案语言无效'); continue;
      }
      const dict = Object.fromEntries(Object.entries(JSON.parse(row.value))
        .filter(([k,v]) => k !== 'dict' && typeof v === 'string' && v.trim()));
      if (Object.keys(dict).length < 50) problems.push(lang+' 文案不完整');
      files['src/i18n/'+lang+'.json'] = JSON.stringify(dict,null,2)+'\n';
    }
  } catch { problems.push('菜品或文案数据无法解析'); }
  if (problems.length) return reply(422, problems.slice(0,6).join('、'), { error:'CONTENT_INVALID', problems });

  const task: Task = { id: crypto.randomUUID(), at: new Date().toISOString(), drafts };
  const payload = JSON.stringify(task);
  if (new TextEncoder().encode(payload).length > 1_800_000) return reply(413,'草稿快照过大，请联系管理员');
  const digest = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(s.replace(/\r\n/g,'\n')))), n => n.toString(16).padStart(2,'0')).join('');
  const hashes = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k,v]) => [k,await digest(v)])));
  const old = new Map(live.map(d => [d.id, d]));
  const stale = drafts.filter(d => Date.parse(d.updated_at) < Date.parse(old.get(d.id)?.updated_at));
  if (preview || options?.review !== undefined || stale.length) {
    const review = await digest(JSON.stringify([hashes, drafts.map(d => [d.id, d.updated_at, d.deleted, old.get(d.id)?.updated_at]).sort()]));
    if (preview) {

      const changes = drafts.map(d => {
        const was = old.get(d.id);
        const doc = JSON.parse(d.doc || '{}');
        const name = doc.name;
        const original = JSON.parse(was?.doc || '{}');
        const labels: Record<string,string> = {name:'菜名', desc:'说明', ingredients:'食材', images:'配图资料',
          allergens:'过敏原', priceNote:'价格备注', tags:'标签', count:'份量', availability:'供应时间'};
        const fields = was && !d.deleted ? [...new Set([...Object.keys(doc), ...Object.keys(original)]
          .filter(k => JSON.stringify(doc[k]) !== JSON.stringify(original[k]))
          .map(k => Object.hasOwn(labels,k) ? labels[k] : '其他资料'))] : [];
        if (was && !d.deleted && (was.cat!==d.cat || was.subcat!==d.subcat || was.sort!==d.sort)) fields.push('分类或排序');
        return { id:d.id, stale:stale.includes(d), fields, name:name?.['zh-CN'] || name?.ja || d.id, deleted:!!d.deleted,
          before:was && [was.price,was.status,!!was.visible], after:[d.price,d.status,!!d.visible] };
      });
      return reply(200, '请核对本次发布', {review, changes});
    }
    if (stale.length && (!options?.review || options?.confirmOlder !== true))
      return reply(409, '存在早于已发布版本的草稿，请刷新页面并核对旧稿', {code:'OLDER_DRAFT'});
    if (options.review !== review) return reply(409, '核对后内容又有变化，请重新核对再发布', {code:'REVIEW_CHANGED'});
  }
  files['src/data/release.json'] = JSON.stringify({ id: task.id, hashes },null,2)+'\n';

  // 读取后若其他任务已确认，旧候选不能再次覆盖新版本。
  const claimed = await db.prepare(`INSERT INTO settings(key,value)
    SELECT 'release.pending',? WHERE (SELECT value FROM settings WHERE key='last_published') IS ?
      AND (SELECT count(*) FROM dishes_draft)=json_array_length(?1,'$.drafts')
      AND NOT EXISTS (SELECT 1 FROM json_each(?1,'$.drafts') j
        LEFT JOIN dishes_draft d ON d.id=json_extract(j.value,'$.id')
        WHERE d.updated_at IS NOT json_extract(j.value,'$.updated_at')
           OR d.deleted IS NOT json_extract(j.value,'$.deleted'))
    ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE json_extract(settings.value,'$.id')=?`)
    .bind(payload, previous[0]?.value ?? null, active?.id ?? '').run();
  if (!claimed.meta.changes) return busy();
  const github = await commit(env, files, 'content: '+task.id);
  const guard = "key='release.pending' AND json_extract(value,'$.id')=?";
  if (!github.ok && github.error !== 'GITHUB_UNCERTAIN') {
    await db.prepare('DELETE FROM settings WHERE '+guard).bind(task.id).run();
    return reply(502, '提交失败，已保留草稿 ('+github.error+')', { code:github.error });
  }
  await db.prepare('UPDATE settings SET value=? WHERE '+guard)
    .bind(JSON.stringify({ ...task, sha:github.commit, uncertain:!github.ok }), task.id).run();
  return reply(202, github.ok ? '已提交，等待上线确认' : '提交结果暂未确认，已保留草稿',
    { applied:drafts.length, github, id:task.id });
}
