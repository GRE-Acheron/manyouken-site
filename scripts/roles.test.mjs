import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';

function fixture() {
  const writes = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...args) { this.args = args; return this },
        async first() {
          if (!sql.includes('FROM sessions')) throw Error('unexpected read: ' + sql);
          const [id] = this.args;
          return { role: id === 'expired' || id === 'invalid' ? 'manager' : id,
            expires_at: id === 'invalid' ? 'invalid' : id === 'expired' ? '2000-01-01' : '2099-01-01' };
        },
        async all() {
          assert.match(sql, /FROM staff/);
          return {results:[{name:'Sample', hourly_wage:1500}]};
        },
        async run() { writes.push(sql); }
      };
    }
  };
  const call = (sid, path, method='GET', body={}) => worker.fetch(new Request('https://example.test/api/'+path, {
    method, headers: sid ? {cookie:'mnk_sess='+sid} : {},
    body: method === 'GET' ? undefined : JSON.stringify(body)
  }), {DB, ADMIN_PASSPHRASE:'test-a,shared', STAFF_PASSPHRASE:'test-b,SHARED'}, {});
  return {call, writes};
}

test('denied operations do not reach business data', async () => {
  const {call,writes} = fixture();
  for (const [path,method] of [
    ['publish','POST'], ['dishes/example','DELETE'], ['dishes/example/image','POST'],
    ['dishes/example/image/0','DELETE'], ['payroll','GET'], ['payroll','POST'],
    ['site','PATCH'], ['store','PUT'], ['services','PATCH'], ['i18n/ja','PUT'],
    ['staff','POST'], ['members','POST']
  ]) {
    for (const [role,status] of [['',401],['staff',401]]) {
      assert.equal((await call(role,path,method)).status,status,role+' '+path+' '+method);
    }
  }
  assert.deepEqual(writes, []);
});

test('only manager sessions survive reload; retired credentials are denied', async () => {
  const {call,writes} = fixture();
  assert.equal((await call('staff','me')).status,401);
  assert.equal((await call('','login','POST',{passphrase:'test-b'})).status,401);
  assert.deepEqual(writes,[]);
  const me = await (await call('manager','me')).json();
  assert.equal(me.user.role,'manager');
  for (const key of ['canDeleteDish','canPublish','canWage']) assert.equal(me.user[key],true);
  const people = await (await call('manager','staff')).json();
  assert.equal(people.items[0].hourly_wage,1500);
});

test('invalid sessions and ambiguous credentials cannot authorize a user', async () => {
  const {call,writes} = fixture();
  for (const sid of ['expired','invalid','unknown','%']) assert.equal((await call(sid,'me')).status,401);
  assert.equal((await call('','login','POST',{passphrase:' shared '})).status,401);
  assert.ok(writes.every(sql=>sql.startsWith('DELETE FROM sessions')));
});

import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

test('successive edits preserve the draft, dedicated photo changes and pending deletion', async t => {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(readFileSync(new URL('../worker/schema.sql',import.meta.url),'utf8'));
  sql.exec(`
    INSERT INTO sessions(id,role,created_at,expires_at) VALUES ('test','manager','2025','2099-01-01');
    INSERT INTO categories(id,name) VALUES ('set','{}');
    INSERT INTO dishes_published(id,cat,price,doc,updated_at)
      VALUES ('tea','set',500,'{"name":{"ja":"Tea"},"images":[]}', '2025');
  `);
  const DB = {prepare(query) {
    const stmt = sql.prepare(query);
    return {bind(...args) {return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}};
  }};
  const edit = (body, version) => worker.fetch(new Request('https://example.test/api/dishes/tea',{
    method:'PATCH',headers:{cookie:'mnk_sess=test', ...(version ? {'x-dish-version':version} : {})},body:JSON.stringify(body)
  }),{DB},{});
  const draft = () => sql.prepare("SELECT * FROM dishes_draft WHERE id='tea'").get();
  const concurrent = await Promise.all([edit({price:650},'p:2025'),edit({price:700},'p:2025')]);
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
  const winningPrice = draft().price;
  assert.equal((await edit({price:990},'p:2025')).status,409);
  assert.equal(draft().price,winningPrice);
  const version = 'd:' + draft().updated_at;
  const updates = await Promise.all([edit({price:650},version),edit({price:700},version)]);
  assert.deepEqual(updates.map(r=>r.status).sort(),[200,409]);
  assert.equal((await edit({price:650},'d:'+draft().updated_at)).status,200);
  const images = [{src:'/new.jpg'}];
  sql.prepare('UPDATE dishes_draft SET doc=?').run(JSON.stringify({...JSON.parse(draft().doc),images}));
  assert.equal((await edit({status:'sold_out',images:[],doc:{images:[]}})).status,200);
  assert.equal(draft().price,650);
  assert.equal(draft().status,'sold_out');
  assert.deepEqual(JSON.parse(draft().doc).images,images);
  sql.exec('UPDATE dishes_draft SET deleted=1');
  assert.equal((await edit({price:700})).status,409);
  assert.equal(draft().deleted,1);
  assert.equal(sql.prepare('SELECT price FROM dishes_published').get().price,500);
});
test('only same-origin manager request can open an isolated trial session', async () => {
  let issued=0;
  const env={
    DB:{prepare:()=>({bind:()=>({first:async()=>({role:'manager',expires_at:'2099-01-01'})})})},
    MEMBER_TRIAL:{ticket:async()=>{issued++;return 'a'.repeat(64)}}
  };
  const open=(origin,cookie)=>worker.fetch(new Request('https://example.test/api/member-trial',{
    method:'POST',headers:{origin,cookie}
  }),env);
  assert.equal((await open('https://example.test','')).status,401);
  assert.equal((await open('https://other.test','mnk_sess=test')).status,403);
  assert.equal(issued,0);
  const res=await open('https://example.test','mnk_sess=test');
  assert.equal(issued,1);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.equal((await res.json()).ticket,'a'.repeat(64));
});
