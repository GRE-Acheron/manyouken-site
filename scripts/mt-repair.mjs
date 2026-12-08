import fs from 'node:fs';
const B='https://manyouken-site.zmy2118673613.workers.dev';
const LANGS=process.argv.slice(2).length?process.argv.slice(2):['ko'];
const log=(...a)=>{const l=a.join(' ');console.log(l);fs.appendFileSync('docs/mt-repair.log',l+'\n');};
const li=await fetch(B+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({passphrase:'LIN'})});
const cookie=(li.headers.get('set-cookie')||'').split(';')[0];
const H={'content-type':'application/json',cookie};
const items=(await (await fetch(B+'/api/dishes',{headers:H})).json()).items??[];
let ok=0,fail=0,dishes=0;
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
for(const d of items){
  const ja=String(d.desc?.ja??'').trim();
  if(!ja) continue;
  const desc={...(d.desc??{})}; let changed=false;
  for(const l of LANGS){
    let done=false;
    for(let k=0;k<3&&!done;k++){
      try{
        const r=await fetch(B+'/api/translate',{method:'POST',headers:H,body:JSON.stringify({text:ja,to:l,force:true,googleOnly:true})});
        if(r.status===200){const j=await r.json();if(j.ok&&j.text){desc[l]=j.text;ok++;done=true;changed=true;}}
        else await sleep(6000);
      }catch{ await sleep(3000); }
      if(!done) await sleep(1500);
    }
    if(!done) fail++;
    await sleep(1500);
  }
  if(changed){await fetch(B+'/api/dishes/'+encodeURIComponent(d.id),{method:'PATCH',headers:H,body:JSON.stringify({desc})});dishes++;}
  if(dishes%20===0&&changed) log(`[${dishes}] ok=${ok} fail=${fail}`);
}
log(`DONE langs=${LANGS.join(',')} dishes=${dishes} ok=${ok} fail=${fail}`);
if(ok>50){const p=await fetch(B+'/api/publish',{method:'POST',headers:H,body:'{}'});log('publish '+p.status);}
