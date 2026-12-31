import p from 'puppeteer-core';
import {origin,launchUrl} from './open-store-preview.mjs';
import assert from 'node:assert/strict';
const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try {
 const t=await b.newPage();
 await t.goto(await launchUrl());
 await t.waitForFunction(()=>location.pathname==='/ja/',{timeout:10000});
 await t.goto(origin+'/admin/');
 await t.waitForSelector('.tabs [data-tab="schedule"]',{timeout:8000});
 for(const width of [320,375,390,430]){
  await t.setViewport({width,height:800});
  const stats=await t.evaluate(()=>[...document.querySelectorAll('.tabs button')].map(e=>[e.innerText,e.clientWidth,e.scrollWidth,e.clientHeight]));
  console.log(width,stats.map(x=>x[1]));
  assert.equal(stats.length,6);
  assert(stats.every(x=>x[1]>=44&&x[1]>=x[2]&&x[3]>=44));
 }
 await t.click('.tabs [data-tab=schedule]');
 await t.waitForSelector('.tabs [data-tab=schedule][aria-current=page]',{timeout:6000});
 await t.waitForFunction(()=>!document.querySelector('main').innerText.includes('正在读取'),{timeout:8000});
 console.log(await t.evaluate(()=>document.querySelector('main').innerText.slice(0,80)));
 await t.click('.tabs [data-tab=more]');
 await t.click('#member-trial');
 const counter=t;
 await counter.waitForSelector('#create',{timeout:8000});
 assert.equal(new URL(counter.url()).hash,'');
 const response=await counter.evaluate(async()=>{
   const r=await fetch('/backup',{method:'POST',headers:{Authorization:'Bearer '+sessionStorage.counter,'Content-Type':'application/json'},body:'{}'});
   return r.status;
 });
 assert.equal(response,403);
 await counter.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw Error('Permission denied')}});
 await counter.click('#camera');
 await counter.waitForFunction(()=>document.querySelector('.scanner video')?.hidden&&typeof window.jsQR==='function',{timeout:8000});
 await counter.click('.scanner button:last-child');
 await counter.click('#endTrial');
 await t.waitForFunction(()=>location.pathname==='/admin/',{timeout:10000});
 await t.waitForSelector('.tabs [data-tab=schedule]',{timeout:8000});
 console.log('mobile schedule, trial, backup denial and exit OK');
}finally{await b.close()}
