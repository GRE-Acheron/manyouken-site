import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import worker from '../worker/index.ts';

// No network or production credentials. Reproduce the transactional D1 batch contract.
function fixture(t, fromSeed=false) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(readFileSync('worker/schema.sql','utf8'));
  if (fromSeed) sql.exec(execFileSync(process.execPath,['scripts/seed.mjs','--stdout'],{
    encoding:'utf8', maxBuffer:16*1024*1024
  }));
  else sql.exec(`
    INSERT INTO categories(id,name) VALUES ('set','{"ja":"Set"}');
    INSERT OR IGNORE INTO tag_groups(id,title) VALUES ('temp','{}');
    INSERT INTO tags(id,group_id,name) VALUES ('hot','temp','{}'),('cold','temp','{}');
    INSERT INTO dishes_published(id,cat,price,doc,updated_at) VALUES
      ('one','set',500,'{"name":{"ja":"料理"},"tags":["豆腐"]}','2025'),
      ('two','set',400,'{"name":{"ja":"茶"}}','2025');
    INSERT INTO dish_tags VALUES ('one','豆腐'),('one','hot'),('two','cold');
  `);
  sql.exec(`
    INSERT INTO sessions(id,role,created_at,expires_at) VALUES
      ('test','manager','2025','2099-01-01'),('staff','staff','2025','2099-01-01');
  `);
  const DB = {
    prepare(query) {
      const stmt = sql.prepare(query);
      let args = [];
      return {
        bind(...values) { args=values; return this; },
        first() { return stmt.get(...args) ?? null; },
        run() { return { meta:stmt.run(...args) }; },
        all() { return {results:stmt.all(...args)}; },
      };
    },
    batch(statements) {
      sql.exec('BEGIN');
      try {
        const results=statements.map(s=>s.all());
        sql.exec('COMMIT');
        return results;
      } catch(e) { sql.exec('ROLLBACK'); throw e; }
    },
  };
  const meta={sha:'previous',at:'2099-01-01'};
  const env={DB, ASSETS:{fetch:()=>Response.json(meta)},GITHUB_TOKEN:'example',GITHUB_REPO:'test/local'};
  const call=async (path,method='GET',body,session='test',version,extra={})=>{
    const r=await worker.fetch(new Request('https://local.test/api/'+path,{
      method, headers:{cookie:'mnk_sess='+session,...extra,...(version?{'x-dish-version':version}:{})}, body:JSON.stringify(body)
    }),env);
    return {status:r.status,...await r.json()};
  };
  const files={};
  const blobs=[];
  const mock={count:0,fail:'',timeout:false};
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    mock.count++;
    if(mock.fail && url.includes(mock.fail)) return new Response(null,{status:403});
    const data=init.body && JSON.parse(init.body);
    if(url.includes('/blobs')) {
      blobs.push(Buffer.from(data.content,'base64').toString());
      return Response.json({sha:String(blobs.length)});
    }
    if(url.endsWith('/trees')) for(const entry of data.tree) files[entry.path]=blobs[Number(entry.sha)-1];
    if(mock.timeout && init.method==='PATCH') throw new Error('timeout');
    return Response.json({object:{sha:'base'},tree:{sha:'tree'},sha:'candidate'});
  });
  const post=(data={})=>call('publish','POST',data);
  const edit=body=>call('dishes/one','PATCH',body);
  const status=()=>call('publish/status');
  const scalar=q=>Object.values(sql.prepare(q).get()??{})[0];
  const price=()=>scalar("SELECT price FROM dishes_published WHERE id='one'");
  const count=()=>scalar('SELECT count(*) FROM dishes_draft');
  return {sql,meta,env,call,post,edit,status,scalar,price,count,files,mock};
}

test('checklist writes stay on one valid day and require an active item and boolean',async t=>{
  const f=fixture(t);
  const date='2026-12-28';
  const read=async day=>(await f.call('audit?date='+day)).items[0];
  const itemId=(await read(date)).id;
  const save=(done,day=date)=>f.call('audit','PATCH',{date:day,itemId,done});
  assert.equal((await save('false')).status,400);
  assert.equal((await save(true,'2026-02-30')).status,400);
  assert.equal((await save(true,date+'x')).status,400);
  assert.equal((await save(true)).done,true);
  assert.equal((await read(date)).done,true);
  assert.equal((await read('2026-12-29')).done,false);
  assert.equal((await save(false)).done,false);
  f.sql.prepare('UPDATE schedule_templates SET active=0 WHERE id=?').run(itemId);
  assert.equal((await save(true)).status,404);
});

test('session reload retains manager role, staff and anonymous cannot publish',async t=>{
  const f=fixture(t);
  assert.equal((await f.call('me')).user.canPublish,true);
  assert.equal((await f.call('publish','POST',{},'staff')).status,401);
  assert.equal((await f.call('publish','POST',{},'unknown')).status,401);
  assert.equal(f.mock.count,0);
});

