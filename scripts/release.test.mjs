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
  const call=async (path,method='GET',body,session='test')=>{
    const r=await worker.fetch(new Request('https://local.test/api/'+path,{
      method, headers:{cookie:'mnk_sess='+session}, body:JSON.stringify(body)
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

test('session reload retains manager role, staff and anonymous cannot publish',async t=>{
  const f=fixture(t);
  assert.equal((await f.call('me')).user.canPublish,true);
  assert.equal((await f.call('publish','POST',{},'staff')).status,403);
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
  await f.call('dishes/two','DELETE');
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
  assert.equal((await f.call('dishes/new','DELETE')).status,409);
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
