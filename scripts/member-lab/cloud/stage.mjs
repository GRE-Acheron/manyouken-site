import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {relative,dirname,join} from 'node:path';
import {homedir} from 'node:os';
import {randomBytes,createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const name=process.argv.includes('--trial')?'manyouken-member-preview-b73d6':'manyouken-member-qa-c183a';
const dir=homedir()+'/ManyoukenDev/'+name;
mkdirSync(dir,{recursive:true});
try{writeFileSync(dir+'/staff.key',randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}
catch(e){if(e.code!=='EEXIST')throw e}
const digest=createHash('sha256').update(readFileSync(dir+'/staff.key')).digest('hex');
mkdirSync('static',{recursive:true});
const files={'paper.jpg':'../../public/brand/paper-mountains.jpg','mark.png':'../../public/brand/wordmark-vertical.png','hills.svg':'../../public/brand/tea-hills.svg'};
const qrPath=createRequire(import.meta.url).resolve('jsqr');
files['jsQR.js']=relative('..',qrPath);
files['jsQR-LICENSE.txt']=relative('..',join(dirname(qrPath),'../LICENSE'));
for(const f of ['card.css','waves.svg','nfc.js','scanner.js','wallet.js','index.html','app.js','lang.js','points.js','style.css'])files[f]=f;
for(const [dest,src] of Object.entries(files))copyFileSync('../'+src,'static/'+dest);
if(readdirSync('static').some(f=>!Object.hasOwn(files,f)))throw Error('Unexpected asset');
const js=readFileSync('../app.js','utf8').replace('仅限本机演练','独立云端试用').replace('本机试用方法','手机领卡方法').replace('点击「模拟顾客领取」，在新标签页领取电子卡。','用手机相机扫描领卡码，领取后收藏页面。').replace('试用资料保存在本机，关闭服务后无法查卡。二维码仅供本机测试。','资料保存在独立测试站，请勿填写真实顾客信息。').replace('仅限本机','请用手机扫码');
writeFileSync('static/app.js',js);
const recovery={};
if(process.argv.includes('--trial')){
  const {kty,n,e}=JSON.parse(readFileSync(join(homedir(),'ManyoukenDev','member-vault','public.json'),'utf8'));
  if(kty!=='RSA'||!n||!e)throw Error('Missing recovery public key');
  recovery.RECOVERY_PUBLIC=JSON.stringify({kty,n,e});
}
writeFileSync('wrangler.jsonc',JSON.stringify({name,main:'worker.mjs',compatibility_date:'2026-06-01',compatibility_flags:['nodejs_compat'],workers_dev:true,preview_urls:false,assets:{directory:'./static',binding:'ASSETS',run_worker_first:true},durable_objects:{bindings:[{name:'BOOK',class_name:'MemberBook'}]},migrations:[{tag:'v1',new_sqlite_classes:['MemberBook']}],vars:{...recovery,DIGEST:digest,STORE:process.argv.includes('--trial')?'trial1':'smoke1'},observability:{enabled:false}},null,2));
