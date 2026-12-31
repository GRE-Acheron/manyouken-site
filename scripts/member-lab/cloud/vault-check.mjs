import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {webcrypto,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {verifySnapshot} from './verify-snapshot.mjs';

const dir=join(homedir(),'ManyoukenDev','member-vault');
const opts=process.argv.slice(2);
function option(name){
  const i=opts.indexOf(name);
  if(i===-1)return null;
  if(!opts[i+1]||opts[i+1].startsWith('--'))throw Error('Missing '+name);
  return opts[i+1];
}
const base='https://manyouken-trial-vault-f8a73.zmy2118673613.workers.dev';
async function call(path,token=readFileSync(join(dir,'access.key'),'utf8')){
  return fetch(base+'/'+path,{method:'POST',redirect:'error',headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});
}
async function fetchArchive(){
  assert.equal((await call('list','0'.repeat(64))).status,404);
  if(opts.includes('--capture')){
    const r=await call('capture');
    if(!r.ok)throw Error('Capture failed '+r.status);
    console.log('Manual capture', (await r.json()).id);
  }
  const r=await call('list');
  if(!r.ok)throw Error('Vault not reachable '+r.status);
  const entries=await r.json();
  if(opts.includes('--list')){console.log(entries.map(x=>x.id));return}
  const id=option('--id');
  const entry=id?entries.find(x=>x.id===id):entries[0];
  if(!entry||!/^(daily|manual)-\d{4}-\d{2}-\d{2}$/.test(entry.id))throw Error('No matching snapshot');
  if(opts.includes('--fresh')&&Date.now()-entry.captured>30*3600000)throw Error('No recent backup');
  const res=await call(entry.id);
  if(!res.ok)throw Error('Download failed '+res.status);
  const data=await res.text();
  assert.equal(createHash('sha256').update(data).digest('hex'),entry.digest);
  const folder=join(dir,'encrypted');
  mkdirSync(folder,{recursive:true});
  const path=join(folder,entry.id+'-'+entry.digest.slice(0,12)+'.json');
  if(!existsSync(path))writeFileSync(path,data,{flag:'wx',mode:0o600});
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),entry.digest);
  console.log('Verified encrypted copy:',path);
  return path;
}
const file=option('--file')||await fetchArchive();
if(file&&!opts.includes('--download-only')){
  const source=JSON.parse(readFileSync(file,'utf8'));
  const {header,iv,wrapped,body}=source;
  assert.equal(header.store,'trial1');
  assert.equal(header.format,1);
  const from64=v=>Buffer.from(v,'base64');
  const privateKey=readFileSync(option('--key')||join(dir,'recovery.pem'),'utf8');
  const pem=privateKey.replace(/-----[^-]+-----|\s/g,'');
  const subtle=webcrypto.subtle;
  const key=await subtle.importKey('pkcs8',from64(pem),{name:'RSA-OAEP',hash:'SHA-256'},false,['unwrapKey']);
  const aes=await subtle.unwrapKey('raw',from64(wrapped),key,{name:'RSA-OAEP'},'AES-GCM',false,['decrypt']);
  const decoded=await subtle.decrypt({name:'AES-GCM',iv:from64(iv),additionalData:Buffer.from(JSON.stringify(header))},aes,from64(body));
  const data=JSON.parse(Buffer.from(decoded).toString());
  assert.equal(data.captured,header.captured);
  assert.equal(data.store,header.store);
  verifySnapshot(data);
  console.log('Restored in memory',new Date(header.captured).toISOString(),data.tables.accounts.length,'accounts',data.tables.ledger.length,'entries');
}
