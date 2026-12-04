/* ===========================================================================
   BUG REPORTS — the test: `npm run test:bugs`  (src/bug.js; BUG REPORTS in
   index.html; scripts/bugs.mjs; /bugs/)

   The real Worker on a real SQLite database (scripts/lib/d1-sqlite.mjs), and
   the game booted in Node (scripts/lib/game-vm.mjs), its fetches carried to
   that same Worker:
     the route    from our own pages, as JSON; a guest by the save's id, or
                  signed in; what was written kept as written, less what
                  cannot be shown; where the game was held to plain values;
                  sent twice, kept once; nobody named; one save and one
                  address kept to a few a day
     the alert    BUG_WEBHOOK told of each new report, and only new ones
     an admin's   the list, by status, by words and by number, a page at a
                  time; marked off with a note and a name; deleted; the
                  count; the CSV; and nobody else's
     the tool     the SQL `npm run bugs` sends, run as it would be, and what
                  it prints
     the game     REPORT A BUG from the pause screen (B, or its button) and
                  from SETTINGS; the form takes every key while it is up;
                  where the run was, sent with it; the page's errors too;
                  offline it waits, and goes later, once; an admin's door on
                  the menu; and the run is the same run with a report as
                  without
   ========================================================================= */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeD1 } from './lib/d1-sqlite.mjs';
import { loadGame, canvasCalls } from './lib/game-vm.mjs';
import { listSql, countsSql, oneSql, markSql, deleteSql, line, detail, countsLine } from './lib/bugs-sql.mjs';
import { BUG_SCHEMA, CSV_HEAD, KINDS, TEXT_MAX, cleanText, cleanCtx, alertText } from '../src/bug.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const IDX = path.join(here, '..', 'index.html');

const worker = (await import('../src/index.js')).default;
const DB = makeD1();
const env = { DB, ASSETS: { fetch: () => new Response('asset') } };

let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('· ' + t);
const one = (q, ...p) => DB.sql.prepare(q).get(...p);
const all = (q, ...p) => DB.sql.prepare(q).all(...p);
const exec = sql => DB.sql.exec(sql);
const settle = () => new Promise(res => setTimeout(res, 20));

// what the Worker leaves to run after its answer (the alert), waited for
const waits = [];
const later = { waitUntil(p) { waits.push(p); } };
const drain = async () => { while (waits.length) await waits.shift(); };

let ipN = 0;
function device(ip) {
  const d = { cookie: '', ip: ip || '10.9.0.' + (++ipN) };
  d.raw = async (method, p, body, { origin = 'https://voidrunner.online', type = 'application/json', text } = {}) => {
    const headers = { 'cf-connecting-ip': d.ip };
    if (origin) headers.origin = origin;
    if (d.cookie) headers.cookie = 'vr_s=' + d.cookie;
    if (body !== undefined || text !== undefined) headers['content-type'] = type;
    const res = await worker.fetch(new Request('https://voidrunner.online' + p,
      { method, headers, body: text !== undefined ? text : body === undefined ? undefined : JSON.stringify(body) }), env, later);
    const m = /^vr_s=([^;]*)/.exec(res.headers.get('set-cookie') || '');
    if (m) d.cookie = m[1];
    return res;
  };
  d.call = async (method, p, body, o) => {
    const res = await d.raw(method, p, body, o);
    let data = null;
    try { data = await res.clone().json(); } catch (e) {}
    return { status: res.status, d: data, res };
  };
  return d;
}
async function signUp(name, ip) {
  const d = device(ip);
  const r = await d.call('POST', '/api/account', { op: 'register', name, pass: 'correct horse ' + name, pid: (++ipN).toString(16).padStart(32, 'a') });
  if (r.status !== 201) throw new Error('register ' + name + ': ' + r.status + ' ' + JSON.stringify(r.d));
  return d;
}
let ridN = 0;
const rid = () => (++ridN).toString(16).padStart(20, 'b');
const pid = n => n.toString(16).padStart(32, '0');
const CTX = { screen: 'pause', run: 'now', pilot: 'ember', mode: 'run', sector: 'The Grid', boss: '', wave: 4, level: 6, score: 1200,
              time: 251, kills: 80, seed: 77, coop: false, hard: false, ver: '2.1', beta: false, device: 'mouse',
              browser: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              size: '1366x768@1', fps: 58, fx: '9/12 effects', errors: [] };
const report = (over = {}) => Object.assign({ rid: rid(), pid: pid(1), kind: 'crash', text: 'The game froze when the boss spawned.', ctx: CTX }, over);

