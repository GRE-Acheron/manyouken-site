// Run with node --experimental-strip-types scripts/check-dish-editor.mjs after build.
// The browser talks only to a disposable SQLite database and the local build.
import puppeteer from 'puppeteer-core';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';
import { dbAdapter } from './test-db.mjs';

const read = path => readFileSync(path,'utf8');
const catalog = JSON.parse(read('src/data/menu.json'));
const sql = new DatabaseSync(':memory:');
sql.exec(read('worker/schema.sql'));
sql.exec(read('worker/seed.sql'));
sql.exec("INSERT INTO sessions(id,role,created_at,expires_at) VALUES ('trial','manager','2025','2099-01-01')");
const env = { DB:dbAdapter(sql), ASSETS:{fetch:()=>Response.json({})} };
const browser = await puppeteer.launch({executablePath:process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try {
  const page = await browser.newPage();
  await page.setViewport({width:375,height:810,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(5000);
  const errors=[];
  let creates=0,failDetail=false,interrupt='';
  page.on('dialog',d=>d.accept());
  page.on('pageerror',e=>errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', async req=>{
    const u=new URL(req.url());
    if (u.origin!=='https://local.test') return req.abort();
    if (u.pathname.startsWith('/api/')) {
      const creating=req.method()==='POST' && u.pathname==='/api/dishes';
      const safePost = u.pathname==='/api/audit/items' || u.pathname==='/api/todos' || u.pathname.endsWith('/restore') || u.pathname.endsWith('/revert');
      if (!creating && !['GET','PATCH','DELETE'].includes(req.method()) && !safePost) return req.abort();
      if (interrupt==='before' && req.method()==='PATCH') {
        interrupt='';
        return req.abort('internetdisconnected');
      }
      if (creating) { creates++; failDetail=creates===1; }
      if (failDetail && req.method()==='GET' && u.pathname.startsWith('/api/dishes/')) {
        failDetail=false;
        return req.respond({status:503,contentType:'application/json',body:'{"ok":false}'});
      }
      const response=await worker.fetch(new Request(u,{method:req.method(),body:req.postData(),
        headers:{...req.headers(),cookie:'mnk_sess=trial'}}),env);
      if (interrupt==='after' && req.method()==='POST') {
        interrupt='';
        return req.abort('internetdisconnected');
      }
      if (!response.ok) errors.push([u.pathname,response.status]);
      return req.respond({status:response.status,contentType:'application/json',body:await response.text()});
    }
    const types={'/admin/':'text/html; charset=utf-8','/admin/app.js':'text/javascript','/admin/style.css':'text/css'};
    if (!types[u.pathname]) return req.abort();
    return req.respond({contentType:types[u.pathname],body:read('dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':''))});
  });
  const value = id=>page.$eval('#'+id,el=>el.value);
  const click = async selector=>{await page.waitForSelector(selector);await page.click(selector)};
  const edit = async id=>{
    await page.goto('https://local.test/admin/');
    await click('[data-tab="dishes"]');
    await click('.dish[data-id="'+id+'"]');
    await page.waitForSelector('#f-ing');
  };
  const save = async id=>{
    const result=page.waitForResponse(r=>r.request().method()==='PATCH' && r.url().endsWith('/dishes/'+id));
    await click('#save');
    assert.equal((await result).status(),200);
    return sql.prepare('select * from dishes_draft where id=?').get(id);
  };
  await edit('wa-course');
  const hidden=await value('f-visible');
  const tea=catalog.items.find(d=>d.id==='tea-party-premium');
  await edit(tea.id);
  const lines=(await value('f-ing')).split('\n').length;
  await page.$eval('#f-price',el=>el.value='2350');
  await page.$eval('#f-count',el=>el.value='試作');
  await click('[data-lang="en"]');
  const price=await value('f-price');
  console.log({hidden,lines,price});
  assert.equal(hidden,'false');
  assert.equal(price,'2350');
  assert.equal(await value('f-ing'),tea.ingredients.en);
  await click('[data-lang="ja"]');
  assert.equal(await value('f-count'),'試作');
  assert.equal(await value('f-ing'),tea.ingredients.ja);
  const saved=await save(tea.id);
  assert.equal(saved.price,2350);
  assert.deepEqual(JSON.parse(saved.doc).ingredients,tea.ingredients);
  await edit('wa-course');
  assert.equal((await save('wa-course')).visible,0);
  assert.equal(sql.prepare("select price from dishes_published where id=?").get(tea.id).price,2200);
  await page.goto('https://local.test/admin/');
  await click('[data-tab="dishes"]');
  await click('#new-dish');
  await page.$eval('#f-name',el=>el.value='確認用');
  await page.$eval('#f-price',el=>el.value='870');
  await page.select('#f-cat','dessert');
  assert.equal(await value('f-name'),'確認用');
  assert.equal(await value('f-price'),'870');
  await page.$eval('#save',el=>{el.click();el.click()});
  await page.waitForSelector('#new-dish');
  await page.waitForFunction(()=>[...document.querySelectorAll('.dish')].some(el=>el.innerText.includes('確認用')));
  assert.equal(creates,1);
  assert.equal(failDetail,false);
  assert.equal(sql.prepare('select count(*) n from dishes_draft where price=870').get().n,1);
  const type=async (selector,text)=>page.$eval(selector,(el,value)=>{
    el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  },text);
  await edit('buta-kakuni-gohan');
  await type('#f-price','1460');
  interrupt='before';
  await click('#save');
  await page.waitForFunction(()=>document.querySelector('#save-notice')?.innerText.includes('未收到'));
  assert.equal(sql.prepare("select count(*) n from dishes_draft where id='buta-kakuni-gohan'").get().n,0);
  await edit('buta-kakuni-gohan');
  await click('#resume-dish');
  assert.equal(await value('f-price'),'1460');
  assert.equal((await save('buta-kakuni-gohan')).price,1460);
  await page.goto('https://local.test/admin/');
  await click('[data-tab="dishes"]');
  const del='[data-del="buta-kakuni-gohan"]';
  await click(del);
  await click(del);
  await click('#removed-list summary');
  await click('[data-restore="buta-kakuni-gohan"]');
  await page.waitForSelector(del);
  assert.equal(sql.prepare("select price from dishes_draft where id='buta-kakuni-gohan' and deleted=0").get().price,1460);
  await edit('buta-kakuni-men');
  await type('#f-price','1495');
  await click('[data-del-img="0"]');
  await click('.main details:has([data-revert="photo"]) summary');
  await click('[data-revert="photo"]');
  await page.waitForSelector('[data-del-img="0"]');
  assert.equal(await value('f-price'),'1495');
  await click('.main details:has([data-revert="draft"]) summary');
  await click('[data-revert="draft"]');
  await page.waitForSelector('#new-dish');
  assert.equal(sql.prepare("select count(*) n from dishes_draft where id='buta-kakuni-men'").get().n,0);
  await click('#new-dish');
  await page.select('#f-cat','dessert');
  await type('#f-name','通信確認');
  await type('#f-price','885');
  interrupt='after';
  await click('#save');
  await page.waitForFunction(()=>document.querySelector('#save-notice')?.innerText.includes('未收到'));
  await page.reload();
  await click('[data-tab="dishes"]');
  await click('#new-dish');
  await click('#resume-dish');
  await click('#save');
  await page.waitForFunction(()=>document.querySelector('#f-name')?.value==='通信確認' && !document.querySelector('#save').disabled && !document.querySelector('#save-notice').textContent);
  assert.equal(sql.prepare('select count(*) n from dishes_draft where price=885').get().n,1);
  assert.equal(creates,3);
  await page.goto('https://local.test/admin/');
  await click('[data-tab="todos"]');
  const input='#todos form input';
  await page.waitForSelector(input);
  await type(input,'retry task');
  interrupt='after';
  await click('#todos form button[type=submit]');
  await page.waitForSelector('#todos form input:enabled');
  await page.reload();
  await click('[data-tab="todos"]');
  await page.waitForSelector(input);
  assert.equal(await page.$eval(input,e=>e.value),'retry task');
  await click('#todos form button[type=submit]');
  await page.waitForFunction(()=>document.querySelector('#todos form input')?.value==='');
  assert.equal(sql.prepare("select count(*) n from manager_todos where title='retry task'").get().n,1);
  const id=sql.prepare("select id from manager_todos where title='retry task'").get().id;
  const remove='#todos [data-id="'+id+'"] [data-remove]';
  await click(remove);
  await click('#undo-todo');
  await page.waitForSelector(remove);
  console.log('OK: offline resume, lost acknowledgements, dish restore and todo undo');
  const schedule=async()=>{
    await click('[data-tab="more"]');
    await click('[data-tab="schedule"]');
    await page.waitForSelector('[data-audit-new="close"]');
  };
  await schedule();
  await type('[data-audit-new="close"]','closing check');
  interrupt='after';
  await click('[data-audit-add="close"]');
  await page.waitForSelector('[data-audit-add="close"]:enabled');
  await page.reload();
  await schedule();
  assert.equal(await page.$eval('[data-audit-new="close"]',e=>e.value),'closing check');
  await click('[data-audit-add="close"]');
  await page.waitForFunction(()=>document.querySelector('[data-audit-new="close"]')?.value==='');
  const checks=sql.prepare("select id from schedule_templates where title='closing check'").all();
  assert.equal(checks.length,1);
  const check='[data-audit="'+checks[0].id+'"]';
  await click(check);
  await page.waitForSelector(check+':checked:enabled');
  await click('[data-audit-del="'+checks[0].id+'"]');
  await click('#undo-audit');
  await page.waitForSelector(check+':checked');
  console.log('OK: interrupted checklist creation and recovery of completed work');
  assert.deepEqual(errors,[]);
  await edit('gyu-bara-gohan');
  await type('#f-price','1440');
  const concurrent=await worker.fetch(new Request('https://local.test/api/dishes/gyu-bara-gohan',{
    method:'PATCH', headers:{cookie:'mnk_sess=trial','content-type':'application/json'},
    body:JSON.stringify({price:1550})
  }),env);
  assert.equal(concurrent.status,200);
  await click('#save');
  await page.waitForFunction(()=>document.querySelector('#save-notice')?.innerText.includes('已被更新'));
  assert.equal(await value('f-price'),'1440');
  await edit('gyu-bara-gohan');
  assert.equal(await value('f-price'),'1550');
  assert.equal(await page.$('#resume-dish'),null);
  assert.ok((await page.$eval('#saved-local pre',el=>el.textContent)).includes('1440'));
  assert.deepEqual(errors,[['/api/dishes/gyu-bara-gohan',409]]);
  console.log('OK: restore photo, discard one draft and compare stale device input');
  console.log('OK: hidden dish, language switches, multiline ingredients and draft isolation');
} finally {await browser.close();sql.close()}
