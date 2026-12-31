import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const name='manyouken-member-live-d47c2';
const root=join(homedir(),'ManyoukenDev',name);
const key=join(root,'readiness.key');
if(process.argv.includes('--check')){
  const origin='https://'+name+'.zmy2118673613.workers.dev';
  const post=(path,auth='')=>fetch(origin+path,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+auth},signal:AbortSignal.timeout(12000)});
  for(const p of ['/ready','/session','/save','/find','/claim','/card','/backup','/restore']){
    assert.equal((await post(p,'0'.repeat(64))).status,404);
  }
  const res=await post('/ready',readFileSync(key,'utf8'));
  assert.equal(res.status,200);
  assert.deepEqual(await res.json(),{mode:'sealed',counts:{accounts:0,plastic:0,ledger:0,requests:0}});
  console.log('Live store sealed and empty. All eight unauthorized requests rejected.');
}else{
  mkdirSync(join(root,'build'),{recursive:true});
  if(!existsSync(key))writeFileSync(key,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
  const digest=createHash('sha256').update(readFileSync(key)).digest('hex');
  const config={name,main:'sealed.mjs',compatibility_date:'2026-06-01',compatibility_flags:['nodejs_compat'],
    workers_dev:true,preview_urls:false,observability:{enabled:false},vars:{READINESS_DIGEST:digest},
    durable_objects:{bindings:[{name:'BOOK',class_name:'MemberBook'}]},migrations:[{tag:'v1',new_sqlite_classes:['MemberBook']}]};
  writeFileSync(join(root,'build','wrangler.json'),JSON.stringify(config,null,2));
}
