#!/usr/bin/env node
/* ===========================================================================
   GIVING A PACK BY HAND — `npm run pack -- <who> <pack> <reason>`
   (the packs are src/packs.js and src/pack-items.js; pay.mjs is its twin
   for the currency)

     npm run pack -- notz celebration-y1 refund-dev-cosmetics-2026-12-07
         gives the account `notz` one YEAR 1 CELEBRATION PACK, once for that
         reason: to its first profile, which every device signed in to the
         account holds and opens (an account holds every pack of every profile
         it has played on)
     npm run pack -- 0123abcd…(a pid) og-y1 comp-2026-12-09
         gives one profile a pack, with or without an account
     npm run pack -- notz --list
         the packs the account holds, opened or waiting
     npm run pack -- --kinds
         every pack there is

   A reason gives once: run it twice and the second does nothing. Give each
   handout its own reason (what for, and the day). The reason is the pack's
   row, so a pack cannot be given twice by a retry; it is the same rule a
   door of the calendar follows.

   Without --remote or --local it only prints the SQL it would run. With one
   of them it runs it through wrangler against the `voidrunner` D1 database:
   --local is wrangler dev's copy, --remote is the live one. The SQL can also
   be pasted into the D1 console in Cloudflare's dashboard as it is.
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isPid, REASON } from '../src/wallet.js';
import { PACKS_SCHEMA } from '../src/packs.js';
import { PACKS } from '../src/pack-items.js';

const args = process.argv.slice(2);
const flag = f => { const i = args.indexOf(f); if (i < 0) return false; args.splice(i, 1); return true; };
const REMOTE = flag('--remote'), LOCAL = flag('--local'), LIST = flag('--list'), KINDS = flag('--kinds');
const die = m => { console.error('pack: ' + m); process.exit(1); };
const q = s => "'" + String(s).replace(/'/g, "''") + "'";

if (KINDS) {
  for (const [k, P] of Object.entries(PACKS)) console.log(k.padEnd(16) + P.n);
  process.exit(0);
}

const [who, kind, reason] = args;
if (!who) die('usage: npm run pack -- <account or pid> <pack> <reason> [--remote|--local]   (--kinds lists the packs)');
// the profile given the pack: a pid as given, or an account's first profile
const pidSql = isPid(who) ? q(who)
  : `(SELECT pid FROM account_pids WHERE account = (SELECT id FROM accounts WHERE name = ${q(who.toLowerCase())}) ORDER BY linked LIMIT 1)`;
const pidsSql = isPid(who) ? `(${q(who)})`
  : `(SELECT pid FROM account_pids WHERE account = (SELECT id FROM accounts WHERE name = ${q(who.toLowerCase())}))`;

let sql;
if (LIST) {
  sql = `${PACKS_SCHEMA}\n` +
    `SELECT kind, reason, datetime(at / 1000, 'unixepoch') AS given, CASE WHEN opened IS NULL THEN 'waiting' ELSE 'opened' END AS state ` +
    `FROM packs WHERE pid IN ${pidsSql} ORDER BY at;`;
} else {
  if (!Object.prototype.hasOwnProperty.call(PACKS, kind || '')) die(`no such pack "${kind || ''}": run with --kinds for the list`);
  if (!reason || !REASON.test(reason)) die('a reason: lower case letters, digits and : . _ -, starting with a letter or digit');
  // the same insert as src/packs.js givePack: once for a reason across the account's profiles
  sql = `${PACKS_SCHEMA}\n` +
    `INSERT OR IGNORE INTO packs (id, pid, kind, reason, at)
     SELECT lower(hex(randomblob(12))), ${pidSql}, ${q(kind)}, ${q(reason)}, ${Date.now()}
     WHERE ${pidSql} IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM packs WHERE reason = ${q(reason)} AND pid IN ${pidsSql});`;
}

if (!REMOTE && !LOCAL) {
  console.log(sql);
  console.log('\n(printed only: add --remote for the live database, --local for wrangler dev\'s)');
  process.exit(0);
}
/* As pay.mjs: the SQL goes as a file (npx runs through the shell on Windows,
   which would split a --command at its spaces); a read goes as a one-line
   --command, since D1's import answers a file with no rows. */
const file = LIST ? null : join(tmpdir(), 'vr-pack-' + process.pid + '-' + Date.now() + '.sql');
if (file) writeFileSync(file, sql);
const a = ['wrangler', 'd1', 'execute', 'voidrunner', REMOTE ? '--remote' : '--local',
           ...(file ? ['--file', file] : ['--command', sql.replace(/\s+/g, ' ')]), '--json', '--yes'];
const r = process.platform === 'win32'
  ? spawnSync(['npx', ...a].map(s => (/[\s"()*,<>=]/.test(s) ? '"' + s.replace(/"/g, '\\"') + '"' : s)).join(' '), { encoding: 'utf8', shell: true })
  : spawnSync('npx', a, { encoding: 'utf8' });
if (file) rmSync(file, { force: true });
const at = (r.stdout || '').indexOf('[');
let out = null;
try { out = at < 0 ? null : JSON.parse(r.stdout.slice(at)); } catch (e) {}
if (!Array.isArray(out) || !out.every(x => x && x.success !== false))
  die((r.stderr || r.stdout || 'wrangler failed').trim().split('\n').slice(-6).join('\n'));
if (LIST) {
  const rows = (out[out.length - 1] && out[out.length - 1].results) || [];
  if (!rows.length) console.log(who + ' holds no packs');
  for (const row of rows) console.log(`${row.kind.padEnd(16)} ${row.state.padEnd(8)} ${row.given}  ${row.reason}`);
} else {
  console.log('done: a reason already given, or a name with no account, changes nothing (check with --list)');
}
