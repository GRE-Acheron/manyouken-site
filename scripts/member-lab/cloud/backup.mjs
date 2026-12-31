import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
import {verifySnapshot} from './verify-snapshot.mjs';
import {post,name} from './client.mjs';
import assert from 'node:assert/strict';

const dir=join(homedir(),'ManyoukenDev',name);
const folder=join(dir,'backups');
const keyFile=join(dir,'backup.key');
const sample=process.argv.includes('--sample');
const existing=process.argv[2]==='--verify'?process.argv[3]:null;
if(process.argv[2]==='--verify'&&!existing)throw Error('Provide an encrypted backup path');
let file=existing;
if(!file){
  const source=await post('backup',{sample},readFileSync(join(dir,'staff.key'),'utf8'));
  assert.equal(source.store,(sample||process.argv.includes('--smoke'))?'smoke1':'trial1');
  mkdirSync(folder,{recursive:true});
  if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32),{flag:'wx',mode:0o600});
  const iv=randomBytes(12);
  const enc=createCipheriv('aes-256-gcm',readFileSync(keyFile),iv);
  const payload=Buffer.concat([enc.update(JSON.stringify(source)),enc.final()]);
  file=join(folder,source.store+'-'+Date.now()+'.bin');
  writeFileSync(file,Buffer.concat([iv,enc.getAuthTag(),payload]),{flag:'wx',mode:0o600});
}
const raw=readFileSync(file);
const dec=createDecipheriv('aes-256-gcm',readFileSync(keyFile),raw.subarray(0,12));
dec.setAuthTag(raw.subarray(12,28));
const {tables,version,store}=JSON.parse(Buffer.concat([dec.update(raw.subarray(28)),dec.final()]).toString());
verifySnapshot({tables,version});
if(process.argv.includes('--rehearse')){
  assert.equal(name,'manyouken-member-qa-c183a');
  assert.equal(store,'smoke1');
  assert(tables.accounts.length>0);
  const report=await post('rehearse',{version,store,tables},readFileSync(join(dir,'staff.key'),'utf8'));
  for(const key of Object.keys(tables))assert.equal(report[key],tables[key].length);
  assert(report.writeAndReplay&&report.cleared);
  console.log('Cloud recovery rehearsal verified',report);
}
console.log('Restored and verified',store,tables.accounts.length,'members',tables.ledger.length,'entries',tables.plastic.length,'physical cards',file);
