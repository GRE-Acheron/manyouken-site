import {DurableObject,WorkerEntrypoint} from 'cloudflare:workers';
import {Buffer} from 'node:buffer';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import QR from 'qrcode/lib/core/qrcode.js';
import {createBook} from '../ledger.mjs';

function qr(value){
  const m=QR.create(value,{errorCorrectionLevel:'M'}).modules;
  const size=m.size+8;
  let d='';
  for(let y=0;y<m.size;y++)for(let x=0;x<m.size;x++)
    if(m.get(y,x))d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
  return 'data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="608" height="608" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+d+'"/></svg>');
}
const fail=(status,error='请求无效')=>Response.json({error},{status});
const hash=s=>createHash('sha256').update(s).digest('hex');
// Only available over a Cloudflare service binding, never via public HTTP.
export class CounterTrial extends WorkerEntrypoint {
  async ticket(){
    if(this.env.STORE!=='trial1')throw Error('Trial unavailable');
    return this.env.BOOK.getByName('trial1').issueTicket();
  }
}
// Named binding only. No public request can select a store or supply a key.
export class TrialSnapshot extends WorkerEntrypoint {
  async capture(){
    if(this.env.STORE!=='trial1'||!this.env.RECOVERY_PUBLIC)throw Error('Backup disabled');
    return this.env.BOOK.getByName('trial1').encryptedSnapshot();
  }
}
export class MemberBook extends DurableObject{
  constructor(ctx,env){
    super(ctx,env);
    const sql=this.sql=ctx.storage.sql;
    this.book=createBook({exec:q=>sql.exec(q),transaction:fn=>ctx.storage.transactionSync(fn),
      prepare:q=>({get:(...a)=>sql.exec(q,...a).toArray()[0],all:(...a)=>sql.exec(q,...a).toArray(),run:(...a)=>sql.exec(q,...a)})});
    sql.exec('CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY, expires INTEGER)');
    sql.exec('CREATE TABLE IF NOT EXISTS tickets(digest TEXT PRIMARY KEY, expires INTEGER)');
  }
  async encryptedSnapshot(){
    if(this.env.STORE!=='trial1')throw Error('Trial only');
    const tables={};
    for(const name of ['accounts','plastic','ledger','requests']){
      tables[name]=this.sql.exec('SELECT * FROM '+name+' ORDER BY rowid').toArray();
    }
    const encoder=new TextEncoder();
    const captured=Date.now();
    const bytes=encoder.encode(JSON.stringify({version:1,store:'trial1',captured,tables}));
    if(bytes.length>8000000)throw Error('Snapshot size limit');
    const algo={name:'RSA-OAEP',hash:'SHA-256'};
    const pub=await crypto.subtle.importKey('jwk',JSON.parse(this.env.RECOVERY_PUBLIC),algo,false,['wrapKey']);
    const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const header={format:1,store:'trial1',captured};
    const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(JSON.stringify(header))},key,bytes);
    const wrapped=await crypto.subtle.wrapKey('raw',key,pub,{name:'RSA-OAEP'});
    const base64=data=>Buffer.from(data).toString('base64');
    return JSON.stringify({header,iv:base64(iv),wrapped:base64(wrapped),body:base64(body)});
  }
  issueTicket(){
    const key=randomBytes(32).toString('hex');
    this.sql.exec('DELETE FROM tickets WHERE expires<=?',Date.now());
    this.sql.exec('INSERT INTO tickets VALUES(?,?)',hash(key),Date.now()+60000);
    return key;
  }
  session(){
    const token=randomBytes(32).toString('hex');
    this.sql.exec('DELETE FROM sessions WHERE expires<=?',Date.now());
    this.sql.exec('INSERT INTO sessions VALUES(?,?)',hash(token),Date.now()+14400000);
    return Response.json({token,store:this.env.STORE});
  }
  async fetch(req){
    const {origin,pathname:p}=new URL(req.url);
    const data=await req.json();
    const b=this.book;
    try{
      if(p==='/claim'||p==='/card'){
        if(!/^[a-f0-9]{48}$/.test(data?.key)||typeof data.key!=='string')return fail(400);
        if(p==='/claim')return Response.json({key:b.claim(data.key,data.proof)});
        const a=b.view(data.key);
        return Response.json({...a,qr:qr(a.code)});
      }
      if(p==='/ticket'){
        if(typeof data.key!=='string'||!/^[a-f0-9]{64}$/.test(data.key))return fail(403);
        const ok=this.sql.exec('DELETE FROM tickets WHERE digest=? AND expires>? RETURNING digest',hash(data.key),Date.now()).toArray();
        return ok.length?this.session():fail(403);
      }
      const digest=hash(req.headers.get('Authorization').slice(7));
      if(p==='/session'||p==='/backup'){
        if(!timingSafeEqual(Buffer.from(digest),Buffer.from(this.env.DIGEST)))return fail(403);
        if(p==='/backup'){
          const tables={};
          for(const table of ['accounts','plastic','ledger','requests']){
            tables[table]=this.sql.exec('SELECT * FROM '+table+' ORDER BY rowid').toArray();
          }
          return Response.json({version:1,store:data.sample===true?'smoke1':this.env.STORE,tables});
        }
        return this.session();
      }
      if(!this.sql.exec('SELECT 1 FROM sessions WHERE digest=? AND expires>?',digest,Date.now()).toArray().length)
        return fail(403,'请重新打开云端会员试用');
      if(p==='/end'){
        this.sql.exec('DELETE FROM sessions WHERE digest=?',digest);
        return Response.json({ok:true});
      }
      if(p==='/resolve')return Response.json(b.resolve(data.request));
      if(p==='/find')return Response.json(b.search(data.q));
      const a=p==='/lookup'?b.lookup(data.code):p==='/member'?b.detail(data.id):b.apply(data);
      if(a?.claim)a.qr=qr(origin+'/#claim='+a.claim);
      return Response.json(a);
    }catch(e){return fail(400,/^[一-龥]/.test(e.message)?e.message:'invalid')}
  }
}
async function route(req,env){
  const {pathname:p,origin}=new URL(req.url);
  if(req.method==='GET')return env.ASSETS.fetch(req);
  if(req.method!=='POST'||!['/claim','/card','/lookup','/resolve','/save','/find','/member','/session','/ticket','/backup','/end'].includes(p))return fail(404);
  if(req.headers.has('Origin')&&req.headers.get('Origin')!==origin)return fail(403);
  if(req.headers.get('Content-Type')!=='application/json'||!req.headers.has('Content-Length')||Number(req.headers.get('Content-Length'))>8192)return fail(413);
  if(!['/claim','/card','/ticket'].includes(p)&&!/^Bearer [a-f0-9]{64}$/.test(req.headers.get('Authorization')))return fail(403,'请重新打开云端会员试用');
  const sample=p==='/backup' && (await req.clone().json()).sample===true;
  return env.BOOK.getByName(sample?'smoke1':env.STORE).fetch(req);
}
export default {async fetch(req,env){
  let response;
  try{const r=await route(req,env);
    response=new Response(r.body,r);
    const h=response.headers;
    h.set('Cache-Control','no-store');
    h.set('Referrer-Policy','no-referrer');
    h.set('X-Robots-Tag','noindex, nofollow');
    h.set('X-Content-Type-Options','nosniff');
    h.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")}catch{return fail(400)}
  return response;
}};
