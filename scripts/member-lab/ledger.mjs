import {randomBytes} from 'node:crypto';

const token = () => randomBytes(24).toString('hex');
const valid = (yes,message) => { if (!yes) throw new Error(message); };
const text = (value,max=64) => {
  valid(typeof value==='string' && value.trim().length<=max,'请核对文字长度');
  return value.trim();
};
function integer(n,min=0,max=9999999){
  valid(Number.isSafeInteger(n) && n>=min && n<=max,'请核对金额或数量');
  return n;
}
export const COST=7000;


export const ledgerSchema=`
    CREATE TABLE IF NOT EXISTS accounts(
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, kana TEXT, contact TEXT, note TEXT,
      rev INTEGER NOT NULL DEFAULT 0, claim TEXT UNIQUE, expiry INTEGER,
      guest TEXT UNIQUE, code TEXT UNIQUE, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS plastic(
      uid TEXT PRIMARY KEY, member INTEGER REFERENCES accounts(id), kind TEXT NOT NULL,
      serial TEXT UNIQUE, active INTEGER NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS one_card ON plastic(member) WHERE active=1;
    CREATE TABLE IF NOT EXISTS ledger(
      id INTEGER PRIMARY KEY, member INTEGER NOT NULL REFERENCES accounts(id),
      kind TEXT NOT NULL, units INTEGER NOT NULL, paid INTEGER NOT NULL, visits INTEGER NOT NULL,
      memo TEXT NOT NULL, reversal INTEGER UNIQUE REFERENCES ledger(id), at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS by_member ON ledger(member,id);
    CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, body TEXT NOT NULL, member INTEGER NOT NULL);
    CREATE VIEW IF NOT EXISTS totals AS
      SELECT member,sum(units) balance,sum(paid) spent,sum(visits) visits FROM ledger GROUP BY member;
  `;

