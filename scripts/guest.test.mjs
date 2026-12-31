import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';

const read = file => readFileSync(file,'utf8');
const store = JSON.parse(read('src/data/store.json'));
const services = JSON.parse(read('src/data/services.json')).items;
const guest = JSON.parse(read('src/data/guest-info.json'));
const site = JSON.parse(read('src/data/site.json'));
const catalog = JSON.parse(read('src/data/menu.json'));
test('internal guide keeps unique section links and navigation to the admin', () => {
  const page = read('dist/guide/index.html');
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for (const [,target] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target),target);
  assert.match(page,/noindex, nofollow/);
  assert.ok(page.includes('href="/admin/"'));
  assert.ok(page.includes('官网已上线') && !page.includes('店内资料 · 尚未上线'));
  for (const key of ['核对发布清单','快完了/已用完','工作清单','外语手账','三得利原液泵','专业点检周期','菜单首页扫码','エプロン','线上电商','19,800','水槽龙头分流过滤器','中前 · 临时置物','原布盒','材料费／杯']) assert.ok(page.includes(key),key);
  assert.doesNotMatch(page,/桌边扫码|布围脖|过滤饮水机|接水盘|物业联络用语|当班负责人|物业联络日文稿/);
  assert.doesNotMatch(page,/吸烟区指示牌|隐藏酒单|门店使用指南/);
  const photos = [...page.matchAll(/src="(\/guide\/update\/[^"]+)"/g)];
  assert.ok(photos.length >= 13);
  for(const [,src] of photos) assert.ok(existsSync('dist'+src),src);
});
test('printed menu separates rice plates with soup from weekday sets', () => {
  const dish = id => catalog.items.find(x => x.id === id);
  for (const id of ['buta-kakuni-men','buta-kakuni-gohan','gyu-bara-gohan']) assert.equal(dish(id).price,1350);
  for (const id of ['buta-kakuni-gohan','gyu-bara-gohan']) {
    const x = dish(id);
    assert.equal(x.subcat,'rice');
    assert.match(x.ingredients.ja,/ワンタンスープ/);
    for(const lang of catalog.languages) assert.ok(x.name[lang] && x.desc[lang] && x.ingredients[lang]);
  }
  for(const id of ['lunch-set-kakuni-gohan','lunch-set-gyu-bara-gohan']) assert.equal(dish(id).price,1750);
  for(const id of ['chashu-chahan','kaisen-chahan','kaisen-okayu','buta-okayu']) assert.match(dish(id).desc.ja,/夕食のみ/);
  assert.equal(dish('tea-party-premium').price,2200);
});
test('yum cha is a weekday lunch with five distinct half-bowl options', () => {
  const tea = catalog.items.find(d=>d.id==='tea-party-premium');
  assert.ok(tea.tags.includes('麺5選1'));
  for (const {code,path} of site.languages) {
    const hours = guest[code].categoryNotes['tea-party'];
    assert.ok(guest[code].lunch.startsWith(hours));
    const rows = tea.ingredients[code].split('\n').slice(2);
    assert.equal(rows.length,5);
    assert.equal(new Set(rows.map((s,i)=>{
      assert.ok(s.startsWith((i+1)+'. '));
      return s.slice(3);
    })).size,5);
    const html = read('dist/'+path+'/menu/tea-party/index.html');
    assert.ok(html.includes('yumcha-details') && html.includes(tea.desc[code]));
    for (const sub of ['','set/']) {
      const lunch = read('dist/'+path+'/menu/'+sub+'index.html');
      assert.ok(lunch.includes('href="#sub-lunch"') && lunch.includes('href="#sub-tea-party"'));
      assert.ok(lunch.includes('id="sub-lunch"') && lunch.includes('id="sub-tea-party"'));
      assert.ok(!lunch.includes('href="/'+path+'/menu/tea-party/"'));
      assert.equal(lunch.split('data-dish-id="tea-party-premium"').length,2);
      assert.ok(lunch.includes('data-seal="飲茶"') && lunch.includes(tea.desc[code]));
    }
  }
});
test('localized menu text and owner-reviewed ingredients', () => {
  const byId = new Map(catalog.items.map(d => [d.id,d]));
  for (const {code} of site.languages) {
    for (const d of catalog.items) {
      for (const key of ['name','desc','ingredients']) {
        if (!d[key]?.ja?.trim()) continue;
        const value = d[key][code]?.trim();
        assert.ok(value, [d.id,key,code].join('/'));
        if (!['ja','zh-CN','zh-TW'].includes(code)) assert.doesNotMatch(value, /[ぁ-ヿ一-龥]/u,d.id);
      }
    }
    const text = id => byId.get(id).ingredients[code];
    const shrimp = /海老|虾|蝦|새우|shrimp|garnelen|crevette|gambas|кревет/i;
    const peanut = /花生|ピーナッツ|落花生|땅콩|peanut|erdn|cacahu|арахис/i;
    assert.match(text('kani-mushi'),shrimp);
    assert.doesNotMatch(text('harumaki'),shrimp);
    assert.match(text('ensui-gyoza'),peanut);
    for (const id of ['lunch-set-5','tantan-men']) assert.doesNotMatch(text(id),peanut);
    assert.match(text('zensai'),/たけのこ|笋|筍|죽순|bamb|бамбук/i);
    assert.match(text('annin-tofu'),/牛乳|牛奶|우유|milk|milch|lait|leche|молоко/i);
  }
});
const origin = 'https://manyouken-site.zmy2118673613.workers.dev';
test('six print QR files still identify the expected store landing pages', () => {
  for (const [key,path] of [['root-auto','/'],['ja','/ja/'],['zh-cn','/zh-cn/']]) {
    for (const cm of [5,10]) {
      const png = PNG.sync.read(readFileSync('deliverables/qr/qr-'+key+'-'+cm+'cm.png'));
      assert.equal(jsQR(png.data,png.width,png.height)?.data,origin+path);
      assert.ok(existsSync('dist'+path+'index.html'));
    }
  }
});