test('invalid input cannot be normalized to a price of one or pushed',async t=>{
  const f=fixture(t);
  await f.edit({price:650});
  f.sql.exec('UPDATE dishes_draft SET price=0');
  assert.equal((await f.post()).status,422);
  f.sql.exec("UPDATE dishes_draft SET price=650, cat='missing'");
  assert.equal((await f.post()).status,422);
  assert.equal(f.mock.count,0);
  assert.equal(f.price(),500);
  assert.equal(f.count(),1);
});

test('Git rejection preserves both versions and releases reservation',async t=>{
  const f=fixture(t);
  await f.edit({price:650});
  f.mock.fail='/refs/heads/';
  assert.equal((await f.post()).status,502);
  assert.equal(f.price(),500);
  assert.equal(f.count(),1);
  f.mock.fail='';
  assert.equal((await f.post()).status,202);
});

test('only one concurrent submit wins, new edits survive duplicate confirmations',async t=>{
  const f=fixture(t);
  await f.edit({price:650,filterTagIds:[]});
  const results=await Promise.all([f.post(),f.post()]);
  assert.deepEqual(results.map(r=>r.status).sort(),[202,409]);
  const id=results.find(r=>r.id).id;
  assert.equal(f.price(),500);
  assert.equal((await f.status()).upToDate,false);
  assert.equal((await f.post()).status,409);
  await f.edit({price:700});
  assert.deepEqual((await f.call('dishes/one')).dish.tagIds,[]);
  f.meta.releaseId=id;
  const states=await Promise.all([f.status(),f.status()]);
  assert.ok(states.every(s=>s.upToDate),JSON.stringify(states));
  assert.equal(f.price(),650);
  assert.equal(f.scalar('SELECT price FROM dishes_draft'),700);
  assert.equal(f.scalar("SELECT count(*) FROM revisions WHERE action='publish'"),1);
  assert.equal(f.scalar("SELECT group_concat(tag_id) FROM dish_tags WHERE dish_id='one'"),'豆腐');
  assert.equal((await f.call('dishes/one')).dish.pending,true);
});

test('deletion and tag update roll back together on DB failure; next read retries',async t=>{
  const f=fixture(t);
  await f.edit({price:670,filterTagIds:['cold']});
  await f.call('dishes/two','DELETE',undefined,'test','p:2025');
  const r=await f.post();
  assert.equal(r.status,202,JSON.stringify(r));
  f.meta.releaseId=r.id;
  f.sql.exec("CREATE TRIGGER fail BEFORE INSERT ON revisions BEGIN SELECT RAISE(ABORT,'test'); END");
  assert.equal((await f.status()).status,503);
  const blocked=await f.call('public/menu');
  assert.equal(blocked.status,503);
  assert.equal(blocked.code,'MENU_SYNC_PENDING');
  assert.equal(blocked.items,undefined);
  assert.equal(f.price(),500);
  assert.equal(f.count(),2);
  assert.equal(f.scalar('SELECT count(*) FROM dish_tags'),3);
  f.sql.exec('DROP TRIGGER fail');
  const menu=await f.call('public/menu');
  assert.equal(menu.status,200,JSON.stringify(menu));
  assert.equal(f.count(),0);
  assert.equal(f.price(),670);
  assert.equal(f.scalar("SELECT count(*) FROM dish_tags WHERE dish_id='two'"),0);
  assert.equal(f.scalar("SELECT count(*) FROM dish_tags WHERE tag_id='cold'"),1);
});

test('uncertain ref update cannot clear drafts without matching build',async t=>{
  const f=fixture(t);
  await f.edit({price:600});
  f.mock.timeout=true;
  const r=await f.post();
  assert.equal(r.status,202);
  f.meta.releaseId='unrelated';
  assert.equal((await f.status()).upToDate,false);
  assert.equal(f.count(),1);
  f.meta.releaseId=r.id;
  assert.equal((await f.status()).upToDate,true);
  assert.equal(f.count(),0);
});

test('replacing a failed build requires explicit matching task; stale builds ignored',async t=>{
  const f=fixture(t);
  await f.edit({price:600});
  const r=await f.post();
  f.sql.exec("UPDATE settings SET value=json_set(value,'$.at','2020-01-01') WHERE key='release.pending'");
  await f.edit({price:700});
  assert.equal((await f.post({replace:'wrong'})).status,409);
  const next=await f.post({replace:r.id});
  assert.equal(next.status,202);
  f.meta.releaseId=r.id;
  assert.equal((await f.status()).upToDate,false);
  assert.equal(f.price(),500);
  f.meta.releaseId=next.id;
  assert.equal((await f.status()).upToDate,true);
  assert.equal(f.price(),700);
});

