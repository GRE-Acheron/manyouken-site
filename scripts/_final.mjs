const B = 'https://manyouken-site.zmy2118673613.workers.dev';
const paths = ['/ja/', '/ja/menu/dimsum/', '/ja/store/', '/zh-cn/', '/zh-cn/menu/dish/', '/en/', '/ko/menu/set/', '/de/menu/beverage/', '/fr/', '/es/menu/dessert/', '/ru/', '/zh-tw/menu/course/'];
let bad = 0;
for (const p of paths) {
  const r = await fetch(B + p);
  const html = await r.text();
  const obj = (html.match(/\[object Object\]/g) || []).length;
  if (r.status !== 200 || obj) { bad++; console.log('BAD', p, r.status, 'obj', obj); }
}
console.log('pages checked', paths.length, 'bad', bad);
const j = await (await fetch(B + '/ja/menu/dimsum/')).text();
console.log('count render 2個 present:', j.includes('2個'), '| undefined/NaN:', /undefined|NaN/.test(j));
const adm = await fetch(B + '/admin/');
console.log('/admin/', adm.status);
const js = await fetch(B + '/admin/app.js');
console.log('/admin/app.js', js.status, js.headers.get('cache-control'));
const q = await fetch(B + '/api/qr?cm=10&url=' + encodeURIComponent(B + '/ja/'));
console.log('/api/qr', q.status, q.headers.get('content-type'));
