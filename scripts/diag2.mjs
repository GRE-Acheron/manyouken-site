import puppeteer from 'puppeteer-core';
const b='https://manyouken-site.zmy2118673613.workers.dev';
const br = await puppeteer.launch({ executablePath:'C://Program Files//Google//Chrome//Application//chrome.exe', headless:'new', args:['--disable-gpu'] });
const p = await br.newPage(); await p.setViewport({width:1440,height:1000});
await p.goto(b+'/admin/',{waitUntil:'networkidle2'});
await p.type('#passphrase','MANYOUKEN2026'); await p.click('button[type=submit]');
await new Promise(r=>setTimeout(r,4000));
const info = await p.evaluate(() => ({
  text: document.body.innerText.slice(0,300),
  classes: [...new Set([...document.querySelectorAll('main *')].map(e => e.className).filter(Boolean))].slice(0,15),
  html: document.querySelector('main')?.innerHTML.slice(0,300) ?? 'no main',
}));
console.log(JSON.stringify(info,null,1));
await br.close();
