import {DatabaseSync} from 'node:sqlite';
import {createBook} from '../ledger.mjs';
import assert from 'node:assert/strict';

export function verifySnapshot({tables,version}){
  assert.equal(version,1);
  const db=new DatabaseSync(':memory:');
  const book=createBook(db);
  db.exec('PRAGMA foreign_keys=ON; BEGIN');
  for(const name of ['accounts','plastic','ledger','requests']){
    const cols=db.prepare('PRAGMA table_info('+name+')').all().map(x=>x.name);
    const insert=db.prepare('INSERT INTO '+name+' VALUES('+cols.map(()=>'?').join(',')+')');
    for(const row of tables[name])insert.run(...cols.map(c=>row[c]));
    const copy=db.prepare('SELECT * FROM '+name+' ORDER BY rowid').all();
    if(JSON.stringify(copy)!==JSON.stringify(tables[name]))throw Error('Restore mismatch in '+name);
  }
  db.exec('COMMIT');
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
  for(const a of tables.accounts){
    const detail=book.detail(a.id);
    const history=tables.ledger.filter(e=>e.member===a.id);
    for(const [field,k] of [['balance','units'],['spent','paid'],['visits','visits']]){
      assert.equal(detail[field],history.reduce((n,e)=>n+e[k],0));
    }
    if(a.guest)assert.equal(book.view(a.guest).id,a.id);
    if(detail.uid)assert.equal(book.search(detail.uid)[0].id,a.id);
  }
  for(const card of tables.plastic){
    const result=book.search(card.uid);
    if(card.active)assert.equal(result[0]?.id,card.member);
    else assert.equal(result.length,0);
  }
  db.close();
}