export function createBook(db){
  db.exec(ledgerSchema);
  const one=(q,...args)=>db.prepare(q).get(...args);
  const run=(q,...args)=>db.prepare(q).run(...args);
  const all=(q,...args)=>db.prepare(q).all(...args);
  function transaction(fn){
    if(db.transaction)return db.transaction(fn);
    db.exec('BEGIN IMMEDIATE');
    try {const result=fn();db.exec('COMMIT');return result;}
    catch(e){db.exec('ROLLBACK');throw e;}
  }
  function summary(id){
    const a=one(`SELECT a.id,a.name,a.kana,a.contact,a.note,a.rev,a.created,
      coalesce(t.balance,0) balance,coalesce(t.spent,0) spent,coalesce(t.visits,0) visits,
      p.kind,p.serial,p.uid FROM accounts a LEFT JOIN totals t ON t.member=a.id
      LEFT JOIN plastic p ON p.member=a.id AND p.active=1 WHERE a.id=?`,id);
    valid(a,'会员不存在');
    return a;
  }
  const reversible=id=>one(`SELECT * FROM ledger WHERE member=? AND reversal IS NULL
    AND id NOT IN (SELECT reversal FROM ledger WHERE reversal IS NOT NULL) ORDER BY id DESC LIMIT 1`,id);
  function detail(id){
    const a=summary(id);
    a.history=all('SELECT * FROM ledger WHERE member=? ORDER BY id DESC LIMIT 30',id);
    a.undo=reversible(id)?.id;
    const {claim,expiry,guest}=one('SELECT claim,expiry,guest FROM accounts WHERE id=?',id);
    a.claim=expiry>Date.now()?claim:null;
    a.linked=!!guest;
    return a;
  }
  function search(q=''){
    q=text(q,120);
    if(/^MYK-/i.test(q)){
      const row=one('SELECT id FROM accounts WHERE code=?',q);
      return row?[summary(row.id)]:[];
    }
    const card=one(`SELECT member AS id FROM plastic WHERE active=1 AND uid=?`,q.toUpperCase());
    if(card)return [summary(card.id)];
    if(/^WYX-/i.test(q)||one('SELECT uid FROM plastic WHERE uid=?',q.toUpperCase()))return [];
    const id=/^\d+$/.test(q)?Number(q):-1;
    return all(`SELECT id,name,kana FROM accounts WHERE id=? OR instr(lower(name),lower(?)) OR instr(lower(kana),lower(?))
      ORDER BY id=? DESC,id DESC LIMIT 25`,id,q,q,id).map(x=>summary(x.id));
  }
  function apply(data){
    return transaction(()=>{
      const {request,op}=data;
      valid(typeof request==='string' && /^[\w-]{16,64}$/.test(request),'请重新打开收银页');
      const old=one('SELECT * FROM requests WHERE id=?',request);
      const body=JSON.stringify(data);
      if(old){
        valid(old.body===body,'同一笔操作内容有变，请刷新');
        return {...detail(old.member),replayed:true};
      }
      let id=data.id;
      const profile=()=>[text(data.name),text(data.kana??''),text(data.contact??'',120),text(data.note??'',300)];
      if(op==='open'){
        const fields=profile();
        valid(fields[0],'请填写称呼');
        id=one('INSERT INTO accounts(name,kana,contact,note,claim,expiry,created) VALUES(?,?,?,?,?,?,?) RETURNING id',
          ...fields,token(),Date.now()+600000,Date.now()).id;
      }
      const a=summary(integer(id,1,Number.MAX_SAFE_INTEGER));
      valid(op==='open'||data.rev===a.rev,'另一台设备已更新该会员，请刷新核对');
      const entry=(kind,units,paid=0,visits=0,memo='',reversal=null)=>{
        valid(Number.isSafeInteger(units) && a.balance+units>=0,'可用积分不足，未扣点');
        run('INSERT INTO ledger(member,kind,units,paid,visits,memo,reversal,at) VALUES(?,?,?,?,?,?,?,?)',
          id,kind,units,paid,visits,memo,reversal,Date.now());
      };
      if(op==='open'||op==='earn'){
        const paid=integer(data.paid,op==='open'?0:1);
        if(paid) entry('earn',paid,paid,1);
        if(op==='open' && integer(data.gift??0)) entry('gift',data.gift,0,0,'开卡赠点');
      } else if(op==='use'){
        const n=integer(data.qty,1,9999);
        entry('use',-COST*n,0,0,'兑换 '+n+' 份');
      } else if(op==='adjust'){
        const memo=text(data.memo,160);
        const units=integer(data.units,-9999999);
        valid(units && memo,'请填调整点数和原因');
        entry('adjust',units,0,0,memo);
      } else if(op==='undo'){
        const prev=reversible(id);
        valid(prev && data.target===prev.id,'该笔已变化，请刷新');
        entry('undo',-prev.units,-prev.paid,-prev.visits,'撤回 #'+prev.id,prev.id);
      } else if(op==='profile'){
        const fields=profile();
        valid(fields[0],'请填写称呼');
        run('UPDATE accounts SET name=?,kana=?,contact=?,note=? WHERE id=?',...fields,id);
      } else if(op==='reissue'){
        run('UPDATE accounts SET guest=NULL,code=NULL,claim=?,expiry=? WHERE id=?',token(),Date.now()+600000,id);
      } else if(op==='bind'||op==='loss'){
        if(op==='loss')valid(a.uid,'没有生效中的实体卡');
        run('UPDATE plastic SET active=0 WHERE member=?',id);
        if(op==='bind'){
          const uid=text(data.uid).toUpperCase(),kind=data.kind;
          valid(/^[A-Z0-9-]{4,48}$/.test(uid)&&!uid.startsWith('MYK-')&&['standard','edition'].includes(kind),'请核对卡号及卡面');
          valid(!uid.startsWith('WYX-')||/^WYX-T1-[A-F0-9]{32}$/.test(uid),'请使用本次试用的实体卡');
          const serial=kind==='edition'?text(data.serial,24).toUpperCase():null;
          valid(kind!=='edition'||serial,'请填典藏编号');
          valid(!one('SELECT uid FROM plastic WHERE uid=? OR serial=?',uid,serial),'卡号或典藏编号已用过');
          run('INSERT INTO plastic VALUES(?,?,?,?,1)',uid,id,kind,serial);
          if(integer(data.gift??0))entry('gift',data.gift,0,0,'实体卡赠点');
        }
      } else throw Error('操作无效');
      run('UPDATE accounts SET rev=rev+1 WHERE id=?',id);
      run('INSERT INTO requests VALUES(?,?,?)',request,body,id);
      return detail(id);
    });
  }
  function claim(key){
    return transaction(()=>{
      const guest=token();
      const row=one('UPDATE accounts SET claim=NULL,expiry=NULL,guest=?,code=?,rev=rev+1 WHERE claim=? AND expiry>? RETURNING id',
        guest,'MYK-'+token().slice(0,24),key,Date.now());
      valid(row,'invalid');
      return guest;
    });
  }
  function view(key){
    const a=one(`SELECT a.id,a.name,a.code,coalesce(t.balance,0) balance FROM accounts a
      LEFT JOIN totals t ON t.member=a.id WHERE guest=?`,key);
    valid(a,'invalid');
    a.history=all('SELECT kind,units,at FROM ledger WHERE member=? ORDER BY id DESC LIMIT 20',a.id);
    return a;
  }
  return {apply,claim,view,search,detail,close:()=>db.close()};
}
