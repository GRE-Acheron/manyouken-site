import {serve} from './server.mjs';
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {login,origin as cloud} from './cloud/client.mjs';
const remote=process.argv.includes('--smoke');
const {origin,staff,server}=remote?{origin:cloud,staff:await login('smoke1')}:await serve();
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const p=await b.newPage();
 p.setDefaultTimeout(7000);
 await p.setViewport({width:320,height:750});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',d=>d.accept());
 await p.evaluateOnNewDocument(()=>{
   window.NDEFReader=class {
     async write(message,options){
       if(options.overwrite!==false||!options.signal||window.tag)throw Error('not blank');
       window.tag=message.records[0].data;
     }
     async scan({signal}){
       const tag=window.swap?'WYX-T1-'+'F'.repeat(32):window.tag;
       const data=new DataView(new TextEncoder().encode(tag).buffer);
       if(!signal.aborted)this.onreading({message:{records:[{recordType:'text',data}]}});
     }
   };
 });
 const click=async s=>{await p.waitForSelector(s,{visible:true});await p.click(s)};
 const wait=text=>p.waitForFunction(v=>document.body.innerText.includes(v),{},text);
 const bind='form[data-op=bind]';
 const open=async()=>{await p.waitForSelector(bind);await p.$eval(bind,f=>f.parentElement.open=true)};
 const set=(k,v)=>p.evaluate((k,v)=>window[k]=v,k,v);
 const write=async()=>{
   await click('#writeTag');
   await wait('编号已写入');
   const key=await p.evaluate(()=>window.tag);
   assert.match(key,/^WYX-T1-[A-F0-9]{32}$/);
   await click('dialog .primary');return key;
 };
 await p.goto(origin+'/#staff='+staff);
 await click('#create');
 const name='QA NFC '+Date.now();
 await p.type('[name=name]',name);
 await click('[data-op=open] button');
 await open();
 await set('swap',true);
 const first=await write();
 await wait('两次读取的卡片不一致');
 await click('dialog button:last-child');
 await set('swap',false);
 await click('#writeTag');
 await wait('写入未确认');
 assert.equal(await p.evaluate(()=>window.tag),first);
 await click('dialog button:last-child');
 await click('#readTag');await wait('已读试用卡');
 await click(bind+' .primary');await wait('实体卡已绑定');
 await click('#home');await click('#tapCard');await wait(name);
 await open();
 await p.select('[name=kind]','edition');
 await p.type('[name=serial]','QA-'+Date.now());
 await p.$eval('[name=gift]',e=>e.value='7');
 await set('tag',null);
 const second=await write();
 assert.notEqual(first,second);
 await wait('已读试用卡');
 await click(bind+' .primary');await wait('典藏卡 · QA-');
 await wait('7.0 pt');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await click('#home');await set('tag',first);await click('#tapCard');await wait('未找到匹配的会员');
 await set('tag',second);await click('#tapCard');await wait('典藏卡 · QA-');
 await open();await click('[data-op=loss] button');await wait('实体卡已挂失');
 await wait('7.0 pt');
 await click('#home');await click('#tapCard');await wait('未找到匹配的会员');
 assert.deepEqual(errors,[]);
 console.log('NDEF simulation OK: mismatch, nonempty tag, bind, edition gift, replacement, loss');
}finally{await b.close();server?.close()}
