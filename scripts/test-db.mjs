export function dbAdapter(sql) {
  return {
    prepare(query) {
      const stmt=sql.prepare(query);
      let args=[];
      return {
        bind(...values){args=values;return this;},
        first(){return stmt.get(...args)??null;},
        run(){return {meta:stmt.run(...args)};},
        all(){return {results:stmt.all(...args)};}
      };
    },
    batch(list){
      sql.exec('BEGIN');
      try {
        const result=list.map(stmt=>stmt.all());
        sql.exec('COMMIT');
        return result;
      } catch(error){sql.exec('ROLLBACK');throw error;}
    }
  };
}
