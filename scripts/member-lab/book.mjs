import {DatabaseSync} from 'node:sqlite';
import {createBook} from './ledger.mjs';
export {COST} from './ledger.mjs';
export function openBook(file=':memory:'){
  const db=new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;');
  return createBook(db);
}
