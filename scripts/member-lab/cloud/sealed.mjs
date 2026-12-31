// Pre-launch only. No guest, staff, write, export, or restore endpoints.
import {DurableObject} from 'cloudflare:workers';
import {createHash,timingSafeEqual} from 'node:crypto';
import {ledgerSchema} from '../ledger.mjs';

export class MemberBook extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    ctx.storage.sql.exec(ledgerSchema);
  }
  counts(){
    return this.ctx.storage.sql.exec(`SELECT
      (SELECT count(*) FROM accounts) AS accounts,
      (SELECT count(*) FROM plastic) AS plastic,
      (SELECT count(*) FROM ledger) AS ledger,
      (SELECT count(*) FROM requests) AS requests`).one();
  }
}
export default {
  async fetch(req,env){
    const deny=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
    if(req.method!=='POST'||new URL(req.url).pathname!=='/ready'||req.headers.has('Origin'))return deny();
    const auth=req.headers.get('Authorization')||'';
    if(!/^Bearer [a-f0-9]{64}$/.test(auth))return deny();
    const digest=createHash('sha256').update(auth.slice(7)).digest('hex');
    if(!timingSafeEqual(Buffer.from(digest),Buffer.from(env.READINESS_DIGEST)))return deny();
    const counts=await env.BOOK.getByName('live1').counts();
    return Response.json({mode:'sealed',counts},{headers:{'Cache-Control':'no-store'}});
  }
};
