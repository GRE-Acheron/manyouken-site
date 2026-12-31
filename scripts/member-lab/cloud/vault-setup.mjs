import {createHash,createPrivateKey,createPublicKey,generateKeyPairSync,randomBytes} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,existsSync,copyFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=join(homedir(),'ManyoukenDev','member-vault');
const build=join(dir,'build');
const privateFile=join(dir,'recovery.pem'),publicFile=join(dir,'public.json'),access=join(dir,'access.key');
mkdirSync(build,{recursive:true});
if(process.argv.includes('--initialize')){
  if([privateFile,publicFile,access].some(existsSync))throw Error('Refusing to replace existing keys');
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:3072});
  const options={flag:'wx',mode:0o600};
  writeFileSync(privateFile,privateKey.export({format:'pem',type:'pkcs8'}),options);
  writeFileSync(publicFile,JSON.stringify(publicKey.export({format:'jwk'})),options);
  writeFileSync(access,randomBytes(32).toString('hex'),options);
}
assert.deepEqual(createPublicKey(createPrivateKey(readFileSync(privateFile))).export({format:'jwk'}),JSON.parse(readFileSync(publicFile)));
const config={name:'manyouken-trial-vault-f8a73',main:'vault.mjs',compatibility_date:'2026-06-01',
  compatibility_flags:['nodejs_compat'],workers_dev:true,preview_urls:false,observability:{enabled:false},
  services:[{binding:'SOURCE',service:'manyouken-member-preview-b73d6',entrypoint:'TrialSnapshot'}],
  durable_objects:{bindings:[{name:'ARCHIVE',class_name:'Archive'}]},
  migrations:[{tag:'v1',new_sqlite_classes:['Archive']}],
  vars:{ACCESS_DIGEST:createHash('sha256').update(readFileSync(access)).digest('hex')},
  triggers:{crons:['20 15 * * *','20 16 * * *']}};
copyFileSync(new URL('vault.mjs',import.meta.url),join(build,'vault.mjs'));
writeFileSync(join(build,'wrangler.json'),JSON.stringify(config,null,2));
