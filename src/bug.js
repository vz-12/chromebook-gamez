/* ===========================================================================
   BUG REPORTS — GET/POST /api/bug (index.html, BUG REPORTS; the reports at
   /bugs/ and `npm run bugs`)

   A player who meets a bug says so from the game: REPORT A BUG on the pause
   screen (B) or in SETTINGS. What they write comes here, with where the
   game was (the screen, the run: pilot, sector, wave, seed), what it runs
   on (version, device, browser, screen) and the last few script errors the
   page met. The admins read them at /bugs/ and mark each one off as it is
   dealt with, so none of them has to be remembered.

     POST { rid, pid, kind, text, ctx }
                    the game, a report. From one of our own pages, as JSON.
                    Signed in or a guest: `pid` is the save's profile id,
                    and only a one-way hash of the account, or else of it,
                    is kept, to count people and hold one save to a few a
                    day. `rid` is the report's own id: sent twice, kept once.
                    -> { kept: true, id } (id: its number, #12)
                       { kept: false } 429 (over today's limit)
                       { error } 400 (nothing written, or malformed)
     GET ?list=1&status=<s>&days=N&q=<words>&before=<id>&beta=1
                    an admin's (the 'dev' perk): the reports, newest first,
                    a page at a time (`before` the last one's id), kept to
                    one status (open, fixed, wontfix, dupe or all) and to
                    the words in `q` -> { reports, counts, more }
     GET ?count=1   an admin's: open reports, and those in the last 7 days,
                    for the menu's door -> { open, week }
     GET ?export=1&days=N
                    an admin's: every report as a CSV file
     POST { act: 'set', id, status?, note? }
                    an admin's: a report marked (open, fixed, wontfix or
                    dupe) and/or its note changed -> { report }
     POST { act: 'delete', id }
                    an admin's: a report gone for good (spam, or something
                    personal written in it) -> { deleted: true }
   Anybody else asking for the reports gets the vault's 404.

   LIMITS. One save (or account) is kept to WHO_MAX reports a day and one
   address to IP_MAX (a classroom shares one), through the same counters
   sign-ins use (auth_gate).

   ALERTS. An admin's menu shows how many are open (index.html). And if the
   Worker has a secret BUG_WEBHOOK (`npx wrangler secret put BUG_WEBHOOK`),
   every new report is posted to it as it comes in: a Discord or Slack
   incoming webhook's URL, or any URL that takes a plain-text POST (an
   ntfy.sh topic, for a phone), as FELLED_WEBHOOK is (felled.js).
   ========================================================================= */
