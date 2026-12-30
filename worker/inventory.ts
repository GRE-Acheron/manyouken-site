// Stock is owned by inventory_items. Named locations are reconstructed from
// signed movements in thousandths. The remainder has no assigned location.
const snapshot = async (db:D1Database) => {
  const [items,locations,balances,logs] = await db.batch<any>([
    db.prepare(`SELECT id,name,unit,qty,threshold,kind,updated_at,c.details,c.mark,c.rev,
      (SELECT title FROM manager_todos WHERE id=json_extract(c.details,'$.todo') AND done=0 AND archived=0) AS pendingTitle,
      COALESCE((SELECT id FROM inventory_log WHERE item_id=i.id ORDER BY rowid DESC LIMIT 1),'') AS version
      FROM inventory_items i LEFT JOIN stock_cards c ON c.item_id=i.id WHERE kind IN ('ingredient','supply') ORDER BY name`),
    db.prepare('SELECT id,name FROM stock_locations ORDER BY name'),
    db.prepare(`SELECT item_id,place,sum(amount) AS balance FROM (
      SELECT item_id,location AS place,change_milli AS amount FROM stock_operations JOIN inventory_log ON id=log_id
      UNION ALL
      SELECT item_id,destination,amount_milli FROM stock_operations JOIN inventory_log ON id=log_id WHERE destination<>''
    ) WHERE place<>'' GROUP BY item_id,place`),
    db.prepare(`SELECT item_id,delta,qty_after,reason,at,operation,location,destination,amount_milli
      FROM inventory_log LEFT JOIN stock_operations ON log_id=id ORDER BY inventory_log.rowid DESC LIMIT 100`)
  ]);
  for (const item of items.results) {
    item.card = item.details ? JSON.parse(item.details) : {mode:'count',spots:[],hint:'',buy:'',pack:0};
    delete item.details;
    item.rev ??= 0;
    item.mark ??= 'unknown';
    if (['empty','ordered'].includes(item.mark) || (item.mark==='low'&&!item.card.todo)) item.mark='watch';
    const total = Math.round(item.qty*1000);
    item.at = Object.fromEntries(balances.results.filter(b=>b.item_id===item.id).map(b=>[b.place,b.balance]));
    item.at[''] = total - Object.values<number>(item.at).reduce((a,b)=>a+b,0);
    if (total/1000!==item.qty || !Number.isSafeInteger(total) || Object.values<number>(item.at).some(n=>n<0))
      throw Error('Invalid inventory balance');
  }
  return {items:items.results,locations:locations.results,logs:logs.results};
};

const quantity = (n:unknown):n is number => typeof n==='number' && n>=0 && n<=999999999 && Math.round(n*1000)/1000===n;
const clean = (s:unknown)=>typeof s==='string'?s.normalize('NFKC').trim():'';

