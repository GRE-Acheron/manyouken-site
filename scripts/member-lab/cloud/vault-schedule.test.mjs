import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';

test('Japan daily rollover, retry after failure, no duplicate, independent manual history',async t=>{
  const hook=registerHooks({resolve(id,ctx,next){
    if(id==='cloudflare:workers')return {url:'data:text/javascript,'+encodeURIComponent('export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}'),shortCircuit:true};
    return next(id,ctx);
  }});
  t.after(()=>hook.deregister());
  const {Archive,default:worker}=await import('./vault.mjs');
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const storage={
    sql:{exec(sql,...args){
      if(sql.startsWith('CREATE'))return db.exec(sql);
      const rows=db.prepare(sql).all(...args);
      return {toArray:()=>rows};
    }},
    transactionSync(fn){
      db.exec('BEGIN');
      try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
    }
  };
  let now=Date.parse('2026-12-31T15:20:00Z'),calls=0;
  const env={SOURCE:{capture:async()=>{
    calls++;
    if(calls===1)throw Error('Unavailable');
    return JSON.stringify({header:{format:1,store:'trial1',captured:now},iv:'iv',wrapped:'key',body:'A'.repeat(401000)});
  }}};
  const dbObject=new Archive({storage},env);
  env.ARCHIVE={getByName:()=>dbObject};
  const tick=()=>worker.scheduled({scheduledTime:now},env);
  await assert.rejects(tick(),/Unavailable/);
  assert.equal(dbObject.list().length,0);
  now+=3600000;await tick();await tick();
  assert.equal(calls,2);
  assert.equal(dbObject.list()[0].id,'daily-2027-01-01');
  assert.equal(JSON.parse(dbObject.read('daily-2027-01-01')).body.length,401000);
  for(let n=1;n<=31;n++){
    now+=86400000;
    await tick();
    if(n>=28)await dbObject.capture(now,true);
  }
  assert.equal(dbObject.list().length,33);
  assert.equal(dbObject.read('daily-2027-01-01'),null);
  assert.equal(dbObject.list().filter(x=>x.id.startsWith('daily-')).length,30);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM chunks WHERE id NOT IN (SELECT id FROM snapshots)').get().n,0);
});
