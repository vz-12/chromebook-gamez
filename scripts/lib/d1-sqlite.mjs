/* ===========================================================================
   A D1 database for tests, over Node's own SQLite (node:sqlite, Node 22.5+).

   Only the part of D1's API the Workers use: prepare, bind, first, run, all
   and batch. It is a real SQL engine, so constraints, ON CONFLICT and
   compare-and-swap UPDATEs behave as they do on Cloudflare (D1 is SQLite);
   only the network in between is missing. A batch runs as one transaction,
   as D1's does.

   D1's own limit is kept too: a statement may bind at most 100 values
   (?1 to ?100). SQLite allows far more, so without this check a query that
   grows with a list (every look in a pack, say) passes here and fails live.
   ========================================================================= */
import { DatabaseSync } from 'node:sqlite';

export const D1_MAX_BINDS = 100;
function d1Limit(text, args) {
  const top = Math.max(0, ...[...text.matchAll(/\?(\d+)/g)].map(m => +m[1]));
  if (args.length > D1_MAX_BINDS || top > D1_MAX_BINDS)
    throw new Error(`D1_ERROR: variable number must be between ?1 and ?${D1_MAX_BINDS} (this statement binds ${Math.max(args.length, top)}): SQLITE_ERROR`);
}

export function makeD1(file = ':memory:') {
  const sql = new DatabaseSync(file);
  const stmt = (text, args = []) => ({
    bind: (...a) => { d1Limit(text, a); return stmt(text, a); },
    _run() {
      const s = sql.prepare(text);
      // what returns rows (a SELECT, or RETURNING) hands them back in `results`, as D1's batch does
      if (/^\s*SELECT\b|\bRETURNING\b/i.test(text)) {
        const results = s.all(...args).map(r => ({ ...r }));
        const ch = Number(sql.prepare('SELECT changes() AS n').get().n);
        return { success: true, results, meta: { changes: /^\s*SELECT\b/i.test(text) ? 0 : ch } };
      }
      const r = s.run(...args);
      return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
    },
    async first(col) {
      const row = sql.prepare(text).get(...args);
      if (!row) return null;
      return col ? row[col] : { ...row };
    },
    async run() { return this._run(); },
    async all() { return { success: true, results: sql.prepare(text).all(...args).map(r => ({ ...r })) }; }
  });
  return {
    sql,
    prepare: text => stmt(text),
    async batch(list) {
      sql.exec('BEGIN');
      try {
        const out = list.map(s => s._run());
        sql.exec('COMMIT');
        return out;
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    },
    async exec(text) { sql.exec(text); return { count: 1 }; }
  };
}