export async function inventory(req:Request, db:D1Database, json:(body:unknown)=>Response,
  fail:(status:number,code:string,message:string)=>Response, randomId:(n:number)=>string) {
  const bad = (message:string)=>fail(400,'BAD_STOCK',message);
  const stale = ()=>fail(409,'STOCK_CHANGED','记录已变动，请刷新并核对流水');
  if (req.method==='GET' && new URL(req.url).searchParams.has('summary')) {
    const counts=await db.prepare(`SELECT
      count(CASE WHEN mark='low' AND json_extract(details,'$.todo') IS NOT NULL THEN 1 END) AS needed,
      count(CASE WHEN mark IN ('watch','ordered','empty') OR (mark='low' AND json_extract(details,'$.todo') IS NULL) THEN 1 END) AS watch
      FROM stock_cards WHERE COALESCE(json_extract(details,'$.hidden'),0)=0`).first();
    return json({ok:true,...counts});
  }
  if (req.method==='GET') return json({ok:true,...await snapshot(db)});
  if (req.method!=='POST') return bad('不支持此操作');
  const b = await req.json().catch(()=>null) as any;
  const name = clean(b?.name);
  const id = randomId(12);
  if (b?.op==='card' || b?.op==='mark') {
    const update = b.op==='mark';
    const itemId = b.item || id;
    if (typeof itemId!=='string' || (update && !b.item)) return bad('请选择物资');
    const previous = b.item ? await db.prepare(`SELECT i.name, i.unit, c.* FROM inventory_items i
      LEFT JOIN stock_cards c ON c.item_id=i.id WHERE i.id=? AND kind IN ('supply','ingredient')`).bind(itemId).first<any>() : null;
    if (b.item && (!previous || b.rev!==(previous.rev??0))) return stale();
    const old = previous?.details ? JSON.parse(previous.details) : {mode:'count',spots:[],hint:'',buy:'',pack:0};
    const details = update ? old : {
      ...old,mode:b.mode,spots:b.spots,hint:clean(b.hint),buy:clean(b.buy),pack:b.pack,
      category:clean(b.category)||'其他',priority:b.priority??1,
      action:b.action??'buy',custom:clean(b.custom)
    };
    if (!update && (details.category.length>30 || ![0,1,2].includes(details.priority) ||
        !['buy','make','custom'].includes(details.action) || details.custom.length>120 ||
        (details.action==='custom' && !details.custom))) return bad('请核对品类、重要程度和自定义待办');
    if (b.item && details.mode!==old.mode) return bad('不可更改已有物资的计量方式');
    if (!['simple','count'].includes(details.mode) || !Array.isArray(details.spots) ||
        details.hint.length>120 || details.buy.length>12 || !quantity(details.pack) ||
        (details.pack && !details.buy)) return bad('请检查位置、采购单位和包装规格');
    if (details.spots.length) {
      const places = await db.prepare('SELECT id FROM stock_locations').all<any>();
      if (details.spots.some((s:unknown)=>!places.results.some(p=>p.id===s))) return bad('请核对位置');
    }
    let mark = update ? b.mark : previous?.mark??'unknown';
    if (update && !['ok','watch','low','hide','restore'].includes(mark)) return bad('请选择物资状态');
    const priorTask=old.todo;
    const pending=previous?.mark==='low' && !!priorTask;
    if (update && mark==='hide' && pending) return bad('请先处理关联待办，再移除物品');
    if (update && (mark==='hide'||mark==='restore')) {
      details.hidden=mark==='hide';
      mark=previous.mark??'unknown';
    } else if (details.hidden) return bad('请先恢复物品');
    if (update && mark==='low' && pending) return json({ok:true,id:itemId,rev:previous.rev});
    const createTask=update && mark==='low' && !details.hidden && b.mark==='low';
    if (createTask) details.todo='stock-'+randomId(12);
    if (update && mark==='watch') delete details.todo;
    if (update && mark==='ok' && !pending && previous.mark!=='ok') delete details.todo;
    const taskTitle=details.action==='custom'?details.custom.split('{物品}').join(previous?.name??name):
      (details.action==='make'?'制作':'购买')+(previous?.name??name);
    if (taskTitle.length>200) return bad('自定义待办过长，请缩短');
    const unit = clean(b.unit);
    const threshold = details.mode==='simple'?0:b.threshold;
    if (!update && (!quantity(threshold) || (!b.item && (!name || name.length>1300 || !unit || unit.length>10 ||
        !['supply','ingredient'].includes(b.kind))))) return bad('请检查名称、单位和补货线');
    if (!b.item) {
      const names=name.split(/\r?\n/).map(clean).filter(Boolean);
      if (!names.length || names.length>20 || names.some(n=>n.length>60))
        return bad('一次最多 20 行，每个名称不超过 60 字');
      if (details.action==='custom' && names.some(n=>details.custom.split('{物品}').join(n).length>200))
        return bad('自定义待办过长，请缩短');
      const writes=names.flatMap(label=>{
        const card=b.autoAction===true ? {...details,action:
          ['点心','甜点','甜品'].includes(details.category)||label==='豆瓣酱'?'make':'buy'} : details;
        const key=randomId(12);
        return [
          db.prepare(`INSERT INTO inventory_items(id,name,unit,threshold,kind,auto_soldout,updated_by)
            SELECT ?,?,?,?,?,0,'manager' WHERE NOT EXISTS
            (SELECT 1 FROM inventory_items WHERE name=? COLLATE NOCASE AND kind IN ('ingredient','supply')) RETURNING id`)
            .bind(key,label,unit,threshold,b.kind,label),
          db.prepare(`INSERT INTO stock_cards(item_id,details,mark,rev,stamp)
            SELECT id,?,'unknown',1,? FROM inventory_items WHERE id=?`)
            .bind(JSON.stringify(card),randomId(12),key)
        ];
      });
      const results=await db.batch<any>(writes);
      const ids=names.map((_,n)=>results[2*n].results[0]?.id).filter(Boolean);
      const skipped=names.filter((_,n)=>!results[2*n].results.length);
      if (!ids.length) return fail(409,'DUPLICATE','这些物资均已登记，未覆盖原有设置');
      return json({ok:true,id:ids[0],added:ids.length,skipped});
    }
    const writes = [];
    const stamp = randomId(12);
    writes.push(db.prepare(`INSERT INTO stock_cards(item_id,details,mark,rev,stamp)
      SELECT id,?,?,1,? FROM inventory_items WHERE id=? AND
      COALESCE((SELECT rev FROM stock_cards WHERE item_id=?),0)=?
      ON CONFLICT(item_id) DO UPDATE SET details=excluded.details,mark=excluded.mark,rev=rev+1,stamp=excluded.stamp
      RETURNING item_id`).bind(JSON.stringify(details),mark,stamp,itemId,itemId,b.rev??0));
    if (!update) writes.push(db.prepare(`UPDATE inventory_items SET threshold=?,unit=? WHERE id=?
      AND EXISTS(SELECT 1 FROM stock_cards WHERE item_id=? AND stamp=?)`).bind(threshold,details.mode==='simple'&&unit&&unit.length<=10?unit:previous.unit,itemId,itemId,stamp));
    // The stamp is unique to this successful revision. Losing a race must not create or close a task.
    const guard='EXISTS(SELECT 1 FROM stock_cards WHERE item_id=? AND stamp=?)';
    if (createTask) {
      writes.push(db.prepare(`INSERT INTO manager_todos(id,title) SELECT ?,? WHERE ${guard}`)
        .bind(details.todo,taskTitle,itemId,stamp));
    } else if (pending && update && mark!=='low') {
      writes.push(db.prepare(`UPDATE manager_todos SET done=?,archived=? WHERE id=? AND ${guard}`)
        .bind(Number(mark==='ok'),Number(mark==='watch'),priorTask,itemId,stamp));
    } else if (pending && !update && (old.action!==details.action || old.custom!==details.custom)) {
      writes.push(db.prepare(`UPDATE manager_todos SET title=? WHERE id=? AND ${guard}`)
        .bind(taskTitle,priorTask,itemId,stamp));
    }
    const results = await db.batch(writes);
    if (!results[0].results.length) return stale();
    return json({ok:true,id:itemId,rev:b.rev+1,task:createTask?taskTitle:null});
  }
  if (b?.op==='item' || b?.op==='location') {
    if (!name || name.length>60 || name==='未分配') return bad('请填写有效名称');
    const unit = clean(b.unit);
    if (b.op==='item' && (!unit || unit.length>10 || !quantity(b.threshold) || !['ingredient','supply'].includes(b.kind)))
      return bad('请检查单位、类别和补货线');
    const row = b.op==='location' ?
      await db.prepare('INSERT OR IGNORE INTO stock_locations(id,name) VALUES (?,?) RETURNING id').bind(id,name).first() :
      await db.prepare(`INSERT INTO inventory_items(id,name,unit,threshold,kind,auto_soldout,updated_by)
        SELECT ?,?,?,?,?,0,'manager' WHERE NOT EXISTS
        (SELECT 1 FROM inventory_items WHERE name=? COLLATE NOCASE AND kind IN ('ingredient','supply')) RETURNING id`)
        .bind(id,name,unit,b.threshold,b.kind,name).first();
    return row ? json({ok:true,id}) : fail(409,'DUPLICATE','已有同名记录，请刷新核对');
  }
  if (!['count','receive','use','loss','move'].includes(b?.op) || !quantity(b.amount) ||
      (b.op!=='count' && !b.amount) || typeof b.key!=='string' || !/^[a-f0-9-]{32,36}$/.test(b.key))
    return bad('请检查操作和数量，最多三位小数');
  const reason = clean(b.reason);
  if (!reason || reason.length>200) return bad('请填写流水说明，限 200 字');
  const dest = b.op==='move' ? b.destination : '';
  const request = JSON.stringify([b.item,b.version,b.op,b.location,dest,b.amount,reason]);
  const prior = await db.prepare('SELECT request FROM stock_operations WHERE log_id=?').bind(b.key).first<any>();
  if (prior) return prior.request===request ? json({ok:true,replay:true}) : stale();
  const {items,locations} = await snapshot(db);
  const item = items.find(i=>i.id===b.item);
  if (!item || item.version!==b.version) return stale();
  if (item.card.mode==='simple' || item.card.todo || item.card.hidden) return bad('简易物资只需标记余量');
  if (b.rev!==undefined && b.rev!==item.rev) return stale();
  const valid = (v:unknown)=>v==='' || locations.some(l=>l.id===v);
  if (!valid(b.location) || !valid(dest) || (b.op==='move' && dest===b.location)) return bad('请核对存放位置');
  const before = item.at[b.location]??0;
  const amount = Math.round(b.amount*1000);
  const change = b.op==='count' ? amount-before : b.op==='receive' ? amount : -amount;
  if (before+change<0) return bad('该位置库存不足，请先盘点');
  const delta = b.op==='move' ? 0 : change/1000;
  const after = (Math.round(item.qty*1000)+(b.op==='move'?0:change))/1000;
  if (!quantity(after)) return bad('总量超出范围');
  const at = new Date().toISOString();
  // The conditional insert serializes concurrent writes. The other statements
  // only run for this new row; a duplicate key rolls back the entire batch.
  const [insert] = await db.batch([
    db.prepare(`INSERT INTO inventory_log(id,item_id,delta,qty_after,reason,at,by_user)
      SELECT ?,id,?,?,?,?,'manager' FROM inventory_items WHERE id=? AND qty=? AND COALESCE((SELECT rev FROM stock_cards WHERE item_id=inventory_items.id),0)=? AND
      COALESCE((SELECT id FROM inventory_log WHERE item_id=? ORDER BY rowid DESC LIMIT 1),'')=? RETURNING id`)
      .bind(b.key,delta,after,reason,at,item.id,item.qty,item.rev,item.id,item.version),
    db.prepare(`INSERT INTO stock_operations(log_id,operation,location,destination,amount_milli,change_milli,request)
      SELECT id,?,?,?,?,?,? FROM inventory_log WHERE id=? AND at=?`)
      .bind(b.op,b.location,dest,amount,change,request,b.key,at),
    db.prepare(`UPDATE inventory_items SET qty=?,updated_at=?,updated_by='manager'
      WHERE id=? AND EXISTS(SELECT 1 FROM inventory_log WHERE id=? AND at=?)`).bind(after,at,item.id,b.key,at),
    db.prepare(`UPDATE stock_cards SET mark='unknown',rev=rev+1 WHERE item_id=? AND
      (?='receive' OR (?='count' AND mark IN ('low','empty'))) AND EXISTS(SELECT 1 FROM inventory_log WHERE id=? AND at=?)`)
      .bind(item.id,b.op,b.op,b.key,at)
  ]);
  return insert.results.length ? json({ok:true}) : stale();
}