test('build metadata binds ID to actual bytes including text, ignores CRLF',async t=>{
  const f=fixture(t);
  await f.edit({price:610});
  const dict=Object.fromEntries(Array.from({length:60},(_,i)=>['key'+i,'text']));
  f.sql.prepare("INSERT INTO settings VALUES ('i18n:ja',?)").run(JSON.stringify(dict));
  const r=await f.post();
  assert.equal(r.status,202,JSON.stringify(r));
  const temp=mkdtempSync(join(tmpdir(),'release-check-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  for(const [path,value] of Object.entries(f.files)){
    mkdirSync(join(temp,dirname(path)),{recursive:true});
    writeFileSync(join(temp,path),value.replaceAll('\n','\r\n'));
  }
  function build(){
    execFileSync(process.execPath,[resolve('scripts/write-build-meta.mjs')],{cwd:temp,stdio:'pipe'});
    return JSON.parse(readFileSync(join(temp,'dist/build-meta.json'),'utf8')).releaseId;
  }
  assert.equal(build(),r.id);
  writeFileSync(join(temp,'src/i18n/ja.json'),'{}');
  assert.equal(build(),null);
});


test('new dish reserved for publishing cannot disappear during the build',async t=>{
  const f=fixture(t);
  f.sql.exec(`INSERT INTO dishes_draft(id,cat,price,doc,updated_at) VALUES ('new','set',900,'{"name":{"ja":"新"}}','2026')`);
  const r=await f.post();
  assert.equal(r.status,202);
  assert.equal((await f.call('dishes/new','DELETE',undefined,'test','d:2026')).status,409);
  f.meta.releaseId=r.id;
  assert.equal((await f.status()).upToDate,true);
  assert.equal(f.scalar("SELECT price FROM dishes_published WHERE id='new'"),900);
});

test('empty database round trip matches catalogue and all languages',async t=>{
  const f=fixture(t,true);
  const r=await f.post();
  assert.equal(r.status,202,JSON.stringify(r));
  const read=key=>JSON.parse(readFileSync(key,'utf8'));
  const normalize=menu=>menu.items.map(({updatedAt,...item})=>{
    for(const k of ['subcat','oldPrice','statusNote']) if(item[k]==null) delete item[k];
    return item;
  }).sort((a,b)=>a.id.localeCompare(b.id));
  const expected=read('src/data/menu.json');
  const output=JSON.parse(f.files['src/data/menu.json']);
  assert.deepEqual(normalize(output),normalize(expected));
  assert.deepEqual(output.categories,expected.categories);
  for(const lang of expected.languages){
    const k='src/i18n/'+lang+'.json';
    assert.deepEqual(JSON.parse(f.files[k]),read(k));
  }
  f.meta.releaseId=r.id;
  assert.equal((await f.status()).upToDate,true);
});
test('changing one lunch price twice preserves all remaining dishes and translated choices',async t=>{
  const f=fixture(t,true);
  const id='tea-party-premium';
  const source=JSON.parse(readFileSync('src/data/menu.json','utf8'));
  const original=source.items.find(x=>x.id===id);
  const clean=({updatedAt,...dish})=>{
    for(const k of ['subcat','oldPrice','statusNote']) if(dish[k]==null) delete dish[k];
    return dish;
  };
  const guest=async()=> (await f.call('public/menu?lang=zh-CN')).items;
  let livePrice=original.price;
  for (const price of [original.price+150,original.price]) {
    const result=await f.call('dishes/'+id,'PATCH',{price});
    assert.equal(result.status,200);
    const release=await f.post();
    assert.equal(release.status,202);
    assert.equal((await guest()).find(x=>x.id===id).price,livePrice);
    const candidate=JSON.parse(f.files['src/data/menu.json']);
    const rows=new Map(candidate.items.map(x=>[x.id,clean(x)]));
    assert.equal(rows.size,source.items.length);
    for(const x of source.items) {
      const expected=clean(x);
      if (x.id===id) expected.price=price;
      assert.deepEqual(rows.get(x.id),expected,x.id);
    }
    f.meta.releaseId=release.id;
    const published=await guest();
    assert.equal(published.find(x=>x.id===id).price,price);
    assert.ok(!published.some(x=>x.id==='wa-course'));
    assert.equal(f.count(),0);
    livePrice=price;
  }
});

test('price notes survive edits to unrelated fields',async t=>{
  const f=fixture(t);
  await f.edit({priceNote:'+100g'});
  await f.edit({price:680});
  const release=await f.post();
  assert.equal(release.status,202);
  assert.equal(JSON.parse(f.files['src/data/menu.json']).items.find(x=>x.id==='one').priceNote,'+100g');
});

test('missing build identity leaves the static menu intact and draft pending',async t=>{
  const f=fixture(t);
  await f.edit({price:605});
  await f.post();
  delete f.meta.sha;
  const fallback=await f.call('public/menu');
  assert.equal(fallback.status,503);
  assert.equal(f.count(),1);
  assert.equal(f.price(),500);
});

test('price-only edits retain free text and existing filter links',async t=>{
  const f=fixture(t);
  await f.edit({price:600});
  const r=await f.post();
  f.meta.releaseId=r.id;
  assert.equal((await f.status()).upToDate,true);
  assert.equal(f.scalar("SELECT count(*) FROM dish_tags WHERE dish_id='one'"),2);
  assert.deepEqual((await f.call('dishes/one')).dish.tags,['豆腐']);
});

test('partial patches preserve unsent changes and clearing a price is reversible',async t=>{
  const f=fixture(t);
  f.sql.exec("UPDATE dishes_published SET old_price=560 WHERE id='one'");
  await f.edit({oldPrice:null,visible:false});
  await f.edit({price:700});
  const d=(await f.call('dishes/one')).dish;
  assert.equal(d.oldPrice,null);
  assert.equal(d.visible,0);
  assert.equal(d.price,700);
  assert.equal(f.price(),500);
});

test('new dish saved through the admin API retains visibility, sort, old price and tags',async t=>{
  const f=fixture(t);
  const saved=await f.call('dishes','POST',{cat:'set',price:890,
    doc:{name:{ja:'新'},sort:42,oldPrice:950,visible:false,filterTagIds:['cold']}});
  assert.equal(saved.status,200,JSON.stringify(saved));
  const r=await f.post();
  assert.equal(r.status,202,JSON.stringify(r));
  const item=JSON.parse(f.files['src/data/menu.json']).items.find(x=>x.id===saved.id);
  assert.equal(item.visible,false);
  assert.equal(item.oldPrice,950);
  assert.equal(item.sort,42);
  f.meta.releaseId=r.id;
  assert.equal((await f.status()).upToDate,true);
  assert.deepEqual((await f.call('dishes/'+saved.id)).dish.tagIds,['cold']);
});

test('fresh database supports audit and event template panels after login',async t=>{
  const f=fixture(t,true);
  for(const path of ['audit','event-templates']){
    const response=await f.call(path);
    assert.equal(response.status,200,JSON.stringify(response));
    assert.ok(Array.isArray(response.items));
  }
});

test('a retired staff session cannot edit or delete an existing manager draft', async t => {
  const f = fixture(t);
  await f.edit({price:650});
  assert.equal((await f.call('dishes/one','PATCH',{price:700},'staff')).status,401);
  assert.equal((await f.call('dishes/one','DELETE',{},'staff')).status,401);
  assert.equal(f.scalar("SELECT price FROM dishes_draft WHERE id='one' AND deleted=0"),650);
  assert.equal(f.price(),500);
  assert.equal(f.mock.count,0);
});
test('rolling back static assets cannot overlay newer D1 prices or discard edits', async t => {
  const f = fixture(t);
  await f.edit({price:610});
  const first = await f.post();
  f.meta.releaseId=first.id;
  assert.equal((await f.call('public/menu')).status,200);
  await f.edit({price:720});
  const second = await f.post();
  assert.equal((await f.call('public/menu')).items.find(x=>x.id==='one').price,610);
  f.meta.releaseId=second.id;
  assert.equal((await f.call('public/menu')).items.find(x=>x.id==='one').price,720);
  await f.edit({price:830});
  f.meta.releaseId=first.id;
  assert.equal((await f.call('public/menu')).status,503);
  assert.equal((await f.status()).upToDate,false);
  delete f.meta.releaseId;
  assert.equal((await f.call('public/menu')).status,503);
  f.meta.releaseId=second.id;
  assert.equal((await f.call('public/menu')).items.find(x=>x.id==='one').price,720);
  assert.equal(f.scalar("SELECT price FROM dishes_draft WHERE id='one'"),830);
});

test('manager can review the exact batch without sending anything; concurrent changes require review again', async t => {
  const f=fixture(t);
  const path='publish/preview';
  assert.equal((await f.call(path,'POST',{},'staff')).status,401);
  const item=(await f.call('dishes')).items.find(d=>d.id==='one');
  assert.ok(item.editVersion);
  await f.edit({status:'sold_out'});
  await f.call('dishes/two','DELETE',undefined,'test','p:2025');
  const preview=await f.call(path,'POST',{});
  assert.equal(preview.changes.length,2);
  assert.equal(preview.changes.find(c=>c.id==='one').after[1],'sold_out');
  assert.equal(preview.changes.find(c=>c.id==='two').deleted,true);
  assert.equal(f.mock.count,0);
  await f.edit({price:800});
  assert.equal((await f.post({review:preview.review})).status,409);
  assert.equal(f.mock.count,0);
  assert.equal(f.price(),500);
  assert.equal((await f.post({review:(await f.call(path,'POST',{})).review})).status,202);
});

test('weekly work appears only on its weekday and resets on the next occurrence',async t=>{
  const f=fixture(t);
  f.sql.exec(readFileSync('worker/migrations/2026-12-29-work.sql','utf8'));
  const add=weekday=>f.call('audit/items','POST',{phase:'open',title:'Weekly',weekday});
  assert.equal((await add(7)).status,400);
  const {id}=await add(2);
  assert.ok(id);
  const read=async date=>(await f.call('audit?date='+date)).items.find(i=>i.id===id);
  assert.equal(await read('2026-12-28'),undefined);
  const check=date=>f.call('audit','PATCH',{date,itemId:id,done:true});
  assert.equal((await check('2026-12-28')).status,404);
  await check('2026-12-29');
  assert.equal((await read('2026-12-29')).done,true);
  assert.equal((await read('2027-01-05')).done,false);
  assert.ok((await add(0)).id);
});

test('manager todos survive date changes, edits, completion and reopening',async t=>{
  const f=fixture(t);
  const list=async ()=>(await f.call('todos')).items;
  const {id}=await f.call('todos','POST',{title:'order'});
  assert.ok(id);
  const patch=body=>f.call('todos/'+id,'PATCH',body);
  assert.equal((await patch({done:'false'})).status,400);
  await patch({title:'reorder'});
  await f.call('audit?date=2027-01-01');
  assert.deepEqual(await list(),[{id,title:'reorder',done:0}]);
  await patch({done:true});
  assert.equal((await list())[0].done,1);
  await patch({done:false});
  assert.equal((await list())[0].done,0);
  await f.call('todos/'+id,'DELETE');
  assert.deepEqual(await list(),[]);
  assert.equal((await patch({done:true})).status,404);
});

test('deadline history and next date change atomically, stale submissions cannot advance twice',async t=>{
  const f=fixture(t);
  f.sql.exec(readFileSync('worker/migrations/2026-12-30-deadlines.sql','utf8'));
  const item={title:'Permit',due:'2024-02-29',months:0,lead:90,note:'desk'};
  assert.equal((await f.call('deadlines','POST',{...item,due:'2023-02-29'})).status,400);
  assert.equal((await f.call('deadlines','POST',item,'unknown')).status,401);
  const {id}=await f.call('deadlines','POST',item);
  const read=async ()=>(await f.call('deadlines')).items[0];
  const finish=body=>f.call('deadlines/'+id,'POST',{action:'finish',version:1,proof:'box',finished:'2024-02-28',...body});
  assert.equal((await finish({})).status,400);
  assert.equal((await finish({next:'2024-02-27'})).status,400);
  assert.equal((await finish({next:'2027-02-28'})).ok,true);
  assert.equal((await finish({close:true})).status,409);
  assert.equal((await read()).due,'2027-02-28');
  assert.equal((await f.call('deadlines/'+id,'PATCH',{...item,version:1})).status,409);
  assert.equal((await f.call('deadlines/'+id,'PATCH',{...item,version:2,title:'New'})).ok,true);
  await finish({version:3,close:true});
  const row=await read();
  assert.equal(row.closed,1);
  assert.equal(row.history.length,2);
  assert.equal(row.history[0].title,'Permit');
  assert.equal(row.history[0].proof,'box');
  assert.equal(row.history[1].next,null);
});

test('cancelled deadlines do not create a completion record',async t=>{
  const f=fixture(t);
  const {id}=await f.call('deadlines','POST',{title:'Duplicate',due:'2027-01-01',lead:7,months:3,note:''});
  const cancel=()=>f.call('deadlines/'+id,'POST',{action:'cancel',version:1});
  assert.equal((await cancel()).ok,true);
  assert.equal((await cancel()).status,409);
  const [row]=(await f.call('deadlines')).items;
  assert.equal(row.closed,2);
  assert.deepEqual(row.history,[]);
});

test('stock counts, receipts, transfers and losses reconcile without changing menu',async t=>{
  const f=fixture(t);
  const get=()=>f.call('inventory');
  const post=b=>f.call('inventory','POST',b);
  const info={op:'item',name:'tea',kind:'ingredient',unit:'kg',threshold:1};
  const {id:item}=await post(info);
  assert.ok(item);
  assert.equal((await post(info)).status,409);
  const {id:place}=await post({op:'location',name:'Shelf'});
  const row=async ()=>(await get()).items[0];
  let n=0;
  const make=async (op,amount,location='',destination='')=>({item,op,amount,location,destination,
    key:String(++n).padStart(32,'0'),reason:'test',version:(await row()).version});
  const first=await make('count',1.1);
  const stale=await make('count',5);
  assert.equal((await post(first)).ok,true);
  assert.equal((await post(first)).replay,true);
  assert.equal((await post(stale)).status,409);
  assert.equal((await post({...first,amount:5})).status,409);
  assert.equal((await post(await make('receive',0.2,place))).ok,true);
  assert.equal((await post(await make('move',0.8,'',place))).ok,true);
  assert.equal((await row()).qty,1.3);
  assert.equal((await post(await make('loss',0.01,place))).ok,true);
  assert.equal((await post(await make('use',1,place))).status,400);
  assert.equal((await post(await make('use',0.0001,place))).status,400);
  assert.equal((await post(await make('use',0.09,place))).ok,true);
  assert.equal((await post(await make('move',0.4,place,''))).ok,true);
  assert.deepEqual((await row()).at,{'':700,[place]:500});
  assert.equal((await post(await make('count',0,place))).ok,true);
  assert.equal((await row()).qty,0.7);
  assert.equal((await get()).logs.length,7);
  assert.equal(f.count(),0);
  assert.equal(f.scalar('SELECT auto_soldout FROM inventory_items'),0);
  assert.equal((await f.call('inventory','GET',undefined,'unknown')).status,401);
});

test('stock ledger rolls back if the balance write fails',async t=>{
  const f=fixture(t);
  const post=b=>f.call('inventory','POST',b);
  const {id}=await post({op:'item',name:'roll',kind:'supply',unit:'piece',threshold:0});
  f.sql.exec("CREATE TRIGGER reject_stock BEFORE UPDATE ON inventory_items BEGIN SELECT RAISE(ABORT,'simulated'); END");
  const body={op:'count',location:'',amount:10,version:'',item:id,reason:'test',key:'a'.repeat(32)};
  const failure=await post(body).catch(()=>({status:500}));
  assert.equal(failure.status,500);
  assert.equal(f.scalar('select count(*) from inventory_log'),0);
  assert.equal(f.scalar('select count(*) from stock_operations'),0);
  assert.equal(f.scalar('select qty from inventory_items'),0);
  f.sql.exec('DROP TRIGGER reject_stock');
  assert.equal((await post(body)).ok,true);
});

test('stock cards remember shelf and buying units without generating usage logs',async t=>{
  const f=fixture(t);
  const post=b=>f.call('inventory','POST',b);
  const {id:shelf}=await post({op:'location',name:'cabinet'});
  const card={op:'card',name:'paper',kind:'supply',unit:'roll',buy:'bag',pack:12,spots:[shelf],mode:'simple'};
  const {id:item}=await post(card);
  assert.ok(item);
  assert.equal((await post(card)).status,409);
  const read=async()=>(await f.call('inventory')).items[0];
  assert.equal((await read()).card.pack,12);
  const mark=(mark,rev)=>post({op:'mark',mark,item,rev});
  assert.equal((await mark('watch',1)).ok,true);
  assert.equal((await mark('ok',1)).status,409);
  assert.equal((await f.call('inventory?summary')).watch,1);
  assert.equal((await mark('low',2)).ok,true);
  assert.equal((await f.call('inventory?summary')).needed,1);
  assert.equal((await post({...card,item,rev:3,hint:'top'})).ok,true);
  assert.equal((await mark('ok',4)).ok,true);
  assert.equal((await f.call('todos')).items[0].done,1);
  assert.deepEqual((await read()).card.spots,[shelf]);
  assert.equal((await post({op:'use',amount:1,location:'',item,version:'',key:'d'.repeat(32),reason:'test'})).status,400);
  assert.equal(f.scalar('SELECT COUNT(*) FROM inventory_log'),0);
  assert.equal((await post({...card,name:'new',spots:['invalid']})).status,400);
});

test('same-shelf batch registration skips duplicates and rejects invalid batches before writing',async t=>{
  const f=fixture(t);
  const add=name=>f.call('inventory','POST',{op:'card',name,kind:'ingredient',mode:'simple',
    spots:[],hint:'top shelf',unit:'bottle',pack:0});
  const res=await add('A\nB\n\na\nC');
  assert.equal(res.added,3);
  assert.deepEqual(res.skipped,['a']);
  assert.equal((await add('D\n'+'x'.repeat(61))).status,400);
  assert.equal((await add('B\nD')).added,1);
  const items=(await f.call('inventory')).items;
  assert.equal(items.length,4);
  assert.ok(items.every(i=>i.mark==='unknown' && i.card.hint==='top shelf'));
});

test('one linked task per item, completion, restart and stale history',async t=>{
  const f=fixture(t);
  const post=b=>f.call('inventory','POST',b);
  const read=async()=>(await f.call('inventory')).items[0];
  const tasks=async()=>(await f.call('todos')).items;
  const {id:item}=await post({op:'card',name:'蒸饺',kind:'ingredient',mode:'simple',unit:'份',
    spots:[],pack:0,category:'点心',priority:0,action:'make'});
  const mark=async mark=>post({op:'mark',item,mark,rev:(await read()).rev});
  await mark('low');await mark('low');
  assert.equal((await tasks()).length,1);
  const [first]=await tasks();
  assert.equal(first.title,'制作蒸饺');
  assert.equal(first.priority,0);
  assert.equal((await mark('hide')).status,400);
  const patch=done=>f.call('todos/'+first.id,'PATCH',{done});
  await patch(true);
  assert.equal((await read()).mark,'ok');
  await patch(false);
  assert.equal((await read()).mark,'low');
  await patch(true);
  await mark('low');
  assert.equal((await patch(false)).status,409);
  const second=(await tasks())[0];
  assert.notEqual(second.id,first.id);
  await f.call('todos/'+second.id,'DELETE');
  assert.equal((await read()).mark,'watch');
  await mark('hide');
  assert.equal((await read()).card.hidden,true);
  await mark('restore');
  assert.equal((await read()).card.hidden,false);
});

test('mixed supplies use per-item defaults and an interrupted task insert rolls back the mark',async t=>{
  const f=fixture(t);
  const post=b=>f.call('inventory','POST',b);
  const read=async()=>(await f.call('inventory')).items;
  await post({op:'card',name:'豆瓣酱\n芒果汁',autoAction:true,category:'原料',kind:'ingredient',
    mode:'simple',spots:[],unit:'瓶',pack:0});
  const rows=await read();
  assert.equal(rows.find(r=>r.name==='豆瓣酱').card.action,'make');
  const juice=rows.find(r=>r.name==='芒果汁');
  assert.equal(juice.card.action,'buy');
  f.sql.exec("CREATE TRIGGER fail_task BEFORE INSERT ON manager_todos BEGIN SELECT RAISE(ABORT,'simulated'); END");
  const mark={op:'mark',mark:'low',item:juice.id,rev:1};
  const failure=await post(mark).catch(()=>({status:500}));
  assert.equal(failure.status,500);
  assert.equal((await read()).find(r=>r.id===juice.id).mark,'unknown');
  f.sql.exec('DROP TRIGGER fail_task');
  assert.equal((await post(mark)).task,'购买芒果汁');
  assert.equal((await post(mark)).status,409);
  assert.equal((await f.call('todos')).items.length,1);
});

test('translation edits reach publish files, merge independent keys and reject stale or cross-language saves',async t=>{
  const f=fixture(t,true);
  const path='i18n/ja';
  const {data:base}=await f.call(path);
  const edit=(changes,lang='ja')=>f.call(path,'PATCH',{lang,base,changes});
  assert.equal((await edit({'common.back':'edited'})).ok,true);
  assert.equal((await edit({'common.back':'stale'})).status,409);
  assert.equal((await edit({'common.learn_more':'other'})).ok,true);
  assert.equal((await edit({'common.back':'other'},'fr')).status,422);
  assert.equal((await f.call(path,'PATCH',{dict:base})).status,422);
  assert.equal((await f.post()).ok,true);
  const published=JSON.parse(f.files['src/i18n/ja.json']);
  assert.equal(published['common.back'],'edited');
  assert.equal(published['common.learn_more'],'other');
  assert.equal(published.dict,undefined);
  assert.notEqual(JSON.parse(f.files['src/i18n/en.json'])['common.back'],'edited');
});
test('two phones: stale deletion cannot erase a newer price; restoring preserves it',async t=>{
  const f=fixture(t);
  const remove=(v)=>f.call('dishes/one','DELETE',undefined,'test',v);
  const restore=v=>f.call('dishes/one/restore','POST',{},'test',v);
  const before=(await f.call('dishes/one')).dish.editVersion;
  await f.edit({price:620});
  assert.equal((await remove(before)).status,409);
  const latest=(await f.call('dishes/one')).dish.editVersion;
  assert.equal((await remove(latest)).status,200);
  const list=await f.call('dishes');
  assert.ok(!list.items.some(x=>x.id==='one'));
  assert.equal((await f.call('dishes/one')).status,409);
  assert.equal((await restore(latest)).status,409);
  const version=list.removed[0].editVersion;
  assert.equal((await restore(version)).status,200);
  assert.equal((await restore(version)).status,409);
  assert.equal((await f.call('dishes/one')).dish.price,620);
  assert.equal(f.price(),500);
  assert.equal((await f.call('dishes/one','PATCH',{price:555},'test',latest)).status,409);
});

test('a lost create response is replayable and unpublished dishes can be restored',async t=>{
  const f=fixture(t);
  const create=price=>f.call('dishes','POST',{cat:'set',price,name:'new'},'test',null,{'x-create-id':'request-1234567890'});
  const {id}=await create(875);
  assert.ok(id);
  assert.equal((await create(875)).id,id);
  assert.equal((await create(900)).status,409);
  assert.equal(f.count(),1);
  const v=(await f.call('dishes/'+id)).dish.editVersion;
  const removed=await f.call('dishes/'+id,'DELETE',undefined,'test',v);
  assert.equal(removed.status,200);
  assert.equal((await f.call('dishes/'+id+'/restore','POST',{},'test',removed.editVersion)).status,200);
  const restored=(await f.call('dishes/'+id)).dish;
  assert.equal(restored.price,875);
  const last=await f.call('dishes/'+id,'DELETE',undefined,'test',restored.editVersion);
  const publish=await f.post();
  assert.equal(publish.status,202);
  assert.equal((await f.call('dishes/'+id+'/restore','POST',{},'test',last.editVersion)).status,409);
  f.meta.releaseId=publish.id;
  assert.ok((await f.status()).upToDate);
  assert.equal((await f.call('dishes/'+id)).status,404);
});

test('todo retry, stale edits and undo preserve the current title and completion',async t=>{
  const f=fixture(t);
  const create=()=>f.call('todos','POST',{title:'补货',requestId:'test-request-123456'});
  const {id}=await create();
  assert.ok(id);
  assert.equal((await create()).id,id);
  const path='todos/'+id;
  assert.equal((await f.call('todos')).items.length,1);
  const base={title:'补货',done:0};
  assert.equal((await f.call(path,'PATCH',{base,title:'订货'})).status,200);
  for (const [method,fields] of [['PATCH',{title:'旧手机'}],['PATCH',{done:true}],['DELETE',{}]]) {
    assert.equal((await f.call(path,method,{base,...fields})).status,409);
  }
  const edited={title:'订货',done:0};
  assert.equal((await f.call(path,'DELETE',{base:edited})).status,200);
  assert.equal((await f.call(path,'PATCH',{restore:true,base:edited})).status,200);
  assert.equal((await f.call(path,'PATCH',{restore:true,base:edited})).status,409);
  assert.deepEqual((await f.call('todos')).items,[{id,...edited}]);
});

test('stale todo actions do not change the current stock mark or revision',async t=>{
  const f=fixture(t);
  const post=body=>f.call('inventory','POST',body);
  const read=async()=>(await f.call('inventory')).items[0];
  const {id:item}=await post({op:'card',name:'点心',kind:'ingredient',mode:'simple',unit:'份',
    spots:[],pack:0,category:'点心',priority:0,action:'make'});
  await post({op:'mark',item,mark:'low',rev:(await read()).rev});
  const [todo]=(await f.call('todos')).items;
  const path='todos/'+todo.id;
  const base={title:todo.title,done:0};
  assert.equal((await f.call(path,'PATCH',{base,title:'制作蒸饺'})).status,200);
  const before=await read();
  assert.equal((await f.call(path,'PATCH',{base,done:true})).status,409);
  assert.equal((await f.call(path,'DELETE',{base})).status,409);
  assert.deepEqual(await read(),before);
  assert.equal((await f.call(path,'PATCH',{base:{title:'制作蒸饺',done:0},done:true})).status,200);
  assert.equal((await read()).mark,'ok');
});

test('weekly work undo restores weekday and completion, not a later deletion',async t=>{
  const f=fixture(t);
  const body={title:'收店检查',phase:'close',weekday:2,requestId:'audit-request-123456'};
  const {id}=await f.call('audit/items','POST',body);
  assert.equal((await f.call('audit/items','POST',body)).id,id);
  const date='2026-12-29';
  const path='audit/items/'+id;
  const get=async day=>(await f.call('audit?date='+day)).items.find(x=>x.id===id);
  const mark=done=>f.call('audit','PATCH',{date,itemId:id,done});
  assert.equal((await mark(true)).status,200);
  const undo=async token=>f.call(path,'PATCH',{restore:token});
  const a=await f.call(path,'DELETE');
  assert.equal(await get(date),undefined);
  assert.equal((await mark(false)).status,404);
  assert.equal((await undo(a.token)).status,200);
  assert.ok((await get(date)).done);
  assert.equal(await get('2026-12-30'),undefined);
  const b=await f.call(path,'DELETE');
  assert.equal((await undo(a.token)).status,409);
  assert.equal((await undo(b.token)).status,200);
  assert.equal((await get('2027-01-05')).done,false);
});
test('revert photo alone, reject stale reset and isolate whole-dish rollback',async t=>{
  const f=fixture(t,true);
  const id='buta-kakuni-men';
  const path='dishes/'+id;
  const read=async()=>(await f.call(path)).dish;
  const original=await read();
  assert.ok(original.images.length);
  const revert=(d,scope)=>f.call(path+'/revert','POST',{scope,publishedAt:d.publishedAt},'test',d.editVersion);
  await f.call('dishes/tea-party-premium','PATCH',{price:2300});
  await f.call(path,'PATCH',{price:1600});
  const edited=await read();
  assert.equal((await f.call(path+'/image/0','DELETE',undefined,'test',edited.editVersion)).status,200);
  const noPhoto=await read();
  assert.equal(noPhoto.images.length,0);
  assert.equal((await revert(edited,'draft')).status,409);
  assert.equal((await revert(noPhoto,'photo')).status,200);
  const restored=await read();
  assert.deepEqual(restored.images,original.images);
  assert.equal(restored.price,1600);
  assert.equal((await revert({...restored,publishedAt:'older'},'draft')).status,409);
  assert.equal((await revert(restored,'draft')).status,200);
  assert.equal((await read()).price,original.price);
  assert.equal(f.count(),1);
  const other=(await f.call('dishes/tea-party-premium')).dish;
  assert.equal(other.price,2300);
  await f.post();
  assert.equal((await f.call('dishes/tea-party-premium/revert','POST',{scope:'draft',publishedAt:other.publishedAt},'test',other.editVersion)).status,409);
});

test('older drafts require an explicit reviewed overwrite even when price is unchanged',async t=>{
  const f=fixture(t);
  await f.edit({desc:{ja:'draft'}});
  f.sql.exec("UPDATE dishes_draft SET updated_at='2024-01-01' WHERE id='one'");
  const preview=await f.call('publish/preview','POST',{});
  assert.equal(preview.changes[0].stale,true);
  assert.ok(preview.changes[0].fields.includes('说明'));
  assert.equal((await f.post({})).status,409);
  assert.equal((await f.post({review:preview.review})).status,409);
  assert.equal(f.mock.count,0);
  assert.equal((await f.post({review:preview.review,confirmOlder:true})).status,202);
});
