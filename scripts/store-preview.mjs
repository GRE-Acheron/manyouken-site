// Isolated preview only. Never used by the production entry point.
import site,{currentRole} from '../worker/index.ts';
const start=`<!doctype html><meta charset="utf-8"><title>万葉軒 · 内部试用</title>
<p>万葉軒 · 请从原电脑打开整站试用。</p><script>
const ticket=location.hash.slice(1);
history.replaceState(null,'','/preview');
if(ticket)fetch('/preview',{method:'POST',body:ticket}).then(r=>{
 if(r.ok)location.replace('/ja/');
 else document.querySelector('p').textContent='链接已失效，请重新打开整站试用。';
});</script>`;
async function route(req,env){
  const url=new URL(req.url);
  if(url.pathname==='/favicon.ico')return new Response(null,{status:204});
  if(url.pathname==='/preview'){
    if(req.method==='GET')return new Response(start,{headers:{'content-type':'text/html;charset=utf-8'}});
    if(req.method!=='POST'||req.headers.get('origin')!==url.origin||Number(req.headers.get('content-length')||999)>150)return new Response(null,{status:403});
    const ticket=await req.text();
    if(!/^\d{13}\.[0-9a-f]{64}$/.test(ticket))return new Response(null,{status:403});
    const [stamp,sig]=ticket.split('.');
    const enc=new TextEncoder();
    const key=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_PASSPHRASE),{name:'HMAC',hash:'SHA-256'},false,['verify']);
    if(Math.abs(Date.now()-Number(stamp))>90000||!await crypto.subtle.verify('HMAC',key,Uint8Array.from(sig.match(/../g),x=>parseInt(x,16)),enc.encode(stamp)))return new Response(null,{status:403});
    const res=await site.fetch(new Request(url.origin+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({passphrase:env.ADMIN_PASSPHRASE})}),env);
    if(!res.ok)return new Response(null,{status:403});
    const cookie=res.headers.get('set-cookie').replace(/Max-Age=\d+/,'Max-Age=14400');
    const sid=cookie.split(';')[0].split('=')[1];
    await env.DB.prepare('UPDATE sessions SET expires_at=? WHERE id=?').bind(new Date(Date.now()+14400000).toISOString(),sid).run();
    return new Response(null,{status:204,headers:{'set-cookie':cookie}});
  }
  if(!await currentRole(req,env))return new Response('Private preview',{status:403});
  return site.fetch(req,env);
}
export default {async fetch(req,env){
  const r=await route(req,env);
  const h=new Headers(r.headers);
  h.set('X-Robots-Tag','noindex, nofollow');
  h.set('Cache-Control','private, no-store');
  h.set('Referrer-Policy','no-referrer');
  h.set('X-Frame-Options','DENY');
  return new Response(r.body,{status:r.status,headers:h});
}};
