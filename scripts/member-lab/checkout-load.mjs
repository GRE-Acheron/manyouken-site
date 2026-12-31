// Synthetic only. No network or path to the live database.
import {DatabaseSync} from 'node:sqlite';
import {createBook} from './ledger.mjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const db=new DatabaseSync(':memory:');
const book=createBook(db);
db.exec(`WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<5000)
INSERT INTO accounts(id,name,guest,code,created) SELECT i,'guest-'||i,'key-'||i,'MYK-'||printf('%024x',i),1 FROM n;
WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<20)
INSERT INTO ledger(member,kind,units,paid,visits,memo,at)
SELECT accounts.id,'earn',1500,1500,1,'',n.i FROM accounts CROSS JOIN n;`);
assert.equal(book.detail(1).balance,30000);
const tests={
  recent:()=>book.search(''),
  lookup:id=>book.lookup('MYK-'+id.toString(16).padStart(24,'0')),
  view:id=>book.view('key-'+id),
  earn:id=>book.apply({id,op:'earn',paid:1000,request:randomUUID(),rev:0})
};
for(const [name,test] of Object.entries(tests)){
  const times=[];
  for(let i=1;i<=60;i++){
    const id=67*i;
    const t=performance.now();const result=test(id);times.push(performance.now()-t);
    if(name==='recent')assert.equal(result.length,25);
    else assert.equal(result.balance,name==='earn'?31000:30000);
  }
  times.sort((a,b)=>a-b);
  console.log(name,'local p95',times[56].toFixed(2),'ms');
}
db.close();
