import test from 'node:test';
import assert from 'node:assert/strict';
import {openBook} from './book.mjs';
import {serve} from './server.mjs';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
function setup(t){
  const b=openBook();
  t.after(()=>b.close());
  const act=(a,op,more={})=>b.apply({op,id:a?.id,rev:a?.rev,request:randomUUID(),...more});
  return {b,act,start:(paid=0,gift=0)=>act(null,'open',{name:'試験',paid,gift})};
}
test('zero opening and gifts do not increase spend or visits; keep fractional points',t=>{
  const {start,act}=setup(t);
  let a=start(0,14000);
  assert.deepEqual([a.visits,a.spent,a.balance],[0,0,14000]);
  a=act(a,'earn',{paid:1650});
  a=act(a,'earn',{paid:1650});
  a=act(a,'use',{qty:2});
  assert.deepEqual([a.visits,a.spent,a.balance],[2,3300,3300]);
  assert.throws(()=>act(a,'use',{qty:1}));
  assert.throws(()=>act(a,'earn',{paid:1.1}));
});
test('duplicate and concurrent redemption, correction ledger and adjustment',t=>{
  const {b,start,act}=setup(t);
  const a=start(7000);
  const data={request:randomUUID(),op:'use',qty:1,id:a.id,rev:a.rev};
  const c=b.apply(data);
  assert.equal(b.apply(data).replayed,true);
  assert.throws(()=>b.apply({...data,qty:2}));
  assert.throws(()=>act(a,'use',{qty:1}));
  assert.throws(()=>act(c,'adjust',{units:-100,memo:'x'}));
  const d=act(c,'undo',{target:c.undo});
  assert.equal(d.balance,7000);
  assert.throws(()=>act(d,'undo',{target:c.undo}));
  const r=act(d,'undo',{target:d.undo});
  assert.deepEqual([r.visits,r.spent,r.balance],[0,0,0]);
  assert.throws(()=>act(r,'adjust',{units:100,memo:''}));
  assert.equal(act(r,'adjust',{units:100,memo:'测试'}).spent,0);
});
test('single-use claim, electronic loss and reissue, same name with distinct numbers',t=>{
  const {b,start,act}=setup(t);
  const a=start(),other=start();
  assert.notEqual(a.id,other.id);
  assert.equal(b.search('試験').length,2);
  const key=b.claim(a.claim), code=b.view(key).code;
  assert.throws(()=>b.claim(a.claim));
  assert.equal(b.search(code)[0].id,a.id);
  const next=act(b.detail(a.id),'reissue');
  assert.throws(()=>b.view(key));
  assert.deepEqual(b.search(code),[]);
  assert.equal(b.view(b.claim(next.claim)).id,a.id);
});
test('physical replacement preserves account; duplicate bind rolls back',t=>{
  const {b,start,act}=setup(t);
  const a=act(start(6500),'bind',{kind:'standard',uid:'T-01'});
  const c=act(a,'bind',{kind:'edition',uid:'T-02',serial:'0001',gift:7000});
  assert.throws(()=>act(c,'bind',{kind:'edition',uid:'T-03',serial:'0001'}));
  assert.equal(b.search('T-02')[0].spent,6500);
  assert.equal(b.search('T-02')[0].balance,13500);
  assert.deepEqual(b.search('T-01'),[]);
  act(c,'loss');
  assert.deepEqual(b.search('T-02'),[]);
});
test('expiry and reopening a test database',t=>{
  const dir=mkdtempSync(join(tmpdir(),'myk-member-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'case.db');
  let b=openBook(path);
  const a=b.apply({op:'open',name:'Test',paid:101,request:randomUUID()});
  b.close();b=openBook(path);
  try{
    assert.equal(b.detail(a.id).balance,101);
    const after=Date.now()+601000;
    t.mock.method(Date,'now',()=>after);
    assert.throws(()=>b.claim(a.claim));
  }finally{b.close();}
});
test('guest cannot write or retrieve private fields',async t=>{
  const {server,origin,staff}=await serve();
  t.after(()=>server.close());
  const post=(path,body,key='')=>fetch(origin+'/'+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify(body)});
  const a=await (await post('save',{op:'open',request:randomUUID(),name:'Test',paid:0,contact:'private',note:'secret'},staff)).json();
  const {key}=await (await post('claim',{key:a.claim})).json();
  const card=await (await post('card',{key})).json();
  assert.deepEqual(Object.keys(card).sort(),['balance','code','history','id','name','qr']);
  for(const path of ['save','member','find'])assert.equal((await post(path,{id:a.id},key)).status,403);
});
import {delta,points} from './points.js';
test('cashier and ledger use 1000 yen per point without rounding up',()=>{
  assert.equal(delta(1650),'1.65');
  assert.equal(delta(-1650),'-1.65');
  assert.equal(delta(1),'0.001');
  assert.equal(points(6999),'6.9');
  assert.equal(points(3300),'3.3');
  assert.equal(delta(7000),'7.0');
});

test('a revoked QR code cannot resolve through the name of another account',t=>{
  const {b,start,act}=setup(t);
  const first=start(1000);
  const key=b.claim(first.claim);
  const {code}=b.view(key);
  act(null,'open',{name:code,paid:0});
  assert.equal(b.search(code)[0].id,first.id);
  act(b.detail(first.id),'reissue');
  assert.deepEqual(b.search(code),[]);
  assert.throws(()=>b.view(key));
});

test('retired cards never fall back to matching a name and other card environments are rejected',t=>{
  const {b,act,start}=setup(t);
  const a=start(5000);
  const uid='WYX-T1-'+'1'.repeat(32);
  const bound=act(a,'bind',{uid,kind:'standard'});
  act(null,'open',{name:uid,paid:0});
  assert.throws(()=>act(bound,'bind',{kind:'standard',uid:'WYX-P1-'+'2'.repeat(32)}));
  assert.equal(b.search(uid)[0].id,a.id);
  const lost=act(bound,'loss');
  assert.equal(lost.spent,5000);
  assert.equal(b.search(uid).length,0);
  assert.throws(()=>act(lost,'bind',{kind:'standard',uid}));
});

test('uncertain save can be resolved after reload and a late write cannot slip through',t=>{
  const {b}=setup(t);
  const req={request:randomUUID(),op:'open',paid:8100,name:'QA',contact:'hidden'};
  const a=b.apply(req);
  const receipt=b.resolve(req.request);
  assert.equal(receipt.committed,true);
  assert.equal(receipt.id,a.id);
  assert.equal(receipt.paid,8100);
  assert.ok(!('contact' in receipt));
  const late={request:randomUUID(),op:'earn',id:a.id,rev:a.rev,paid:500};
  assert.deepEqual(b.resolve(late.request),{committed:false});
  assert.throws(()=>b.apply(late),/取消/);
  assert.equal(b.detail(a.id).spent,8100);
  assert.equal(b.detail(a.id).visits,1);
});
test('only the claiming tab can recover a lost reply until reissue',t=>{
  const {b,start,act}=setup(t);
  const a=start(1650),proof=randomUUID();
  const key=b.claim(a.claim,proof),code=b.view(key).code;
  assert.equal(b.claim(a.claim,proof),key);
  assert.throws(()=>b.claim(a.claim,randomUUID()));
  assert.throws(()=>b.claim(a.claim));
  assert.equal(b.lookup(code).id,a.id);
  const next=act(b.detail(a.id),'reissue');
  b.claim(next.claim,randomUUID());
  assert.throws(()=>b.claim(a.claim,proof));
  assert.equal(b.lookup(code),null);
});
test('number search cannot silently select a name or a colliding physical card',t=>{
  const {b,start,act}=setup(t);
  const first=start(),other=act(null,'open',{name:'QA987654',paid:0});
  assert.deepEqual(b.search('987654'),[]);
  const code=String(first.id).padStart(6,'0');
  act(other,'bind',{kind:'standard',uid:code});
  assert.equal(b.search(code).length,2);
});