/* ---------------------------------------------------------------------- */
section('the route: reports in');
let firstId = 0;
{
  const d = device();
  const no = async (body, what, o, status = 404) => { const r = await d.call('POST', '/api/bug', body, o); ok(r.status === status, what, [r.status, r.d]); };
  await no(report(), 'from another site: 404', { origin: 'https://evil.example' });
  const plain = await d.call('POST', '/api/bug', undefined, { type: 'text/plain', text: JSON.stringify(report()) });
  ok(plain.status === 404, 'not as JSON: 404');
  await no(report({ rid: 'nope' }), 'no id of its own: 400', undefined, 400);
  await no(report({ pid: '' }), 'a guest with no save id: 400', undefined, 400);
  await no(report({ text: '  ok ' }), 'next to nothing written: 400', undefined, 400);
  await no([1], 'not an object: 400', undefined, 400);
  const big = await d.call('POST', '/api/bug', undefined, { text: JSON.stringify(report({ pad: 'x'.repeat(17000) })) });
  ok(big.status === 400, 'over 16 KB: 400');
  ok((await d.call('PUT', '/api/bug', report())).status === 404, 'PUT: 404');
  ok(one("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'bug_reports'").n === 0 || one('SELECT COUNT(*) AS n FROM bug_reports').n === 0,
     'and nothing kept of any of them');

  const r1 = report();
  const a = await d.call('POST', '/api/bug', r1);
  ok(a.status === 200 && a.d.kept === true && a.d.id > 0, 'a report: kept, and its number given', a.d);
  firstId = a.d.id;
  const again = await d.call('POST', '/api/bug', r1);
  ok(again.status === 200 && again.d.kept === true && again.d.id === a.d.id, 'sent again: the same number', again.d);
  ok(one('SELECT COUNT(*) AS n FROM bug_reports').n === 1, 'and kept once');
  const row = one('SELECT * FROM bug_reports WHERE id = ?', a.d.id);
  ok(row.status === 'open' && row.kind === 'crash' && row.text === r1.text && row.pilot === 'ember' && row.sector === 'THE GRID'
     && row.mode === 'run' && row.screen === 'pause' && row.ver === '2.1' && row.beta === 0 && row.device === 'mouse',
     'what it was and where the game was, in columns', row);
  const c = JSON.parse(row.ctx);
  ok(c.wave === 4 && c.seed === 77 && c.time === 251 && c.fps === 58 && /CrOS/.test(c.browser) && c.signedIn === false && !('pilot' in c),
     'and the rest as JSON, said once', c);
  ok(/^[0-9a-f]{24}$/.test(row.who) && !row.who.includes(pid(1).slice(-8)) && !row.ctx.includes(pid(1)), 'the player: a one-way hash, the save id nowhere', row.who);
  const b = await d.call('POST', '/api/bug', report({ kind: 'nonsense' }));
  ok(one('SELECT kind, who FROM bug_reports WHERE id = ?', b.d.id).kind === 'other', 'a kind there is not: other');
  ok(one('SELECT who FROM bug_reports WHERE id = ?', b.d.id).who === row.who, 'the same save: the same player');
  const other = await device().call('POST', '/api/bug', report({ pid: pid(2) }));
  ok(one('SELECT who FROM bug_reports WHERE id = ?', other.d.id).who !== row.who, 'another save: another');
}

section('the route: what was written, and where, held to plain values');
{
  const d = device();
  const text = 'line one\r\nline two\u0007\u202e\n\n\n\n\tline three   ';
  const r = await d.call('POST', '/api/bug', report({ pid: pid(3), text, kind: 'visual' }));
  ok(one('SELECT text FROM bug_reports WHERE id = ?', r.d.id).text === 'line one\nline two\n\n line three', 'lines kept; control characters, bidi overrides and runs of blank lines gone',
     one('SELECT text FROM bug_reports WHERE id = ?', r.d.id).text);
  ok(cleanText('x'.repeat(TEXT_MAX + 50)).length === TEXT_MAX, 'and no longer than ' + TEXT_MAX);
  const long = await d.call('POST', '/api/bug', report({ pid: pid(3), text: 'y'.repeat(5000) }));
  ok(one('SELECT length(text) AS n FROM bug_reports WHERE id = ?', long.d.id).n === TEXT_MAX, 'a longer one cut, not refused');
  const ctx = { pilot: 'EMBER<script>', sector: 'the  grid\n', wave: '4', seed: -1, time: 1e12, errors: Array.from({ length: 12 }, (_, i) => 'err ' + i + ' ' + 'z'.repeat(400)),
                browser: 'B'.repeat(500), evil: 'yes', size: '1366x768@1; DROP', device: 'toaster', ver: '<b>2</b>', screen: 'Pause!' };
  const s = await d.call('POST', '/api/bug', report({ pid: pid(3), ctx }));
  const row = one('SELECT * FROM bug_reports WHERE id = ?', s.d.id), c = JSON.parse(row.ctx);
  ok(row.pilot === '' && row.sector === 'THE GRID' && row.device === '' && row.ver === '' && row.screen === '', 'a pilot, version, device or screen out of form: left blank', row);
  ok(c.wave === 4 && c.seed === 0 && c.time === 7 * 86400 && c.size === '' && !('evil' in c), 'numbers counted and capped; what is not asked for, dropped', c);
  ok(c.errors.length === 8 && c.errors[0].startsWith('err 4') && c.errors.every(e => e.length <= 300) && c.browser.length === 200,
     'the last eight errors, each cut; the browser cut', c.errors.map(e => e.length));
  const shape = cleanCtx({});
  ok(Object.keys(shape).length === 25 && shape.errors.length === 0, 'an empty run: every field, blank', Object.keys(shape).length);
}

section('the route: signed in, counted by the account');
{
  const acct = await signUp('bug_player');
  const a = await acct.call('POST', '/api/bug', report({ pid: '' }));
  ok(a.status === 200 && a.d.kept, 'signed in, no save id needed', a.d);
  const b = await acct.call('POST', '/api/bug', report({ pid: pid(44) }));
  const w = all('SELECT who, ctx FROM bug_reports WHERE id IN (?, ?)', a.d.id, b.d.id);
  ok(w[0].who === w[1].who && JSON.parse(w[0].ctx).signedIn === true, 'one account, any save: one player, signed in', w);
}

