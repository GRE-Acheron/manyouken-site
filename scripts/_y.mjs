const b='https://manyouken-site.zmy2118673613.workers.dev';
const l=await fetch(b+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({passphrase:'MANYOUKEN2026'})});
const ck=l.headers.get('set-cookie').split(';')[0];
const r=await fetch(b+'/api/dishes',{method:'POST',headers:{cookie:ck,'content-type':'application/json'},body:JSON.stringify({cat:'set',price:0})});
console.log('status', r.status, (await r.text()).slice(0,200));
