#!/usr/bin/env node
/* ===========================================================================
   PAYING THE CURRENCY BY HAND — `npm run pay -- <who> <amount> <reason> ["note"]`
   (the wallet is src/wallet.js)

     npm run pay -- notz 500 comp-2026-12-09 "SORRY ABOUT THE OUTAGE"
         pays the account `notz` 500, once for that reason: to its first
         profile, which every device signed in to it adds up
     npm run pay -- 0123abcd…(a pid) 500 comp-2026-12-09
         pays one profile, with or without an account
     npm run pay -- notz --list
         what the account holds, and its latest rows

   A reason pays once: run it twice and the second does nothing. Give each
   handout its own reason (what for, and the day). Everything paid here is
   'earned'; 'paid' is for money, which nothing takes yet.

   Without --remote or --local it only prints the SQL it would run. With one
   of them it runs it through wrangler against the `voidrunner` D1 database:
   --local is wrangler dev's copy, --remote is the live one. The SQL can also
   be pasted into the D1 console in Cloudflare's dashboard as it is.
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WALLET_SCHEMA, REASON, isPid } from '../src/wallet.js';

const args = process.argv.slice(2);
const flag = f => { const i = args.indexOf(f); if (i < 0) return false; args.splice(i, 1); return true; };
const REMOTE = flag('--remote'), LOCAL = flag('--local'), LIST = flag('--list');
const die = m => { console.error('pay: ' + m); process.exit(1); };
const q = s => "'" + String(s).replace(/'/g, "''") + "'";

const [who, amountS, reason, note = ''] = args;
if (!who) die('usage: npm run pay -- <account or pid> <amount> <reason> ["note"] [--remote|--local]');
// the profile paid: a pid as given, or an account's first profile
const pidSql = isPid(who) ? q(who)
  : `(SELECT pid FROM account_pids WHERE account = (SELECT id FROM accounts WHERE name = ${q(who.toLowerCase())}) ORDER BY linked LIMIT 1)`;
const pidsSql = isPid(who) ? `(${q(who)})`
  : `(SELECT pid FROM account_pids WHERE account = (SELECT id FROM accounts WHERE name = ${q(who.toLowerCase())}))`;

let sql;
if (LIST) {
  sql = `SELECT kind, SUM(amount) AS n, COUNT(*) AS rows FROM wallet WHERE pid IN ${pidsSql} GROUP BY kind;`;
} else {
  const amount = Number(amountS);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1000000) die('the amount is a whole number from 1 to 1,000,000');
  if (!reason || !REASON.test(reason)) die('a reason: lower case letters, digits and : . _ -, starting with a letter or digit');
  sql = WALLET_SCHEMA + '\n' +
    `INSERT OR IGNORE INTO wallet (pid, reason, amount, kind, note, at)
     SELECT ${pidSql}, ${q(reason)}, ${amount}, 'earned', ${q(String(note).slice(0, 80))}, ${Date.now()}
     WHERE ${pidSql} IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM wallet WHERE reason = ${q(reason)} AND pid IN ${pidsSql});`;
}

if (!REMOTE && !LOCAL) {
  console.log(sql);
  console.log('\n(printed only: add --remote for the live database, --local for wrangler dev\'s)');
  process.exit(0);
}
/* As grant.mjs: the SQL goes as a file (npx runs through the shell on
   Windows, which would split a --command at its spaces); a read goes as a
   one-line --command, since D1's import answers a file with no rows. */
const one = LIST;
const file = one ? null : join(tmpdir(), 'vr-pay-' + process.pid + '-' + Date.now() + '.sql');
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
  const rows = (out[0] && out[0].results) || [];
  if (!rows.length) console.log(who + ' holds nothing');
  for (const row of rows) console.log(`${row.kind.padEnd(7)} ${String(row.n).padStart(8)}  (${row.rows} rows)`);
} else {
  console.log('done: a reason already paid, or a name with no account, changes nothing (check with --list)');
}