section('the route: a few a day');
{
  exec('DELETE FROM auth_gate');
  const d = device();
  const got = [];
  for (let i = 0; i < 7; i++) got.push((await d.call('POST', '/api/bug', report({ pid: pid(50) }))).status);
  ok(got.slice(0, 6).every(s => s === 200) && got[6] === 429, 'one save: six a day, the seventh let go', got);
  const r = await d.call('POST', '/api/bug', report({ pid: pid(50) }));
  ok(r.status === 429 && r.d.kept === false, 'told so', r.d);
  ok((await d.call('POST', '/api/bug', report({ pid: pid(51) }))).status === 200, 'another save on the same address: kept');
  // one address: IP_MAX (60) a day, whoever sends them
  const room = device('10.99.0.1');
  let n = 0, st = 200;
  while (st === 200 && n < 80) { st = (await room.call('POST', '/api/bug', report({ pid: pid(1000 + n) }))).status; if (st === 200) n++; }
  ok(n === 60 && st === 429, 'one address (a classroom): sixty a day', n);
  exec(`UPDATE auth_gate SET until = 1`);
  ok((await room.call('POST', '/api/bug', report({ pid: pid(2000) }))).status === 200, 'a day later: kept again');
}

/* ---------------------------------------------------------------------- */
section('the alert: BUG_WEBHOOK');
{
  exec('DELETE FROM auth_gate');
  const realFetch = globalThis.fetch;
  const hooked = [];
  globalThis.fetch = async (url, o = {}) => { hooked.push({ url: String(url), type: (o.headers || {})['content-type'], body: o.body }); return new Response('ok'); };
  const d = device();
  await d.call('POST', '/api/bug', report({ pid: pid(60) }));
  await drain();
  ok(hooked.length === 0, 'no webhook set: nothing posted');
  env.BUG_WEBHOOK = 'https://discord.com/api/webhooks/1/x';
  const r1 = report({ pid: pid(60), text: '@everyone the shop sold me nothing, ' + 'w'.repeat(400) });
  const a = await d.call('POST', '/api/bug', r1);
  await drain();
  ok(hooked.length === 1 && hooked[0].url === env.BUG_WEBHOOK && hooked[0].type === 'application/json', 'a new report: posted', hooked);
  const body = JSON.parse(hooked[0].body);
  ok(body.content.startsWith('VOIDRUNNER bug report #' + a.d.id + ' (crash) · EMBER · THE GRID · wave 4 · pause · v2.1\n@everyone')
     && body.content.endsWith('…\nhttps://voidrunner.online/bugs/#' + a.d.id) && body.allowed_mentions.parse.length === 0,
     'its number, kind, where, the start of it and the link; nobody pinged', body);
  await d.call('POST', '/api/bug', r1);
  await drain();
  ok(hooked.length === 1, 'the same one sent again: not posted again');
  env.BUG_WEBHOOK = 'https://ntfy.sh/voidrunner-bugs';
  await d.call('POST', '/api/bug', report({ pid: pid(60), kind: 'sound', ctx: {} }));
  await drain();
  ok(hooked.length === 2 && /^text\/plain/.test(hooked[1].type) && /^VOIDRUNNER bug report #\d+ \(sound\)\n/.test(hooked[1].body), 'any other URL: plain text', hooked[1]);
  globalThis.fetch = async () => { throw new Error('down'); };
  const errs = console.error; console.error = () => {};
  const dn = await d.call('POST', '/api/bug', report({ pid: pid(60) }));
  await drain();
  console.error = errs;
  ok(dn.status === 200 && dn.d.kept, 'the webhook down: the report kept all the same');
  ok(alertText({ id: 3, kind: 'other', text: 'hi', sector: '', screen: '', ver: '', ctx: {} }, 'https://x.test') === 'VOIDRUNNER bug report #3 (other)\nhi\nhttps://x.test/bugs/#3',
     'with nothing known: just the number and the words');
  delete env.BUG_WEBHOOK;
  globalThis.fetch = realFetch;
}

/* ---------------------------------------------------------------------- */
section('an admin\'s: the list');
const admin = await signUp('bug_admin'), player = await signUp('bug_nobody'), guest = device();
exec(`UPDATE accounts SET perks = '["dev"]' WHERE name = 'bug_admin'`);
{
  for (const [who, name] of [[player, 'a player'], [guest, 'a guest']]) {
    for (const q of ['?list=1', '?count=1', '?export=1', '?list=1&status=all'])
      ok((await who.call('GET', '/api/bug' + q)).status === 404, name + ': ' + q + ' is a 404');
    ok((await who.call('POST', '/api/bug', { act: 'set', id: firstId, status: 'fixed' })).status === 404, name + ': marking one is a 404');
    ok((await who.call('POST', '/api/bug', { act: 'delete', id: firstId })).status === 404, name + ': deleting one is a 404');
  }
  ok(one('SELECT status FROM bug_reports WHERE id = ?', firstId).status === 'open', 'and nothing changed by them');
  const total = one('SELECT COUNT(*) AS n FROM bug_reports').n;
  const r = await admin.call('GET', '/api/bug?list=1');
  ok(r.status === 200 && r.d.status === 'open' && r.d.reports.length === 50 && r.d.more === true && r.d.counts.open === total,
     'the open ones, fifty at a time, and how many in all', [r.d.reports.length, r.d.more, r.d.counts, total]);
  ok(r.d.reports.every((x, i, A) => !i || A[i - 1].id > x.id), 'newest first');
  const x = r.d.reports.find(x => x.id === firstId) || (await admin.call('GET', '/api/bug?list=1&q=%23' + firstId)).d.reports[0];
  ok(x && x.id === firstId && x.pilot === 'ember' && x.ctx.wave === 4 && x.ctx.seed === 77 && x.status === 'open' && x.note === '' && typeof x.who === 'string',
     'each one whole, its run unpacked', x);
  const seen = new Set(r.d.reports.map(x => x.id));
  let page = r.d, pages = 1;
  while (page.more) { page = (await admin.call('GET', '/api/bug?list=1&before=' + page.reports[page.reports.length - 1].id)).d; pages++; page.reports.forEach(x => seen.add(x.id)); }
  ok(seen.size === total && pages === Math.ceil(total / 50), 'SHOW OLDER: every one once, page by page', [seen.size, total, pages]);
}

section('an admin\'s: found by words, by number, by time');
{
  const now = Date.now();
  const put = (o) => DB.sql.prepare(`INSERT INTO bug_reports (rid, at, who, kind, text, status, sector, pilot, ver, beta, ctx)
                                     VALUES (?, ?, 'w', ?, ?, 'open', ?, ?, ?, ?, '{}')`).run(rid(), o.at || now, o.kind || 'gameplay', o.text, o.sector || '', o.pilot || '', o.ver || '2.1', o.beta ? 1 : 0).lastInsertRowid;
  const pct = put({ text: 'The shop says 100% off but charges full price_1' });
  const old = put({ text: 'An old ghost in THE VAULT', sector: 'THE VAULT', at: now - 40 * 86400000 });
  const bet = put({ text: 'beta-only flicker', beta: true, ver: '2.2b' });
  const q = async (s) => (await admin.call('GET', '/api/bug?list=1&status=all&' + s)).d.reports.map(x => x.id);
  ok((await q('q=' + encodeURIComponent('100% off'))).join() === String(pct), 'a percent sign taken as itself', await q('q=100%25'));
  ok((await q('q=_1')).join() === String(pct), 'and an underscore');
  ok((await q('q=PRICE')).join() === String(pct), 'any case');
  ok((await q('q=vault')).includes(Number(old)), 'the sector searched too');
  ok((await q('q=%23' + old)).join() === String(old), '#N: that report', await q('q=%23' + old));
  ok((await q('q=' + old)).includes(Number(old)), 'and the bare number');
  ok(!(await q('days=30')).includes(Number(old)) && (await q('days=90')).includes(Number(old)), 'the last 30 days leave out a 40-day-old one; 90 keep it');
  const d30 = (await admin.call('GET', '/api/bug?list=1&days=30')).d.counts.open, d0 = (await admin.call('GET', '/api/bug?list=1')).d.counts.open;
  ok(d30 === d0 - 1, 'and the counts follow the period', [d30, d0]);
  ok(!(await q('beta=0&q=flicker')).length && (await q('q=flicker')).join() === String(bet), 'beta=0 leaves out beta builds\' reports');
  const inj = await admin.call('GET', '/api/bug?list=1&q=' + encodeURIComponent("x') OR 1=1 --"));
  ok(inj.status === 200 && inj.d.reports.length === 0, 'words that look like SQL are only words');
  exec(`DELETE FROM bug_reports WHERE id IN (${pct}, ${old}, ${bet})`);
}

section('an admin\'s: marked off, with a note, and deleted');
{
  const set = b => admin.call('POST', '/api/bug', Object.assign({ act: 'set' }, b));
  const r = await set({ id: firstId, status: 'fixed', note: '  Fixed in 2.2: the spawn\u0007 waits a frame.  ' });
  ok(r.status === 200 && r.d.report.status === 'fixed' && r.d.report.doneBy === 'bug_admin' && Math.abs(r.d.report.doneAt - Date.now()) < 5000
     && r.d.report.note === 'Fixed in 2.2: the spawn waits a frame.', 'FIXED, with a note: whose name, when, the note cleaned', r.d);
  const fixed = (await admin.call('GET', '/api/bug?list=1&status=fixed')).d;
  ok(fixed.reports.length === 1 && fixed.reports[0].id === firstId && fixed.counts.fixed === 1, 'and found under FIXED, gone from OPEN', fixed.counts);
  const n = await set({ id: firstId, note: 'x'.repeat(900) });
  ok(n.d.report.note.length === 500 && n.d.report.status === 'fixed', 'a note alone: the status kept, the note cut to 500');
  const op = await set({ id: firstId, status: 'open' });
  ok(op.d.report.status === 'open' && op.d.report.note.length === 500, 'OPEN AGAIN: back, its note kept');
  for (const s of ['wontfix', 'dupe']) ok((await set({ id: firstId, status: s })).d.report.status === s, s + ': marked');
  ok((await set({ id: firstId, status: 'gone' })).status === 400, 'a status there is not: 400');
  ok((await set({ id: firstId })).status === 400, 'nothing to change: 400');
  ok((await set({ id: firstId, note: 5 })).status === 400, 'a note not of words: 400');
  ok((await set({ id: 999999, status: 'fixed' })).status === 404, 'a report there is not: 404');
  ok((await admin.call('POST', '/api/bug', { act: 'explode', id: firstId })).status === 400, 'an act there is not: 400');
  const victim = (await guest.call('POST', '/api/bug', report({ pid: pid(70), text: 'my email is someone@example.com' }))).d.id;
  const del = await admin.call('POST', '/api/bug', { act: 'delete', id: victim });
  ok(del.status === 200 && del.d.deleted === true && !one('SELECT id FROM bug_reports WHERE id = ?', victim), 'DELETE: gone for good');
  ok((await admin.call('POST', '/api/bug', { act: 'delete', id: victim })).status === 404, 'deleted twice: 404');
  const elsewhere = await admin.call('POST', '/api/bug', { act: 'set', id: firstId, status: 'open' }, { origin: 'https://evil.example' });
  ok(elsewhere.status === 404 && one('SELECT status FROM bug_reports WHERE id = ?', firstId).status === 'dupe', 'an admin\'s cookie from another site marks nothing');
  await set({ id: firstId, status: 'open' });
}

section('an admin\'s: the count and the CSV');
{
  const c = await admin.call('GET', '/api/bug?count=1');
  ok(c.status === 200 && c.d.open === one("SELECT COUNT(*) AS n FROM bug_reports WHERE status = 'open'").n && c.d.week === one('SELECT COUNT(*) AS n FROM bug_reports').n,
     'open, and this week\'s', c.d);
  await admin.call('POST', '/api/bug', { act: 'set', id: firstId, note: 'say "hi", then\nleave' });
  const csv = await admin.raw('GET', '/api/bug?export=1');
  const text = await csv.text();
  ok(csv.status === 200 && /^text\/csv/.test(csv.headers.get('content-type')) && /attachment; filename="voidrunner-bugs-\d{4}-\d\d-\d\d\.csv"/.test(csv.headers.get('content-disposition')),
     'a CSV file, to download', [csv.headers.get('content-type'), csv.headers.get('content-disposition')]);
  const lines = text.split('\r\n');
  ok(lines[0] === CSV_HEAD.join(','), 'its header');
  ok(lines.length - 2 === one('SELECT COUNT(*) AS n FROM bug_reports').n && text.includes(',"say ""hi"", then\nleave",'), 'a row each (a note with a quote and a line break, quoted)', lines.length);
  ok(lines[1].startsWith(firstId + ','), 'oldest first');
}

/* ---------------------------------------------------------------------- */
section('the tool: the SQL npm run bugs sends');
{
  const run = text => { const parts = text.split(';\n').filter(Boolean); exec(parts.slice(0, -1).join(';\n') + ';'); return all(parts[parts.length - 1]); };
  const api = (await admin.call('GET', '/api/bug?list=1')).d.reports.map(x => x.id);
  const rows = run(listSql({}));
  ok(rows.slice(0, 50).map(x => x.id).join() === api.join() && rows.length === 51, 'the same list the page gets (and one more, to tell there are more)');
  const found = run(listSql({ status: 'all', find: 'shop sold' }));
  ok(found.length >= 1 && found.every(x => /shop sold/.test(x.text)), 'found by words', found.length);
  ok(run(listSql({ status: 'all', find: '#' + firstId }))[0].id === firstId, 'and by number');
  ok(run(listSql({ status: 'all', find: "x') OR 1=1; DROP TABLE bug_reports; --" })).length === 0 && one('SELECT COUNT(*) AS n FROM bug_reports').n > 0,
     'words that look like SQL are only words');
  const counts = run(countsSql({}));
  ok(counts.find(c => c.status === 'open').n === (await admin.call('GET', '/api/bug?count=1')).d.open, 'the counts');
  ok(/^\d+ open · \d+ fixed · \d+ won't fix · \d+ duplicate$/.test(countsLine(counts)), 'said in a line', countsLine(counts));
  const now = Date.now();
  const m = run(markSql('#' + firstId, { status: 'fixed', note: "it's in 2.2", by: 'ops', now }))[0];
  ok(m.status === 'fixed' && m.done_by === 'ops' && m.done_at === now && m.note === "it's in 2.2", 'marked, as the page marks', m);
  ok(run(markSql(firstId, { status: 'open' }))[0].done_by === 'npm run bugs', 'by the tool, unless --by names someone');
  for (const sql of [listSql({ status: 'all', find: 'shop sold', days: 7 }), countsSql({ days: 30 }), oneSql(firstId), markSql(firstId, { status: 'dupe', note: 'see #3' }), deleteSql(firstId)])
    ok(!/["%]/.test(sql), 'it goes on a command line: no double quote, no percent sign', sql.slice(-120));
  let threw = 0;
  for (const f of [() => listSql({ status: 'gone' }), () => listSql({ find: '50% off' }), () => listSql({ find: 'say "x"' }),
                   () => markSql(firstId, { status: 'gone' }), () => markSql('x', { status: 'fixed' }), () => markSql(0, { status: 'fixed' }),
                   () => markSql(firstId, { note: 'say "hi"' }), () => markSql(firstId, { status: 'fixed', by: "x'; DROP" }), () => markSql(firstId, {}),
                   () => oneSql('1; DROP TABLE bug_reports'), () => deleteSql(-4)])
    try { f(); } catch (e) { threw++; }
  ok(threw === 11, 'anything out of its form refused before any SQL', threw);
  const r = run(oneSql(firstId))[0];
  const l = line(r), d = detail(r);
  ok(new RegExp('^#' + firstId + '\\s+OPEN\\s+crash\\s+\\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d  EMBER · run · THE GRID · wave 4 · v2.1 · mouse\\n       The game froze').test(l), 'a line each', l);
  ok(d.includes('  The game froze when the boss spawned.') && d.includes('where:  in a run · EMBER') && d.includes('seed 77') && d.includes('sent from pause')
     && d.includes('on:     Mozilla/5.0 (X11; CrOS') && d.includes('(guest)'), 'one whole', d);
  const pre = one('SELECT COUNT(*) AS n FROM bug_reports').n;
  const gone = (await guest.call('POST', '/api/bug', report({ pid: pid(71) }))).d.id;
  exec(deleteSql(gone));
  ok(one('SELECT COUNT(*) AS n FROM bug_reports').n === pre && !one('SELECT id FROM bug_reports WHERE id = ?', gone), 'deleted, that one only');
  ok(BUG_SCHEMA.split('\n').length === 3 && !/--/.test(BUG_SCHEMA), 'the schema, one statement a line, no comments');
}

/* ---------------------------------------------------------------------- */
/* The game, its /api/bug fetches carried to the Worker as a device's; the
   rest of the page's asking is not this test's. `offline()` true: no
   network; `fail()` a status: the server answers with it. */
function game(d, { offline = () => false, fail = () => 0 } = {}) {
  const g = loadGame(IDX);
  g.sent = [];
  g.win.fetch = async (url, o = {}) => {
    const u = String(url);
    if (!u.startsWith('/api/bug')) throw new Error('offline');
    g.sent.push({ url: u, method: o.method || 'GET', body: o.body });
    if (offline()) throw new Error('offline');
    if (fail()) return new Response('{}', { status: fail(), headers: { 'content-type': 'application/json' } });
    const res = await d.raw(o.method || 'GET', u, o.body === undefined ? undefined : JSON.parse(o.body));
    return new Response(await res.text(), { status: res.status, headers: res.headers });
  };
  g.run(`pageDead = true; Save.profile.gfxSeen = GFX_VER; Save.profile.name = 'ASKED'; Save.profile.logSeen = 1e9; state = 'menu'; tutSet('off');`);
  return g;
}
const step = (g, frames) => g.run(`for (let i = 0; i < ${frames}; i++) {
    if (state === 'levelup') { uiArm = 0; handleKey('1'); }
    if (state === 'shop') { uiArm = 0; ui('shopOut'); }
    if (state !== 'play') { if (state === 'dead') break; state = 'play'; }
    update(1 / 60);
  }`);
const start = (g, seed) => g.run(`applyChar(1); runSeedNext = ${seed}; resetGame(); state = 'play'; P.maxHp = P.hp = 1e7;`);
const posts = g => g.sent.filter(s => s.method === 'POST');
/* The form's DOM, as far as SEND reads it: the words typed, the kind picked.
   (The tests' DOM has no nodes to find; this stands in for the two.) */
const typed = (g, text, kind) => g.run(`Bug.el.querySelector = sel => sel === 'form'
  ? { elements: { text: { value: ${JSON.stringify(text)} } }, querySelector: () => ${kind ? `({ value: ${JSON.stringify(kind)} })` : 'null'} } : null;
  Bug.el.querySelectorAll = () => [];`);

section('the game: REPORT A BUG on the pause screen');
{
  exec('DELETE FROM auth_gate');
  const g = game(device());
  start(g, 5);
  step(g, 600);
  g.run(`state = 'pause'; uiArm = 0`);
  const before = canvasCalls();
  g.run('render()');
  ok(canvasCalls() > before, 'the pause screen draws its button');
  g.run(`handleKey('b')`);
  ok(g.run('Bug.on') === true && g.run('Bug.from') === 'pause' && g.run('Bug.view') === 'form', 'B: the form, over the pause screen');
  const c = JSON.parse(g.run('JSON.stringify(Bug.ctx)'));
  ok(c.run === 'now' && c.screen === 'pause' && c.pilot === 'ember' && c.mode === 'run' && c.seed === 5 && c.sector && c.wave >= 1
     && c.time === 10 && c.ver === String(g.run('GAME_VER')) && c.device === 'mouse' && /x/.test(c.size), 'where the run was, the moment it was asked for', c);
  for (const k of ['p', 'escape', 'x', 's', 'b', 'enter'])
    g.run(`handleKey('${k}')`);
  ok(g.run('state') === 'pause' && g.run('Bug.on'), 'every key the form\'s while it is up: nothing under it moves');
  g.run(`mouse.x = 10; mouse.y = 10; handleClick()`);
  ok(g.run('state') === 'pause', 'nor any click');
  g.run('render()');
  // too little written: said so, nothing sent
  typed(g, '  hm ', 'crash');
  await g.run('Bug.submit()');
  ok(!posts(g).length && g.run('Bug.view') === 'form', 'next to nothing written: not sent');
  typed(g, '  The warden stopped moving and the wave never ended.  ', 'stuck');
  await g.run('Bug.submit()');
  await settle();
  ok(posts(g).length === 1 && g.run('Bug.view') === 'sent', 'SEND: sent, and thanked');
  const body = JSON.parse(posts(g)[0].body);
  ok(/^[0-9a-f]{20}$/.test(body.rid) && body.pid === g.run('myPid()') && body.kind === 'stuck' && body.text === 'The warden stopped moving and the wave never ended.'
     && body.ctx.seed === 5 && !('tries' in body), 'which report, whose save, what kind, the words, the run', body);
  const row = one('SELECT * FROM bug_reports WHERE rid = ?', body.rid);
  ok(row && row.kind === 'stuck' && row.pilot === 'ember' && row.screen === 'pause' && JSON.parse(row.ctx).seed === 5, 'and the Worker kept it', row);
  ok(g.run('Bug.out.length') === 0 && g.win.localStorage.getItem('voidrunner_bug_out_v1') === null, 'told: nothing waits');
  g.run('Bug.close()');
  ok(!g.run('Bug.on') && g.run('state') === 'pause', 'shut: back to the pause screen');
  g.run('uiArm = 0; { const r = pauseBugRect(); mouse.x = r.x + 10; mouse.y = r.y + 10; handleClick() }');
  ok(g.run('Bug.on') && g.run('Bug.from') === 'pause', 'its button opens it too');
  g.run('Bug.close(); uiArm = 0');
  g.run(`handleKey('p')`);
  ok(g.run('state') === 'play', 'and the pause screen\'s keys work again once it is shut');
}

section('the game: from SETTINGS, and after a run');
{
  const g = game(device());
  g.run(`openSettings('menu'); uiArm = 0; render()`);
  g.run('{ const gg = settingsRects(); mouse.x = gg.bug.x + 5; mouse.y = gg.bug.y + 5; handleClick() }');
  ok(g.run('Bug.on') && g.run('Bug.from') === 'settings' && g.run('state') === 'settings', 'SETTINGS: its button opens the form');
  let c = JSON.parse(g.run('JSON.stringify(Bug.ctx)'));
  ok(c.run === '' && c.screen === 'settings' && !c.pilot, 'off a run, before any: no run sent', c);
  g.run('Bug.close(); uiArm = 0');
  g.run(`setSel = SET_ROWS + 2; handleKey('enter')`);
  ok(g.run('Bug.on') && g.run('Bug.from') === 'settings', 'and ENTER on it');
  g.run('Bug.close(); uiArm = 0');
  g.run(`setSel = SET_ROWS + 3; handleKey('enter')`);
  ok(!g.run('Bug.on') && g.run('state') !== 'settings', 'the row below it is still the skins\'', g.run('state'));
  start(g, 9);
  step(g, 1200);
  g.run(`gameOver(false); state = 'menu'; openSettings('menu'); uiArm = 0`);
  g.run('{ const gg = settingsRects(); mouse.x = gg.bug.x + 5; mouse.y = gg.bug.y + 5; handleClick() }');
  c = JSON.parse(g.run('JSON.stringify(Bug.ctx)'));
  ok(c.run === 'last' && c.pilot === 'ember' && c.wave >= 1 && c.time === 20 && c.sector, 'after a run: the last one sent', c);
  g.run('Bug.close(); uiArm = 0');
  start(g, 9);
  g.run(`state = 'pause'; openSettings('pause'); uiArm = 0`);
  g.run('{ const gg = settingsRects(); mouse.x = gg.bug.x + 5; mouse.y = gg.bug.y + 5; handleClick() }');
  ok(JSON.parse(g.run('JSON.stringify(Bug.ctx)')).run === 'now', 'SETTINGS from the pause screen: the run being flown');
  g.run('Bug.close()');
}

section('the game: the page\'s errors, sent with it');
{
  const g = game(device());
  for (let i = 0; i < 11; i++) g.run(`Bug.err('frame', new Error('boom ${i}'))`);
  const errs = JSON.parse(g.run('JSON.stringify(Bug.errs)'));
  ok(errs.length === 8 && /^\d\d:\d\d:\d\d frame: Error: boom 3/.test(errs[0]) && /boom 10/.test(errs[7]), 'the last eight, each when and where', errs);
  g.run(`Bug.err('promise', 'a string, not an Error'); Bug.err('x', null)`);
  ok(g.run('Bug.errs.length') === 8 && /promise: a string, not an Error/.test(g.run('Bug.errs[6]')), 'whatever was thrown');
  g.run(`Bug.file('crash', 'it all went black', bugCtx('menu'))`);
  await g.run('Bug.send()');
  const sent = JSON.parse(posts(g)[0].body);
  ok(sent.ctx.errors.length === 8 && sent.ctx.screen === 'menu', 'sent with the report', sent.ctx);
  const row = one('SELECT ctx FROM bug_reports WHERE rid = ?', sent.rid);
  ok(row && JSON.parse(row.ctx).errors.length === 8, 'and the Worker kept them', row);
}

section('the game: offline, a report waits');
{
  exec('DELETE FROM auth_gate');
  let down = true, status = 0;
  const d = device();
  const g = game(d, { offline: () => down, fail: () => status });
  g.run(`state = 'pause'; Bug.open('pause')`);
  typed(g, 'The music cut out after the shop.', 'sound');
  await g.run('Bug.submit()');
  await settle();
  ok(g.run('Bug.view') === 'sent' && g.run('Bug.out.length') === 1, 'no network: thanked all the same, and it waits');
  const kept = JSON.parse(g.win.localStorage.getItem('voidrunner_bug_out_v1'));
  ok(kept.length === 1 && kept[0].text === 'The music cut out after the shop.' && kept[0].tries === 0, 'kept in this browser, as sent', kept);
  ok(!one('SELECT COUNT(*) AS n FROM bug_reports WHERE text = ?', 'The music cut out after the shop.').n, 'not yet with the Worker');
  g.run('Bug.close(); state = \'menu\'');
  g.run('Bug.tick()');
  await settle();
  ok(g.run('Bug.out.length') === 1, 'still none: the menu tries again only a minute after the last');
  // a later page, online, sends it from the menu
  const next = game(d);
  next.win.localStorage.setItem('voidrunner_bug_out_v1', g.win.localStorage.getItem('voidrunner_bug_out_v1'));
  next.run('renderMenu()');
  await settle();
  ok(one('SELECT COUNT(*) AS n FROM bug_reports WHERE text = ?', 'The music cut out after the shop.').n === 1
     && next.win.localStorage.getItem('voidrunner_bug_out_v1') === null, 'the next page sends it from the menu, and lets it go');
  down = false;
  g.run('Bug.tried = 0; Bug.tick()');
  await settle();
  ok(one('SELECT COUNT(*) AS n FROM bug_reports WHERE text = ?', 'The music cut out after the shop.').n === 1 && g.run('Bug.out.length') === 0, 'the same from both: kept once');
  // the server down, not the network: let go after BUG_TRIES
  status = 503;
  g.run(`Bug.file('other', 'a report the server never takes')`);
  for (let i = 0; i < 20 && g.run('Bug.out.length'); i++) { g.run('Bug.tried = 0; Bug.tick()'); await settle(); }
  ok(g.run('Bug.out.length') === 0 && posts(g).filter(p => /never takes/.test(p.body)).length === g.run('BUG_TRIES'), 'a server that keeps refusing: tried BUG_TRIES times, then let go');
  status = 0;
  // over the limit: said so, and let go
  exec(`DELETE FROM auth_gate; INSERT INTO auth_gate (k, n, until) VALUES ('bug:ip:${d.ip}', 999, ${Date.now() + 86400000})`);
  g.run(`state = 'pause'; Bug.open('pause')`);
  typed(g, 'One report too many today.', 'other');
  await g.run('Bug.submit()');
  ok(g.run('Bug.view') === 'form' && g.run('Bug.out.length') === 0 && g.run('Bug.on'), 'over today\'s limit: the form stays, told why, nothing kept to resend');
  g.run('Bug.close()');
  exec('DELETE FROM auth_gate');
}

section('the game: an admin\'s door on the menu');
{
  const g = game(admin);
  g.run(`Account.me = { name: 'bug_admin', display: 'bug_admin' }; Account.admin = true`);
  g.run('renderMenu()');
  await settle();
  ok(g.sent.some(s => s.url === '/api/bug?count=1'), 'asks how many are open');
  ok(g.run('Bug.open_') === one("SELECT COUNT(*) AS n FROM bug_reports WHERE status = 'open'").n && g.run('Bug.week') > 0, 'and has the count', [g.run('Bug.open_'), g.run('Bug.week')]);
  const before = canvasCalls();
  g.run('renderMenu()');
  ok(canvasCalls() > before && g.run('menuBugsRect().y') === g.run('menuSurveyResultsRect().y') + 40, 'BUG REPORTS under SURVEY RESULTS');
  ok(g.run('menuSurveyRect().y') >= g.run('menuBugsRect().y') + g.run('menuBugsRect().h'), 'and the QUICK SURVEY card below it, not on it');
  const n = g.sent.length;
  g.run('renderMenu()');
  await settle();
  ok(g.sent.length === n, 'asked again only ten minutes on');
  let opened = null;
  g.win.open = u => { opened = u; };
  g.run('{ const r = menuBugsRect(); mouse.x = r.x + 10; mouse.y = r.y + 10; handleClick() }');
  ok(opened === '/bugs/' && g.run('state') === 'menu', 'clicked: the reports page, in a tab of its own', opened);
  const p = game(player);
  p.run('renderMenu()');
  await settle();
  ok(!p.sent.some(s => s.url === '/api/bug?count=1'), 'a player\'s menu never asks');
  let none = null;
  p.win.open = u => { none = u; };
  p.run('{ const r = menuBugsRect(); mouse.x = r.x + 10; mouse.y = r.y + 10; handleClick() }');
  ok(none !== '/bugs/', 'and has no such door');
}

section('the game: the run is the same run with a report as without');
{
  const a = game(device()), b = game(device());
  const fly = (g, report) => {
    start(g, 31);
    step(g, 900);
    if (report) g.run(`state = 'pause'; uiArm = 0; handleKey('b'); Bug.err('frame', new Error('x')); Bug.file('gameplay', 'mid-run, no harm', Bug.ctx); Bug.close(); state = 'play'`);
    step(g, 2700);
    return g.run('JSON.stringify([simRngState, score, credits, wave, P.kills, P.level, P.hp])');
  };
  const ra = fly(a, true), rb = fly(b, false);
  ok(ra === rb, 'filing one mid-run touches nothing of it', { with: ra, without: rb });
  ok(a.run('SNAP_LOCAL_OBJS.has("Bug")'), 'and no snapshot carries it');
}

console.log(fails ? `\n${fails} FAILED, ${passes} passed` : `\nall ${passes} passed`);
process.exit(fails ? 1 : 0);
