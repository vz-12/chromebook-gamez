#!/usr/bin/env node
/* ===========================================================================
   THE BUG REPORTS, FROM HERE — `npm run bugs -- <command>`  (src/bug.js; the
   same reports as the /bugs/ page)

     list                 the open reports, newest first (the default)
       --status <s>       open, fixed, wontfix, dupe or all
       --days N           only the last N days
       --find <words>     only those with the words (in the report, the note,
                          the sector, the pilot, the kind or the version), or #12
       --limit N          how many (default 50)
     show <id>            one report, whole: its errors, its run, its browser
     fixed <id>           marked FIXED          (each with --note <text> for a
     wontfix <id>         marked WON'T FIX       note beside it, and --by <name>
     dupe <id>            marked DUPLICATE       for whose name stands as
     reopen <id>          open again             having marked it)
     note <id> <text>     a note, and nothing else changed
     delete <id>          gone for good (spam, or something personal in it)

   Like `npm run survey`, nothing runs without --remote (the live database)
   or --local (wrangler dev's; add --persist-to <dir> if yours lives
   elsewhere): without either, the SQL is printed.
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { listSql, countsSql, oneSql, markSql, deleteSql, idOf, line, detail, countsLine } from './lib/bugs-sql.mjs';

const args = process.argv.slice(2);
const flag = f => { const i = args.indexOf(f); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = f => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const REMOTE = flag('--remote'), LOCAL = flag('--local'), PERSIST = opt('--persist-to');
const die = m => { console.error('bugs: ' + m); process.exit(1); };
const where = REMOTE ? ' (live)' : ' (local)';

// one statement list to wrangler as one plain line, and its rows back
function run(sql) {
  const line1 = sql.replace(/\s+/g, ' ').trim();
  if (/["%]/.test(line1)) die('a statement with a double quote or a percent sign cannot go on the command line');
  const a = ['wrangler', 'd1', 'execute', 'voidrunner', REMOTE ? '--remote' : '--local', '--command', line1, '--yes', '--json'];
  if (PERSIST) a.push('--persist-to', PERSIST);
  const r = process.platform === 'win32'
    ? spawnSync(['npx', ...a].map(s => (/[\s"]/.test(s) ? '"' + s.replace(/"/g, '\\"') + '"' : s)).join(' '), { encoding: 'utf8', shell: true, maxBuffer: 16 << 20 })
    : spawnSync('npx', a, { encoding: 'utf8', maxBuffer: 16 << 20 });
  const at = (r.stdout || '').indexOf('[');
  let out = null;
  try { out = at < 0 ? null : JSON.parse(r.stdout.slice(at)); } catch (e) {}
  if (!Array.isArray(out) || !out.every(x => x && x.success !== false))
    die((r.stderr || r.stdout || 'wrangler failed').trim().split('\n').slice(-6).join('\n'));
  return out.flatMap(x => x.results || []);
}
const live = () => REMOTE || LOCAL;
function show(sql) {
  console.log(sql);
  console.log('\n(printed only: add --remote for the live database, --local for wrangler dev\'s)');
  process.exit(0);
}

const MARKS = { fixed: 'fixed', fix: 'fixed', wontfix: 'wontfix', dupe: 'dupe', duplicate: 'dupe', reopen: 'open', open: 'open' };
const status = opt('--status'), days = opt('--days'), find = opt('--find'), limit = opt('--limit');
const note = opt('--note'), by = opt('--by');
const [cmd = 'list', a1, ...rest] = args;
try {
  if (cmd === 'list') {
    if (a1) die('not understood: ' + args.slice(1).join(' '));
    const q = { status: status || 'open', days: days || 0, find: find || '', limit: limit || 50 };
    const sql = listSql(q);
    if (!live()) show(sql);
    const rows = run(sql), n = Math.max(1, Math.min(500, Math.floor(Number(q.limit)) || 50));
    console.log('BUG REPORTS' + where + ' · ' + countsLine(run(countsSql({ days: q.days })))
      + (Number(q.days) > 0 ? ' · last ' + q.days + ' days' : '') + '\n'
      + q.status.toUpperCase() + (q.find ? ' with "' + q.find + '"' : '') + ': ' + Math.min(rows.length, n) + (rows.length > n ? '+' : ''));
    for (const r of rows.slice(0, n)) console.log(line(r));
    if (rows.length > n) console.log('… and more: --limit ' + (n * 2) + ', or --find to narrow it');
  } else if (cmd === 'show') {
    const sql = oneSql(a1);
    if (!live()) show(sql);
    const r = run(sql)[0];
    if (!r) die('no report #' + idOf(a1) + where);
    console.log(detail(r));
  } else if (MARKS[cmd] || cmd === 'note') {
    const o = { by: by || undefined };
    if (cmd === 'note') { o.note = [note, ...rest].filter(x => x != null).join(' '); if (!o.note) die('note <id> <text>'); }
    else { o.status = MARKS[cmd]; if (note != null) o.note = note; if (rest.length) die('not understood: ' + rest.join(' ') + ' (a note goes after --note)'); }
    const sql = markSql(a1, o);
    if (!live()) show(sql);
    const r = run(sql)[0];
    if (!r) die('no report #' + idOf(a1) + where);
    console.log(line(r) + (r.note ? '\n       note: ' + r.note : ''));
  } else if (cmd === 'delete') {
    const id = idOf(a1);
    if (!live()) show(deleteSql(id));
    const r = run(oneSql(id))[0];
    if (!r) die('no report #' + id + where);
    run(deleteSql(id));
    console.log('deleted' + where + ':\n' + line(r));
  } else {
    die('not understood: ' + cmd + '\n  list [--status s] [--days N] [--find words] [--limit N] | show <id> | fixed|wontfix|dupe|reopen <id> [--note text] [--by name] | note <id> <text> | delete <id>  [--remote | --local]');
  }
} catch (e) { die(e.message); }
