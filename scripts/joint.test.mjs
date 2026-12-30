import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync,rmSync,readFileSync } from 'node:fs';
import { DatabaseSync,backup } from 'node:sqlite';
import worker from '../worker/index.ts';
import { dbAdapter } from './test-db.mjs';

const read = file=>readFileSync(file,'utf8');
const upgrades=['2026-12-29-work','2026-12-30-deadlines','2026-12-31-inventory','2027-01-01-stock-cards'];
const tables=['work_weekdays','manager_todos','store_deadlines','stock_locations','stock_operations','stock_cards'];
const gate=read('worker/readiness.sql');

test('deployment check rejects missing modules; rerunning the upgrade preserves all existing rows',t=>{
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  const fresh=new DatabaseSync(':memory:');
  t.after(()=>fresh.close());
  fresh.exec(read('worker/schema.sql'));
  fresh.exec(gate);
  if(process.env.MYK_TEST_EXPORT){
    sql.exec(read(process.env.MYK_TEST_EXPORT).replace(/^\uFEFF/,''));
  } else {
    sql.exec(read('worker/schema.sql'));
    for(const table of [...tables].reverse()) sql.exec('DROP TABLE '+table);
    sql.exec("INSERT INTO inventory_items(id,name,kind,qty) VALUES ('legacy','Legacy','ingredient',8)");
  }
  const original=sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  const snapshot=()=>original.map(({name})=>JSON.stringify(sql.prepare('SELECT * FROM "'+name.replaceAll('"','""')+'" ORDER BY rowid').all()));
  const before=snapshot();
  assert.throws(()=>sql.exec(gate),/no such table/);
  for(let pass=0;pass<2;pass++) for(const file of upgrades) sql.exec(read('worker/migrations/'+file+'.sql'));
  sql.exec(gate);
  for(const name of tables){
    const columns=db=>db.prepare('PRAGMA table_info('+name+')').all();
    assert.deepEqual(columns(sql),columns(fresh));
    sql.exec('SAVEPOINT probe; DROP TABLE '+name);
    assert.throws(()=>sql.exec(gate),/no such table/);
    sql.exec('ROLLBACK TO probe; RELEASE probe');
  }
  const after=snapshot();
  assert.ok(before.every((value,index)=>value===after[index]),'Upgrade changed existing rows');
  assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);
});

test('work survives a database restore and logout; guest menu remains isolated',async t=>{
  let sql=new DatabaseSync(':memory:');
  sql.exec(read('worker/schema.sql'));
  sql.exec(read('worker/seed.sql'));
  const dir=mkdtempSync(join(tmpdir(),'myk-restore-'));
  t.after(()=>{if(sql.isOpen)sql.close();rmSync(dir,{recursive:true,force:true});});
  const env={DB:dbAdapter(sql),ADMIN_PASSPHRASE:'local-test',ASSETS:{fetch:()=>Response.json({})}};
  let cookie='';
  async function call(path,method='GET',body,expected=200){
    const response=await worker.fetch(new Request('https://local.test/api/'+path,{
      method,headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body)
    }),env,{});
    assert.equal(response.status,expected,path);
    if(path==='login') cookie=response.headers.get('set-cookie').split(';')[0];
    return response.json();
  }
  const login=()=>call('login','POST',{passphrase:'local-test'});
  const menu=async()=>(await call('public/menu?lang=ja')).items;
  const before=await menu();
  await login();
  for(const key of ['store','services']){
    const {data:base}=await call(key);
    const value={...base,note:'phone A'};
    await call(key,'PATCH',{base,value});
    await call(key,'PATCH',{base,value:{...base,note:'phone B'}},409);
    await call(key,'PATCH',{base:value,value:null},422);
    assert.equal((await call(key)).data.note,'phone A');
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM revisions WHERE action='settings.save' AND entity=?").get(key).n,1);
  }
  const {id:item}=await call('inventory','POST',{op:'card',kind:'ingredient',mode:'simple',name:'Tea',unit:'box',spots:[],pack:0,category:'Drink'});
  await call('inventory','POST',{op:'mark',mark:'low',rev:1,item});
  const [task]=(await call('todos')).items;
  const date='2026-12-29';
  const {id:itemId}=await call('audit/items','POST',{title:'Weekly',phase:'open',weekday:2});
  await call('audit','PATCH',{date,itemId,done:true});
  await call('deadlines','POST',{title:'Clean',due:'2027-01-01',lead:3,months:3,note:''});
  await call('events','POST',{title:'Delivery',start_date:date,recurrence:'once'});
  await call('logout','POST');
  await call('todos','GET',undefined,401);
  const path=join(dir,'backup.db');
  await backup(sql,path);
  sql.close();
  sql=new DatabaseSync(path);
  env.DB=dbAdapter(sql);
  await call('todos','GET',undefined,401);
  await login();
  await call('todos/'+task.id,'PATCH',{done:true});
  assert.equal((await call('inventory')).items[0].mark,'ok');
  assert.equal((await call('audit?date='+date)).items.find(i=>i.id===itemId).done,true);
  assert.equal((await call('deadlines')).items.length,1);
  assert.ok((await call('events')).items.some(e=>e.title==='Delivery'));
  assert.deepEqual(await menu(),before);
});

test('calendar rejects stale phones, backwards dates and repeated create requests',async t=>{
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(read('worker/schema.sql'));
  const env={DB:dbAdapter(sql),ADMIN_PASSPHRASE:'test'};
  let cookie='';
  async function call(path,method,body,status=200){
    const res=await worker.fetch(new Request('https://local.test/api/'+path,{method,headers:{cookie},body:JSON.stringify(body)}),env,{});
    assert.equal(res.status,status,path);
    if(path==='login')cookie=res.headers.get('set-cookie').split(';')[0];
    return res.json();
  }
  await call('login','POST',{passphrase:'test'});
  const item={title:'Delivery',start_date:'2027-01-04',recurrence:'weekly',key:crypto.randomUUID()};
  await call('events','POST',{...item,end_date:'2026-12-29'},422);
  const {id}=await call('events','POST',item);
  assert.equal((await call('events','POST',item)).id,id);
  const {items}=await call('events','GET');
  assert.equal(items.length,1);
  const base=items[0];
  assert.equal(base.weekday,1);
  await call('events/'+id,'PATCH',{...item,base,title:'Revised'});
  await call('events/'+id,'PATCH',{...item,base},409);
  await call('events/'+id,'DELETE',{base},409);
  const [current]=(await call('events','GET')).items;
  assert.equal(current.title,'Revised');
  await call('events/'+id,'DELETE',{base:current});
  assert.equal((await call('events','GET')).items.length,0);
});

test('internal pages require a valid session; public menu remains available',async t=>{
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(read('worker/schema.sql'));
  const env={DB:dbAdapter(sql),ADMIN_PASSPHRASE:'test',ASSETS:{fetch:()=>new Response('page')}};
  const fetchPage=(path,cookie='')=>worker.fetch(new Request('https://local.test'+path,{headers:{cookie}}),env,{});
  const login=await worker.fetch(new Request('https://local.test/api/login',{method:'POST',body:JSON.stringify({passphrase:'test'})}),env,{});
  const cookie=login.headers.get('set-cookie').split(';')[0];
  for(const path of ['/guide/','/guide/update/water.webp','/assets/','/assets/index.html']){
    assert.equal((await fetchPage(path)).status,302);
    const page=await fetchPage(path,cookie);
    assert.equal(page.status,200);
    assert.match(page.headers.get('cache-control'),/no-store/);
  }
  assert.equal((await fetchPage('/ja/menu/')).status,200);
});
