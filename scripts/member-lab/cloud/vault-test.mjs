import {test} from 'node:test';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs';
import {homedir,tmpdir} from 'node:os';
import {generateKeyPairSync} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

test('offline restore needs only a verified envelope and the matching recovery key',t=>{
  const vault=join(homedir(),'ManyoukenDev','member-vault');
  const folder=join(vault,'encrypted');
  const source=readdirSync(folder).filter(x=>x.endsWith('.json')).sort().at(-1);
  assert(source,'Download an archive first');
  const tmp=mkdtempSync(join(tmpdir(),'manyoken-recovery-'));
  t.after(()=>rmSync(tmp,{force:true,recursive:true}));
  const file=join(folder,source);
  const wrong=join(tmp,'other.pem');
  const damaged=join(tmp,'incomplete.json');
  const key=join(vault,'recovery.pem');
  const restore=(p,k)=>spawnSync(process.execPath,[fileURLToPath(new URL('vault-check.mjs',import.meta.url)),'--file',p,'--key',k],
    {cwd:tmp,windowsHide:true,env:{...process.env,USERPROFILE:tmp,HOME:tmp},encoding:'utf8'});
  assert.equal(restore(file,key).status,0);
  const pair=generateKeyPairSync('rsa',{modulusLength:3072});
  writeFileSync(wrong,pair.privateKey.export({type:'pkcs8',format:'pem'}));
  assert.notEqual(restore(file,wrong).status,0);
  const truncated=JSON.parse(readFileSync(file,'utf8'));
  truncated.body=truncated.body.slice(0,-16);
  writeFileSync(damaged,JSON.stringify(truncated));
  assert.notEqual(restore(damaged,key).status,0);
});
