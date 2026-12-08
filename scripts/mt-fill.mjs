import fs from 'node:fs';
const B = 'https://manyouken-site.zmy2118673613.workers.dev';
const LANGS = ['ko', 'de', 'fr', 'es'];
const log = (...a) => { const line = a.join(' '); console.log(line); fs.appendFileSync('docs/mt-fill.log', line + '\n'); };

const li = await fetch(B + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passphrase: 'LIN' }) });
const cookie = (li.headers.get('set-cookie') || '').split(';')[0];
const H = { 'content-type': 'application/json', cookie };
const dishes = (await (await fetch(B + '/api/dishes', { headers: H })).json()).items ?? [];

let done = 0, skipped = 0, viaAi = 0, byLang = { ko: 0, de: 0, fr: 0, es: 0 };
for (const d of dishes) {
  const jaDesc = d.desc?.ja ?? d.desc?.['zh-CN'] ?? '';
  const jaName = d.name?.ja ?? '';
  const need = LANGS.filter((l) => !String(d.desc?.[l] ?? '').trim() && jaDesc);
  const needName = LANGS.filter((l) => !String(d.name?.[l] ?? '').trim() && jaName);
  if (!need.length && !needName.length) { skipped++; continue; }
  const patch = { desc: { ...(d.desc ?? {}) }, name: { ...(d.name ?? {}) } };
  for (const l of needName) {
    try {
      const r = await fetch(B + '/api/translate', { method: 'POST', headers: H, body: JSON.stringify({ text: jaName, to: l }) });
      const j = await r.json();
      if (j.ok && j.text) { patch.name[l] = j.text; if (j.via === 'ai') viaAi++; }
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  for (const l of need) {
    try {
      const r = await fetch(B + '/api/translate', { method: 'POST', headers: H, body: JSON.stringify({ text: jaDesc, to: l }) });
      const j = await r.json();
      if (j.ok && j.text) { patch.desc[l] = j.text; byLang[l]++; if (j.via === 'ai') viaAi++; }
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  await fetch(B + '/api/dishes/' + encodeURIComponent(d.id), { method: 'PATCH', headers: H, body: JSON.stringify(patch) });
  done++;
  if (done % 10 === 0) log(`[${done}] ${d.id} | ${JSON.stringify(byLang)} | ai=${viaAi}`);
}
log('DONE dishes=' + done + ' skipped=' + skipped + ' byLang=' + JSON.stringify(byLang) + ' viaAi=' + viaAi);
const pub = await fetch(B + '/api/publish', { method: 'POST', headers: H, body: '{}' });
log('publish ' + pub.status + ' ' + (await pub.text()).slice(0, 160));