import { sessionOf, originOk, clientIp, sha256, ensureAuth } from './auth.js';
import { nothing } from './vault.js';
import { webhookBody } from './felled.js';
import { once } from './once.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bug_reports (
     id      INTEGER PRIMARY KEY,          -- its number, as the page shows it (#12)
     rid     TEXT    NOT NULL UNIQUE,      -- the report's own id, made by the game: sent twice, kept once
     at      INTEGER NOT NULL,             -- when it came in
     who     TEXT    NOT NULL,             -- a one-way hash of the account or the save: counts people, names nobody
     kind    TEXT    NOT NULL DEFAULT 'other',  -- KINDS
     text    TEXT    NOT NULL,             -- what the player wrote
     status  TEXT    NOT NULL DEFAULT 'open',   -- STATUSES
     note    TEXT    NOT NULL DEFAULT '',  -- an admin's note
     done_at INTEGER NOT NULL DEFAULT 0,   -- when it was last marked
     done_by TEXT    NOT NULL DEFAULT '',  -- and by which admin
     screen  TEXT    NOT NULL DEFAULT '',  -- where the game was: play, pause, menu, settings ...
     pilot   TEXT    NOT NULL DEFAULT '',
     mode    TEXT    NOT NULL DEFAULT '',  -- run, daily, rush, chal, event, freeplay, or '' off a run
     sector  TEXT    NOT NULL DEFAULT '',
     ver     TEXT    NOT NULL DEFAULT '',  -- the game's version
     beta    INTEGER NOT NULL DEFAULT 0,   -- a beta build's
     device  TEXT    NOT NULL DEFAULT '',  -- mouse, touch or pad
     ctx     TEXT)                         -- the rest (cleanCtx), as JSON`,
  `CREATE INDEX IF NOT EXISTS bug_reports_status ON bug_reports (status, id)`,
  `CREATE INDEX IF NOT EXISTS bug_reports_at ON bug_reports (at)`
];
// the same, for scripts/bugs.mjs to put ahead of its own SQL: one line each, comments out
export const BUG_SCHEMA = SCHEMA.map(s => s.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ') + ';').join('\n');

// once an isolate, and never a promise shared between requests (src/once.js)
const setUp = once(db => db.batch(SCHEMA.map(s => db.prepare(s))));
export function ensureBugs(db) { return setUp(db); }

// what a report can be about, as the game's panel offers them
export const KINDS = ['crash', 'stuck', 'gameplay', 'visual', 'sound', 'controls', 'save', 'other'];
// where one stands: open until an admin marks it
export const STATUSES = ['open', 'fixed', 'wontfix', 'dupe'];
const DEVICES = ['mouse', 'touch', 'pad'];

export const TEXT_MIN = 4, TEXT_MAX = 1000, NOTE_MAX = 500;
const WHO_MAX = 6, IP_MAX = 60, DAY = 24 * 60 * 60 * 1000, PAGE = 50;
const RID = /^[0-9a-f]{16,40}$/;
const PID = /^[0-9a-f]{16,64}$/;

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
// a short line of printable text, or ''
const words = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const count = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
const word = (v, re) => typeof v === 'string' && re.test(v) ? v : '';

/* What a player wrote: lines kept, every other control character gone, runs
   of blank lines closed up, and no longer than TEXT_MAX. */
export function cleanText(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\t/g, ' ').replace(/[  ]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, TEXT_MAX).trim();
}

/* What the game says it was doing, held to plain values: the game's own
   words and counts, the browser's own name for itself, and the page's
   errors. Nothing in it names a player. */
export function cleanCtx(c) {
  c = c && typeof c === 'object' && !Array.isArray(c) ? c : {};
  const errs = Array.isArray(c.errors) ? c.errors.slice(-8).map(e => words(e, 300)).filter(Boolean) : [];
  return {
    screen: word(c.screen, /^[a-z]{1,16}$/),
    run: c.run === 'now' || c.run === 'last' ? c.run : '',
    pilot: word(c.pilot, /^[a-z0-9-]{1,24}$/),
    mode: word(c.mode, /^[a-z]{1,12}$/),
    sector: words(c.sector, 40).toUpperCase(),
    boss: words(c.boss, 40).toUpperCase(),
    wave: count(c.wave, 1e5), loop: count(c.loop, 1e3), level: count(c.level, 1e5), score: count(c.score, 1e13),
    time: count(c.time, 7 * 86400), kills: count(c.kills, 1e9), seed: count(c.seed, 2 ** 32),
    coop: !!c.coop, hard: !!c.hard, died: !!c.died,
    ver: typeof c.ver === 'string' && /^[0-9][0-9A-Za-z.-]{0,15}$/.test(c.ver) ? c.ver : '',
    beta: !!c.beta,
    device: DEVICES.includes(c.device) ? c.device : '',
    browser: words(c.browser, 200),
    size: word(c.size, /^\d{2,5}x\d{2,5}@[0-9.]{1,4}$/),
    fps: count(c.fps, 1000),
    fx: words(c.fx, 40),
    signedIn: !!c.signedIn,
    errors: errs
  };
}

/* The counters sign-ins use (auth_gate, src/account.js), each in a window of
   its own. Over either: the report is let go, and the game says so. */
async function overLimit(db, keys) {
  const now = Date.now();
  for (const [k, max] of keys) {
    const row = await db.prepare('SELECT n, until FROM auth_gate WHERE k = ?1').bind(k).first();
    if (row && row.until > now && row.n >= max) return true;
  }
  return false;
}
const bump = (db, k, windowMs, now) => db.prepare(
  `INSERT INTO auth_gate (k, n, until) VALUES (?1, 1, ?2)
   ON CONFLICT (k) DO UPDATE SET
     n     = CASE WHEN auth_gate.until <= ?3 THEN 1  ELSE auth_gate.n + 1 END,
     until = CASE WHEN auth_gate.until <= ?3 THEN ?2 ELSE auth_gate.until END`).bind(k, now + windowMs, now);

/* The alert, posted to BUG_WEBHOOK as each report comes in: its number, its
   kind, where it happened and the start of what was written. */
export function alertText(row, origin) {
  const c = row.ctx || {};
  const where = [c.pilot && c.pilot.toUpperCase(), row.sector, c.wave ? 'wave ' + c.wave : '', row.screen].filter(Boolean).join(' · ');
  const said = row.text.length > 300 ? row.text.slice(0, 300) + '…' : row.text;
  return 'VOIDRUNNER bug report #' + row.id + ' (' + row.kind + ')' + (where ? ' · ' + where : '') +
         (row.ver ? ' · v' + row.ver : '') + '\n' + said + '\n' + origin + '/bugs/#' + row.id;
}
async function alert(env, text) {
  const url = env.BUG_WEBHOOK;
  const b = url ? webhookBody(url, text) : null;
  if (!b) return;
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': b.type, title: 'A bug report' }, body: b.body,
                                 signal: AbortSignal.timeout(8000) });
    if (!r.ok) console.error('bug webhook: ' + r.status);
  } catch (e) { console.error('bug webhook:', e && e.message || e); }
}

async function filed(req, env, ctx, b) {
  const rid = typeof b.rid === 'string' && RID.test(b.rid) ? b.rid : '';
  if (!rid) return reply({ error: 'bad request' }, 400);
  const s = await sessionOf(req, env, { peek: true }).catch(() => null);
  const pid = typeof b.pid === 'string' && PID.test(b.pid) ? b.pid : '';
  if (!s && !pid) return reply({ error: 'bad request' }, 400);
  const text = cleanText(b.text);
  if (text.length < TEXT_MIN) return reply({ error: 'say what went wrong' }, 400);
  const db = env.DB;
  await ensureBugs(db);
  await ensureAuth(db);
  const had = await db.prepare('SELECT id FROM bug_reports WHERE rid = ?1').bind(rid).first();
  if (had) return reply({ kept: true, id: had.id });            // sent again: already kept
  const who = sha256('bug:' + (s ? 'a:' + s.account.id : 'p:' + pid)).slice(0, 24);
  const kw = 'bug:w:' + who, ki = 'bug:ip:' + clientIp(req);
  if (await overLimit(db, [[kw, WHO_MAX], [ki, IP_MAX]])) return reply({ kept: false }, 429);
  const c = cleanCtx(b.ctx), now = Date.now();
  const kind = KINDS.includes(b.kind) ? b.kind : 'other';
  c.signedIn = !!s;
  const rest = Object.assign({}, c);
  for (const k of ['screen', 'pilot', 'mode', 'sector', 'ver', 'beta', 'device']) delete rest[k];
  const [ins] = await db.batch([
    db.prepare(`INSERT OR IGNORE INTO bug_reports (rid, at, who, kind, text, screen, pilot, mode, sector, ver, beta, device, ctx)
                  VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`)
      .bind(rid, now, who, kind, text, c.screen, c.pilot, c.mode, c.sector, c.ver, c.beta ? 1 : 0, c.device, JSON.stringify(rest)),
    bump(db, kw, DAY, now), bump(db, ki, DAY, now)
  ]);
  const row = await db.prepare('SELECT id FROM bug_reports WHERE rid = ?1').bind(rid).first();
  const id = row ? row.id : 0;
  if (ins && ins.meta && ins.meta.changes && env.BUG_WEBHOOK) {
    const text1 = alertText({ id, kind, text, sector: c.sector, screen: c.screen, ver: c.ver, ctx: c }, new URL(req.url).origin);
    if (ctx && ctx.waitUntil) ctx.waitUntil(alert(env, text1)); else await alert(env, text1);
  }
  return reply({ kept: true, id });
}

/* ------------------------------- an admin's ------------------------------- */
// a row as the page reads it: its run unpacked
export function shown(r) {
  let c = {};
  try { c = JSON.parse(r.ctx || '{}') || {}; } catch (e) { c = {}; }
  return { id: r.id, at: r.at, who: r.who, kind: r.kind, text: r.text, status: r.status, note: r.note,
           doneAt: r.done_at, doneBy: r.done_by, screen: r.screen, pilot: r.pilot, mode: r.mode, sector: r.sector,
           ver: r.ver, beta: !!r.beta, device: r.device, ctx: c };
}

const sinceOf = days => { const d = Math.floor(Number(days)); return d > 0 ? Date.now() - Math.min(d, 3650) * DAY : 0; };

/* The list's SQL: one status (or all), a window, the words looked for in
   what was written, in the note and in where it happened (or a report's
   number, #12), and a page before an id. Shared with `npm run bugs`
   (scripts/bugs.mjs). */
export function listQuery({ status = 'open', since = 0, q = '', before = 0, beta = true, limit = PAGE } = {}) {
  const params = [Math.max(0, Math.floor(Number(since) || 0))], conds = ['at >= ?1'];
  if (STATUSES.includes(status)) { params.push(status); conds.push('status = ?' + params.length); }
  if (!beta) conds.push('beta = 0');
  const words1 = typeof q === 'string' ? q.trim().slice(0, 80) : '';
  if (words1) {
    // instr, not LIKE: every character in the words taken as itself, and no
    // percent sign in the SQL, so `npm run bugs` can put it on a command line
    params.push(words1.toLowerCase());
    const n = params.length;
    const has = col => `instr(lower(${col}), ?${n}) > 0`;
    conds.push('(' + ['text', 'note', 'sector', 'pilot', 'kind', 'ver'].map(has).join(' OR ') + ` OR CAST(id AS TEXT) = ?${n + 1})`);
    params.push(words1.replace(/^#/, ''));
  }
  const b = Math.floor(Number(before));
  if (b > 0) { params.push(b); conds.push('id < ?' + params.length); }
  const n = Math.max(1, Math.min(500, Math.floor(Number(limit)) || PAGE));
  return { params, sql: `SELECT * FROM bug_reports WHERE ${conds.join(' AND ')} ORDER BY id DESC LIMIT ${n + 1}`, limit: n };
}

async function counts(db, since) {
  const res = await db.prepare('SELECT status, COUNT(*) AS n FROM bug_reports WHERE at >= ?1 GROUP BY status').bind(since).all();
  const out = { open: 0, fixed: 0, wontfix: 0, dupe: 0 };
  for (const r of res.results || []) if (STATUSES.includes(r.status)) out[r.status] = r.n;
  return out;
}

async function listed(env, u) {
  const db = env.DB;
  await ensureBugs(db);
  const since = sinceOf(u.searchParams.has('days') ? u.searchParams.get('days') : 0);
  const status = u.searchParams.get('status') || 'open';
  const Q = listQuery({ status, since, q: u.searchParams.get('q') || '', before: u.searchParams.get('before'),
                        beta: u.searchParams.get('beta') !== '0' });
  const res = await db.prepare(Q.sql).bind(...Q.params).all();
  const rows = res.results || [];
  return reply({ status: STATUSES.includes(status) ? status : 'all', since, kinds: KINDS,
                 reports: rows.slice(0, Q.limit).map(shown), more: rows.length > Q.limit, counts: await counts(db, since) });
}

// every report in the window, one per line
const csvCell = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const CSV_HEAD = ['id', 'time_utc', 'status', 'kind', 'report', 'note', 'marked_by', 'player', 'screen', 'pilot', 'mode',
                         'sector', 'boss', 'wave', 'loop', 'seconds', 'seed', 'coop', 'version', 'beta', 'device', 'browser',
                         'screen_size', 'fps', 'errors'];
export function csvOf(rows) {
  const lines = [CSV_HEAD.join(',')];
  for (const r0 of rows) {
    const r = shown(r0), c = r.ctx;
    lines.push([r.id, new Date(r.at).toISOString().replace('T', ' ').slice(0, 19), r.status, r.kind, r.text, r.note, r.doneBy,
                r.who, r.screen, r.pilot, r.mode, r.sector, c.boss || '', c.wave || 0, c.loop || 0, c.time || 0, c.seed || '',
                c.coop ? 1 : 0, r.ver, r.beta ? 1 : 0, r.device, c.browser || '', c.size || '', c.fps || '',
                (c.errors || []).join(' | ')].map(csvCell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
async function exported(env, u) {
  const db = env.DB;
  await ensureBugs(db);
  const since = sinceOf(u.searchParams.has('days') ? u.searchParams.get('days') : 0);
  const res = await db.prepare('SELECT * FROM bug_reports WHERE at >= ?1 ORDER BY id LIMIT 50000').bind(since).all();
  return new Response(csvOf(res.results || []), { headers: {
    'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store',
    'content-disposition': 'attachment; filename="voidrunner-bugs-' + new Date().toISOString().slice(0, 10) + '.csv"' } });
}

async function marked(env, s, b) {
  const id = Math.floor(Number(b.id));
  if (!(id > 0)) return reply({ error: 'bad request' }, 400);
  const db = env.DB;
  await ensureBugs(db);
  if (b.act === 'delete') {
    const r = await db.prepare('DELETE FROM bug_reports WHERE id = ?1').bind(id).run();
    return (r.meta && r.meta.changes) ? reply({ deleted: true }) : reply({ error: 'no such report' }, 404);
  }
  if (b.act !== 'set') return reply({ error: 'bad request' }, 400);
  const sets = [], params = [];
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return reply({ error: 'bad status' }, 400);
    params.push(b.status, Date.now(), s.account.display || s.account.name);
    sets.push('status = ?1', 'done_at = ?2', 'done_by = ?3');
  }
  if (b.note !== undefined) {
    if (typeof b.note !== 'string') return reply({ error: 'bad request' }, 400);
    params.push(cleanText(b.note).slice(0, NOTE_MAX));
    sets.push('note = ?' + params.length);
  }
  if (!sets.length) return reply({ error: 'bad request' }, 400);
  params.push(id);
  const r = await db.prepare(`UPDATE bug_reports SET ${sets.join(', ')} WHERE id = ?${params.length}`).bind(...params).run();
  if (!(r.meta && r.meta.changes)) return reply({ error: 'no such report' }, 404);
  return reply({ report: shown(await db.prepare('SELECT * FROM bug_reports WHERE id = ?1').bind(id).first()) });
}

const isAdmin = s => !!(s && s.account.perks.includes('dev'));

export default async function bug(req, env, ctx) {
  if (req.method !== 'GET' && req.method !== 'POST') return nothing();
  const u = new URL(req.url);
  if (req.method === 'GET') {
    const s = await sessionOf(req, env, { peek: true });
    if (!isAdmin(s)) return nothing();
    if (u.searchParams.has('list')) return listed(env, u);
    if (u.searchParams.has('export')) return exported(env, u);
    if (u.searchParams.has('count')) {
      await ensureBugs(env.DB);
      const [o, w] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS n FROM bug_reports WHERE status = 'open'").first(),
        env.DB.prepare('SELECT COUNT(*) AS n FROM bug_reports WHERE at >= ?1').bind(Date.now() - 7 * DAY).first()]);
      return reply({ open: (o && o.n) || 0, week: (w && w.n) || 0 });
    }
    return nothing();
  }
  if (!originOk(req)) return nothing();
  // a JSON body, and a small one: a cross-site form can declare neither
  if (!/^application\/json\b/i.test(req.headers.get('content-type') || '')) return nothing();
  let b = null;
  try { const text = await req.text(); b = text.length <= 16384 ? JSON.parse(text) : null; } catch (e) { b = null; }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return reply({ error: 'bad request' }, 400);
  if (b.act !== undefined) {
    const s = await sessionOf(req, env, { peek: true });
    if (!isAdmin(s)) return nothing();
    return marked(env, s, b);
  }
  return filed(req, env, ctx, b);
}
