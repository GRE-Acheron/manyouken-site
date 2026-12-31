// Compiled for the isolated QA service only.
import worker,{MemberBook as BaseBook} from './worker.mjs';
import {createHash,timingSafeEqual,randomUUID} from 'node:crypto';
export {CounterTrial} from './worker.mjs';

export class MemberBook extends BaseBook {
  rehearse({version,store,tables}){
    if(this.env.STORE!=='smoke1'||version!==1||store!=='smoke1')throw Error('Wrong environment');
    const names=['accounts','plastic','ledger','requests'];
    const sql=this.sql;
    const rows=name=>sql.exec('SELECT * FROM '+name+' ORDER BY rowid').toArray();
    if(names.some(name=>rows(name).length))throw Error('Target is not empty');
    const report={};
    // Retain no data from the drill, even if verification fails.
    const rollback=new Error('Drill completed');
    try{
      this.ctx.storage.transactionSync(()=>{
        for(const name of names){
          const fields=sql.exec('PRAGMA table_info('+name+')').toArray().map(c=>c.name);
          const stmt='INSERT INTO '+name+' VALUES('+fields.map(()=>'?').join(',')+')';
          for(const row of tables[name])sql.exec(stmt,...fields.map(k=>row[k]));
          const copy=rows(name);
          if(JSON.stringify(copy)!==JSON.stringify(tables[name]))throw Error('Restore mismatch');
          report[name]=copy.length;
        }
        for(const a of tables.accounts){
          const member=this.book.detail(a.id);
          const expected=tables.ledger.filter(x=>x.member===a.id).reduce((n,e)=>n+e.units,0);
          if(member.balance!==expected)throw Error('Balance');
          if(a.guest&&this.book.view(a.guest).id!==a.id)throw Error('Guest');
        }
        for(const c of tables.plastic){
          const found=this.book.search(c.uid);
          if(c.active?found[0]?.id!==c.member:found.length!==0)throw Error('Physical');
        }
        const first=this.book.detail(tables.accounts[0].id);
        const input={op:'earn',request:randomUUID(),paid:1000,id:first.id,rev:first.rev};
        const after=this.book.apply(input);
        if(after.balance!==first.balance+1000||after.visits!==first.visits+1||!this.book.apply(input).replayed)throw Error('Write check');
        throw rollback;
      });
    }catch(e){if(e!==rollback)throw e}
    if(names.some(name=>rows(name).length))throw Error('Drill retained rows');
    return {...report,writeAndReplay:true,cleared:true};
  }
}
export default {
  async fetch(req,env){
    if(new URL(req.url).pathname!=='/rehearse')return worker.fetch(req,env);
    if(req.method!=='POST'||env.STORE!=='smoke1'||req.headers.has('Origin'))return new Response(null,{status:403});
    const auth=req.headers.get('authorization')||'';
    if(!/^Bearer [a-f0-9]{64}$/.test(auth)||!timingSafeEqual(Buffer.from(env.DIGEST),Buffer.from(createHash('sha256').update(auth.slice(7)).digest('hex'))))return new Response(null,{status:403});
    const db=env.BOOK.get(env.BOOK.newUniqueId());
    try{return Response.json(await db.rehearse(await req.json()),{headers:{'cache-control':'no-store'}})}
    catch{return new Response(null,{status:422})}
  }
};
