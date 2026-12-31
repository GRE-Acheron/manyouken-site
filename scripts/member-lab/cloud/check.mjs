import {post,login,origin} from './client.mjs';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
const t=await login(process.argv.includes('--smoke')?'smoke1':'trial1'), second=await login();
await assert.rejects(post('find'),/403/);
await assert.rejects(post('save',{op:'open'}),/403/);
await assert.rejects(post('find',{},'0'.repeat(64)),/403/);
console.log('access controls OK, members:',(await post('find',{},t)).length);
if(!process.argv.includes('--smoke'))process.exit(0);
assert((await post('session',{},'0'.repeat(64)).catch(()=>null))===null);
const save=(data,token=t)=>post('save',{request:crypto.randomUUID(),...data},token);
const a=await save({op:'open',name:'QA',note:'private',paid:8000});
const {id}=a;
const {key}=await post('claim',{key:a.claim});
await assert.rejects(post('claim',{key:a.claim}),/400/);
const card=await post('card',{key});
assert(!['note','spent','contact','visits'].some(k=>k in card));
const read=()=>post('member',{id},t);
const earn={op:'earn',paid:500,id,rev:(await read()).rev};
const pair=await Promise.allSettled([save(earn),save(earn,second)]);
assert.equal(pair.filter(x=>x.status==='fulfilled').length,1);
assert.equal((await read()).balance,8500);
const use={id,rev:(await read()).rev,op:'use',qty:1,request:crypto.randomUUID()};
await save(use);assert((await save(use)).replayed);
assert.equal((await read()).balance,1500);
await save({id,op:'reissue',rev:(await read()).rev});
await assert.rejects(post('card',{key}),/400/);
console.log('claim, privacy, concurrent earn, idempotency, reissue OK');
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const p=await browser.newPage();
 const scan=async tab=>{
   const el=await tab.waitForSelector('.qr');
   const img=PNG.sync.read(await el.screenshot());
   return jsQR(img.data,img.width,img.height)?.data;
 };
 await p.goto(origin+'/#staff='+t);
 await p.waitForSelector('#create');await p.click('#create');
  const unique='QA '+crypto.randomUUID();
 let dropped=false;
 await p.setRequestInterception(true);
 p.on('request',async r=>{
   if(!dropped&&r.url()===origin+'/save'){
     dropped=true;
     await post('save',JSON.parse(r.postData()),t);
     return r.respond({status:404,body:'unconfirmed'});
   }
   return r.continue();
 });
 await p.type('[name=name]',unique);
 await p.click('[data-op=open] button');
 const link=await scan(p);
 assert(link?.startsWith(origin+'/#claim='));
 const g=await (await browser.createBrowserContext()).newPage();
 await g.setViewport({width:390,height:844});
 await g.goto(link);await g.waitForSelector('#claim');await g.click('#claim');
 const code=await scan(g);
 assert(code?.startsWith('MYK-'));
 await g.evaluate(()=>{
   HTMLAnchorElement.prototype.click=function(){if(this.download)window.savedCard=this.href};
 });
 await g.click('#download');
 await g.waitForFunction(()=>window.savedCard,{timeout:6000});
 const src=await g.evaluate(()=>window.savedCard);
 const img=PNG.sync.read(Buffer.from(src.split(',')[1],'base64'));
 assert.equal(jsQR(img.data,img.width,img.height).data,code);
 await g.click('#remember');
 await g.goto(origin);await g.waitForSelector('#view a');await g.click('#view a');
 assert.equal(await scan(g),code);
 await p.bringToFront();await p.click('#home');
 await p.evaluate(url=>{
   navigator.mediaDevices.getUserMedia=async()=>{
     const image=new Image();image.src=url;await image.decode();
     const canvas=document.createElement('canvas');canvas.width=800;canvas.height=1000;
     canvas.getContext('2d').drawImage(image,0,0);
     return canvas.captureStream(8);
   };
 },src);
 await p.click('#camera');await p.waitForSelector('#amount',{timeout:8000});
 assert((await p.evaluate(()=>document.body.innerText)).includes(unique));
 console.log('cloud: PNG, saved card and camera stream OK');
 assert((await post('find',{q:code},t))[0].name===unique);
 assert(dropped);assert.equal((await post('find',{q:unique},t)).length,1);console.log('browser QR roundtrip and lost response retry OK');
}finally{await browser.close()}
