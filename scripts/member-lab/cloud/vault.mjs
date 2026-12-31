import {DurableObject} from 'cloudflare:workers';
import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
const hash=value=>createHash('sha256').update(value).digest('hex');
const day=stamp=>new Date(stamp+9*3600000).toISOString().slice(0,10);

export class Archive extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY, captured INTEGER NOT NULL, digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS chunks(id TEXT NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(id,part))');
  }
  list(){
    return this.sql.exec('SELECT * FROM snapshots ORDER BY captured DESC').toArray();
  }
  read(id){
    const entry=this.sql.exec('SELECT * FROM snapshots WHERE id=?',id).toArray()[0];
    if(!entry)return null;
    const value=this.sql.exec('SELECT data FROM chunks WHERE id=? ORDER BY part',id).toArray().map(x=>x.data).join('');
    if(hash(value)!==entry.digest)throw Error('Snapshot readback failed');
    return value;
  }
  async capture(stamp,manual){
    const id=(manual?'manual-':'daily-')+day(stamp);
    if(this.read(id))return id;
    const value=await this.env.SOURCE.capture();
    const {header,wrapped,iv,body}=JSON.parse(value);
    if(header?.format!==1||header.store!=='trial1'||day(header.captured)!==day(stamp)||
       !wrapped||!iv||!body||value.length>12000000)throw Error('Invalid snapshot');
    this.ctx.storage.transactionSync(()=>{
      if(this.read(id))return;
      this.sql.exec('INSERT INTO snapshots VALUES(?,?,?)',id,header.captured,hash(value));
      for(let i=0;i<value.length;i+=400000){
        this.sql.exec('INSERT INTO chunks VALUES(?,?,?)',id,i,value.slice(i,i+400000));
      }
      if(this.read(id)!==value)throw Error('Snapshot incomplete');
      // Only prune our own verified archive, never any source records.
      for(const old of this.list().filter(x=>x.id.startsWith(manual?'manual-':'daily-')).slice(manual?3:30)){
        this.sql.exec('DELETE FROM chunks WHERE id=?',old.id);
        this.sql.exec('DELETE FROM snapshots WHERE id=?',old.id);
      }
    });
    return id;
  }
}
const archive=env=>env.ARCHIVE.getByName('trial1');
export default {
  async scheduled(event,env){await archive(env).capture(event.scheduledTime,false)},
  async fetch(req,env){
    const path=new URL(req.url).pathname;
    const deny=()=>new Response(null,{status:404});
    if(req.method!=='POST'||req.headers.has('Origin'))return deny();
    const auth=req.headers.get('authorization')||'';
    if(!/^Bearer [0-9a-f]{64}$/.test(auth)||!timingSafeEqual(Buffer.from(hash(auth.slice(7))),Buffer.from(env.ACCESS_DIGEST)))return deny();
    const db=archive(env);
    const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    if(path==='/capture')return Response.json({id:await db.capture(Date.now(),true)},{headers});
    if(path==='/list')return Response.json(await db.list(),{headers});
    if(/^\/(daily|manual)-\d{4}-\d{2}-\d{2}$/.test(path)){
      const result=await db.read(path.slice(1));
      if(result)return new Response(result,{headers:{...headers,'content-type':'application/octet-stream'}});
    }
    return deny();
  }
};
