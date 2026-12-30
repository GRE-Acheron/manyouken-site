/** Run after build: node scripts/check-late-menu.mjs (set CHROME_PATH outside Windows).
 * Requests are answered from dist or the fixture below, never from a live store.
 */
import puppeteer from 'puppeteer-core';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';

const root = resolve('dist');
const read = f => JSON.parse(readFileSync(f,'utf8'));
const release = existsSync('src/data/release.json') ? read('src/data/release.json').id : null;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const browser = await puppeteer.launch({executablePath:process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try {
  for (const lang of read('src/data/site.json').languages) {
    const page = await browser.newPage();
    page.setDefaultTimeout(6000);
    await page.setViewport({width:320,height:720,isMobile:true,hasTouch:true});
    await page.setRequestInterception(true);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    const id = 'buta-kakuni-gohan';
    const button = '[data-dish-id="'+id+'"]';
    const item = {id,name:'Trial',countText:'2 pcs',desc:'New recipe',price:1430,statusLabel:'Sold out',src:'/images/dish/buta-kakuni-men.jpg'};
    let send;
    const gate = new Promise(done=>{send=done});
    page.on('request',async req=>{
      const u = new URL(req.url());
      if (u.origin !== 'https://local.test') return req.abort();
      if (u.pathname === '/api/public/menu') {
        await gate;
        return req.respond({contentType:'application/json',body:JSON.stringify({ok:true,releaseId:release,items:[item]})});
      }
      const f = resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
      if (!f.startsWith(root+sep) || !existsSync(f)) return req.abort();
      return req.respond({contentType:types[extname(f)] || 'application/octet-stream',body:readFileSync(f)});
    });
    await page.goto('https://local.test/'+lang.path+'/menu/staple/',{waitUntil:'domcontentloaded'});
    await page.click(button);
    await page.waitForSelector('dialog[open]');
    send();
    await page.waitForFunction(()=>document.querySelector('dialog[open] [data-dd=title]')?.textContent.includes('Trial'));
    for (let open=0;open<2;open++) {
      if (open) await page.click(button);
      const state = await page.evaluate(selector=>{
        const btn=document.querySelector(selector);
        const dlg=document.querySelector('dialog[open]');
        const card=btn.closest('.dish-card');
        return {card:card.innerText,dialog:dlg.innerText,label:btn.getAttribute('aria-label'),
          images:[card.querySelector('img'),dlg.querySelector('[data-dd=media] img')].map(i=>i.getAttribute('src'))};
      },button);
      for (const text of [state.card,state.dialog]) {
        for (const field of [item.name,item.countText,item.statusLabel,item.desc]) assert.ok(text.includes(field),lang.code+' '+field);
        assert.ok(text.replace(/\D/g,'').endsWith('1430') || text.replace(/[,\.\s]/g,'').includes('1430'));
      }
      assert.ok(state.label.includes(item.name));
      assert.deepEqual(state.images,[item.src,item.src]);
      await page.keyboard.press('Escape');
    }
    assert.deepEqual(errors,[]);
    console.log(lang.code,'OK');
    await page.close();
  }
} finally {
  await browser.close();
}