for (const {code,path} of site.languages) test(code+' guest routes, dialing, hours and directions', () => {
  for (const [cat,note] of Object.entries(guest[code].categoryNotes)) {
    assert.ok(read('dist/'+path+'/menu/'+cat+'/index.html').replaceAll('&amp;', '&').includes(note), code+' '+cat);
  }
  const labels = JSON.parse(read('src/i18n/'+code+'.json'));
  const digits = store.telDisplay.replace(/\D/g,'');
  assert.equal(store.tel, '+81'+digits.replace(/^0/,''));
  for (const route of ['', 'menu/', 'menu/set/', 'store/']) {
    const html = read('dist/'+path+'/'+route+'index.html');
    if (route === 'menu/set/') assert.ok(guest[code].allergy && html.includes(guest[code].allergy));
    if (!route) {
      assert.ok(!html.includes('hero__badge'));
      assert.ok(html.includes(guest[code].description));
      assert.doesNotMatch(html, /1[.,\s]?500(?:円から| 日元起| 日圓起)/);
    }
    if (route.startsWith('menu/')) assert.ok(html.replaceAll('&amp;', '&').includes(guest[code].lunch.slice(guest[code].categoryNotes['tea-party'].length).trim()));
    assert.ok(html.includes(guest[code].closed));
    const links = Array.from(html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g),m=>m[1].replaceAll('&amp;','&'));
    assert.ok(links.includes('/'+path+'/menu/'));
    assert.ok(links.includes('/'+path+'/store/'));
    assert.deepEqual([...new Set(links.filter(x=>x.startsWith('tel:')))], ['tel:'+store.tel]);
    assert.ok(html.includes(store.telDisplay));
    assert.ok(html.includes(labels['store.closed_tuesday']));
    for (const h of [store.hours.weekday,store.hours.weekend]) assert.ok(html.includes(h.open+'–'+h.close));
    for (const url of [store.links.instagram, store.links.googleMaps, store.links.reservation]) {
      assert.ok(url && links.includes(url), path+'/'+route+' missing '+url);
    }
    if (!route.startsWith('menu/')) {
      assert.ok(html.includes(services.find(s=>s.id==='luggage-basket').label[code]));
      assert.ok(!html.includes(services.find(s=>s.id==='seasoning').label[code]));
      assert.ok(links.includes('https://tabelog.com/tokyo/A1302/A130204/13260876/'));
      assert.ok(html.includes(guest[code].book));
      assert.doesNotMatch(html, /AirREGI|Airレジ/i);
      assert.ok(links.some(x=>store.links.googleMaps ? x===store.links.googleMaps :
        x.startsWith('https://www.google.com/maps/search/') && new URL(x).searchParams.get('query')===store.address.ja));
    }
    for (const href of links.filter(x=>x.startsWith('/') && !x.startsWith('//'))) {
      const file = new URL(href,origin).pathname;
      assert.ok(existsSync('dist'+file+(file.endsWith('/')?'index.html':'')), href);
    }
  }
});
