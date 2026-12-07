/* ===========================================================================
   /api/snow — THE FIRST SNOW's two sides (index.html, THE FIRST SNOW)

   Every December the Frost Legion comes down out of THE GRID's sky. Half the
   void kneels to it (THE FAITHFUL) and half keeps the fires lit against it
   (THE THAW). A player picks a side once, and every run of THE HAUL (the
   event's main mode) they fly counts for it. THE TWELVE DAYS, its story, is
   filed here too, for the quests (src/quests.js), and counts for no side.

     GET  ?event=&pid=           the standings, this player's side, its best
                                 today, and once the event is over, the verdict
     POST {event, pid, op:'side', side, name}
                                 join a side: once a season, for the profile
                                 and every profile of its account
     POST {event, pid, op:'run', mode:'haul', score, wave, kills, time, presents, longest, name}
                                 a run of THE HAUL, finished: what it delivered
                                 is its score, kept if it is the player's best
                                 today, for their side
     POST {event, pid, op:'run', mode:'days', score, wave, kills, time, cleared, tally}
                                 a run of THE TWELVE DAYS: counted toward the
                                 quests, never toward a side
                                 Either one's first of a minute or more pays the
                                 currency's run prize (wallet.js)

   A PLAYER IS A HEAD. A profile signed in to an account counts as that
   account, so the same player on three devices is one head, one side and one
   best a day; a profile with no account is a head of its own. Heads are
   worked out when the standings are, from account_pids, so a profile that
   signs in later folds into its account by itself.

   PER HEAD, NOT PER SIDE. Each day, a side's score is the average of its
   members' best runs that day, members who did not fly counting as nothing;
   the season adds the days. A bigger side cannot win by being bigger, and a
   small one that turns up every day can. Members count from the day they
   joined.

   THE VERDICT. After the last day, the daily cron (index.js, the season
   closer's 00:05 UTC run) files the winner once, and pays every head on the
   winning side who flew at least one run the win prize. Both are idempotent:
   the verdict row is written once, and a payment is once per reason.

   THE WINDOW. Sides and runs are taken from `from` to `to`, UTC days,
   inclusive; nothing before (a dev account flies the event early with the
   'unlock-event' perk, and its test runs count for nobody). SNOW_ANYTIME in
   the environment lifts it for a local test: `npx wrangler dev --var SNOW_ANYTIME:1`.
   ========================================================================= */
import { originOk } from './auth.js';
import { pay, pidsOf, isPid } from './wallet.js';
import { questTurnIn, questView, TALLY_KEYS, TWELVE, daysOpen } from './quests.js';

export const SNOW = {
  'first-snow-2026': {
    n: 'THE FIRST SNOW',
    from: '2026-12-07', to: '2026-12-31',     // UTC days, inclusive
    sides: ['faithful', 'thaw'],
    days: 12,                                // THE TWELVE DAYS: a day is a boss
    pay: { run: 25, win: 100 },              // VOID CREDITS: a run flown, once; each winner, once (worth a lot each: a pack is 100)
    notes: { run: 'THE FIRST SNOW: a run flown', win: 'THE FIRST SNOW: your side won' }
  }
};
const NEW_PER_IP = 6;           // new profiles one address may bring to a side in a day
const MIN_TIME = 15;            // s: a run shorter than this is not a run
const PAY_TIME = 60;            // s: and the run prize asks for one this long
const KILL_AVG = 100;           // as the boards' plausibility ceiling (leaderboard.js)
const HAUL_LINE = 60;           // THE HAUL: the longest a line can be (index.html, HAUL.max) …
const HAUL_PER = { base: 10, per: 2, kill: 3, extra: 40 };   // … what a present in it can be worth, and how many a body can leave
const DAYS_PTS = { boss: 1200, clean: 800, finish: 1500 };   // THE TWELVE DAYS' scoring (index.html, FS_BOSS_PTS …)
const PLAYERS_SHOWN = 40;       // names per side in a reply

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS snow_side (
     event TEXT NOT NULL, pid TEXT NOT NULL,
     side  TEXT NOT NULL,
     name  TEXT,                    -- the callsign it last flew under
     at    INTEGER NOT NULL,        -- when it joined
     PRIMARY KEY (event, pid))`,
  `CREATE TABLE IF NOT EXISTS snow_run (
     event TEXT NOT NULL, pid TEXT NOT NULL, day TEXT NOT NULL,
     score INTEGER NOT NULL, wave INTEGER, kills INTEGER, time INTEGER,
     at    INTEGER NOT NULL,
     PRIMARY KEY (event, pid, day))`,
  `CREATE TABLE IF NOT EXISTS snow_ip (
     event TEXT NOT NULL, ip TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL,
     PRIMARY KEY (event, ip, day))`,
  `CREATE TABLE IF NOT EXISTS snow_verdict (
     event TEXT PRIMARY KEY,
     winner TEXT NOT NULL,          -- a side, or 'faithful,thaw' for a tie
     totals TEXT NOT NULL,          -- JSON: each side's season total
     paid   INTEGER NOT NULL DEFAULT 0,
     at     INTEGER NOT NULL)`
];
let ready = null;
export function ensureSnow(db) {
  if (!ready) ready = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
  return ready;
}

const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const anytime = () => !!(typeof process !== 'undefined' && process.env && process.env.SNOW_ANYTIME);
export const snowOpen = (ev, day) => anytime() || (day >= ev.from && day <= ev.to);
const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const int = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const words = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const clientIp = req => ((req.headers.get('cf-connecting-ip') || '') ||
  (req.headers.get('x-forwarded-for') || '').split(',')[0] || '').trim().slice(0, 45) || 'unknown';
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/* A run's score bounded by how far it got: the boards' rule without their
   once-a-run lumps, which no event run can reach. */
export const snowPlausible = r =>
  r.time >= MIN_TIME && r.score > 0 &&
  r.score <= 1.35 * (KILL_AVG * r.kills * (1 + 0.05 * r.wave) + 60 * r.wave * r.wave) + 60000;

/* Every day of the event up to `upTo`, oldest first. */
function daysOf(ev, upTo) {
  const out = [];
  const end = upTo < ev.to ? upTo : ev.to;
  // a local test with the window lifted (SNOW_ANYTIME) before the first day still counts its own day
  const from = anytime() && upTo < ev.from ? upTo : ev.from;
  for (let t = Date.parse(from + 'T00:00:00Z'); ; t += 864e5) {
    const d = utcDay(t);
    if (d > end) break;
    out.push(d);
  }
  return out;
}

/* Everything the standings are made of, read once: who joined which side,
   which account each profile belongs to, and every best run. */
async function readAll(db, id) {
  await ensureSnow(db);
  const sides = ((await db.prepare('SELECT pid, side, name, at FROM snow_side WHERE event = ?1').bind(id).all()).results) || [];
  const runs = ((await db.prepare('SELECT pid, day, score FROM snow_run WHERE event = ?1').bind(id).all()).results) || [];
  const acct = new Map();
  const pids = [...new Set([...sides.map(r => r.pid), ...runs.map(r => r.pid)])];
  for (let i = 0; i < pids.length; i += 90) {
    const part = pids.slice(i, i + 90);
    const res = await db.prepare(`SELECT pid, account FROM account_pids WHERE pid IN (${part.map((_, j) => '?' + (j + 1)).join(', ')})`)
      .bind(...part).all().catch(() => null);
    for (const r of (res && res.results) || []) acct.set(r.pid, r.account);
  }
  return { sides, runs, acct };
}

/* The standings as of `today`: per side its season total, today's average
   and its members; per head its side, name, best today and total. */
export function standings(ev, data, today) {
  const headOf = pid => data.acct.has(pid) ? 'a:' + data.acct.get(pid) : 'p:' + pid;
  const heads = new Map();
  // a head's side is the one its earliest profile chose; its name the latest it flew under
  for (const r of [...data.sides].sort((a, b) => a.at - b.at)) {
    const k = headOf(r.pid);
    let h = heads.get(k);
    if (!h) heads.set(k, h = { k, side: r.side, joined: utcDay(r.at), name: '', pids: [], best: {} });
    h.pids.push(r.pid);
    if (r.name) h.name = r.name;
  }
  for (const r of data.runs) {
    const h = heads.get(headOf(r.pid));
    if (!h) continue;                                   // a run with no side counts for nobody
    if (!h.pids.includes(r.pid)) h.pids.push(r.pid);
    h.best[r.day] = Math.max(h.best[r.day] || 0, r.score);
  }
  const days = daysOf(ev, today);
  const out = {};
  for (const s of ev.sides) out[s] = { side: s, total: 0, today: 0, heads: 0, players: [] };
  for (const h of heads.values()) {
    if (!out[h.side]) continue;
    h.total = 0;
    for (const d of days) h.total += h.best[d] || 0;
    h.today = h.best[today] || 0;
    out[h.side].heads++;
  }
  for (const d of days) {
    for (const s of ev.sides) {
      let n = 0, sum = 0;
      for (const h of heads.values()) {
        if (h.side !== s || h.joined > d) continue;
        n++; sum += h.best[d] || 0;
      }
      const avg = n ? Math.round(sum / n) : 0;
      out[s].total += avg;
      if (d === today) out[s].today = avg;
    }
  }
  for (const s of ev.sides) {
    out[s].players = [...heads.values()].filter(h => h.side === s)
      .sort((a, b) => b.total - a.total || b.today - a.today)
      .slice(0, PLAYERS_SHOWN)
      .map(h => ({ name: h.name || 'ANON', today: h.today, total: h.total }));
  }
  return { sides: out, heads, headOf };
}

const sideOfPids = (data, pids) => {
  const mine = data.sides.filter(r => pids.includes(r.pid)).sort((a, b) => a.at - b.at);
  return mine.length ? mine[0].side : null;
};

async function view(db, id, ev, today, pids) {
  const data = await readAll(db, id);
  const st = standings(ev, data, today);
  const side = sideOfPids(data, pids);
  let mine = null;
  if (side && pids.length) {
    const h = st.heads.get(st.headOf(pids.find(p => data.sides.some(r => r.pid === p)) || pids[0]));
    mine = { side, today: h ? h.today : 0, total: h ? h.total : 0 };
  }
  const v = await db.prepare('SELECT winner, totals, at FROM snow_verdict WHERE event = ?1').bind(id).first().catch(() => null);
  return { event: id, open: snowOpen(ev, today), day: today, from: ev.from, to: ev.to, days: ev.days,
           sides: st.sides, mine, quests: await questView(db, id, pids, today),
           verdict: v ? { winner: v.winner.split(','), totals: JSON.parse(v.totals), at: v.at } : null };
}

async function join(req, env, ev, id, b, today, who) {
  const side = String(b.side || '');
  if (!ev.sides.includes(side)) return reply({ error: 'no such side' }, 400);
  await ensureSnow(env.DB);
  const data = await readAll(env.DB, id);
  const had = sideOfPids(data, who.pids);
  if (had) return reply(Object.assign({ already: true }, await view(env.DB, id, ev, today, who.pids)));
  // a new profile, counted against the address for the day
  const ip = clientIp(req);
  const a = await env.DB.prepare('SELECT n FROM snow_ip WHERE event = ?1 AND ip = ?2 AND day = ?3').bind(id, ip, today).first();
  if (a && a.n >= NEW_PER_IP) return reply({ error: 'too many new profiles' }, 429);
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO snow_side (event, pid, side, name, at) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(id, b.pid, side, words(b.name, 24) || null, Date.now()),
    env.DB.prepare(`INSERT INTO snow_ip (event, ip, day, n) VALUES (?1, ?2, ?3, 1)
                    ON CONFLICT (event, ip, day) DO UPDATE SET n = n + 1`).bind(id, ip, today),
    env.DB.prepare('DELETE FROM snow_ip WHERE event = ?1 AND day <> ?2').bind(id, today)
  ]);
  return reply(Object.assign({ joined: side }, await view(env.DB, id, ev, today, who.pids)));
}

/* THE HAUL's score is what it delivered: never more presents than its kills
   could have left, never more for them than the longest line pays. */
export function haulPlausible(r) {
  if (!(r.time >= MIN_TIME) || !(r.score > 0)) return false;
  if (r.presents > r.kills * HAUL_PER.kill + HAUL_PER.extra) return false;
  const each = (HAUL_PER.base + HAUL_PER.per * Math.min(HAUL_LINE, r.longest || HAUL_LINE)) * (1 + 0.05 * r.wave) * 2;   // × 2: an escalated run's score
  return r.score <= r.presents * each + 1000;
}
/* THE TWELVE DAYS' score: a boss a day and its bonuses, and what its bodies
   are worth, bounded by the days it held. */
export function daysPlausible(r, open) {
  if (!(r.time >= MIN_TIME) || !(r.score > 0)) return false;
  if (r.cleared > r.wave || r.cleared > open || r.wave > open) return false;
  const n = r.wave, perDays = n * (n + 1) / 2;
  const top = (DAYS_PTS.boss * 2 + DAYS_PTS.clean) * perDays + DAYS_PTS.finish * n + KILL_AVG * r.kills * (1 + 0.05 * 25) + 300 * 60;
  return r.score <= top * 2;
}

async function run(req, env, ev, id, b, today, who) {
  return b.mode === 'days' ? runDays(req, env, ev, id, b, today, who) : runHaul(req, env, ev, id, b, today, who);
}
// the run prize: the first run of a minute or more, of either kind
async function runPrize(env, ev, id, b, r, who) {
  return r.time >= PAY_TIME && await pay(env.DB, b.pid, ev.pay.run, id + ':run',
    { note: ev.notes.run, others: who.pids.filter(p => p !== b.pid) }) ? ev.pay.run : 0;
}
async function runHaul(req, env, ev, id, b, today, who) {
  const r = { score: int(b.score, 1e9), wave: int(b.wave, 1000), kills: int(b.kills, 1e5), time: int(b.time, 86400),
              presents: int(b.presents, 1e6), longest: int(b.longest === undefined ? HAUL_LINE : b.longest, 1e4) };
  for (const f of Object.keys(r)) if (r[f] === null) return reply({ error: 'bad field: ' + f }, 400);
  if (!haulPlausible(r)) return reply({ error: 'implausible run' }, 422);
  await ensureSnow(env.DB);
  const data = await readAll(env.DB, id);
  if (!sideOfPids(data, who.pids)) return reply({ error: 'pick a side first' }, 409);
  const name = words(b.name, 24);
  const stmts = [
    env.DB.prepare(`INSERT INTO snow_run (event, pid, day, score, wave, kills, time, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
                    ON CONFLICT (event, pid, day) DO UPDATE SET score = excluded.score, wave = excluded.wave,
                      kills = excluded.kills, time = excluded.time, at = excluded.at
                    WHERE excluded.score > snow_run.score`)
      .bind(id, b.pid, today, r.score, r.wave, r.kills, r.time, Date.now())
  ];
  // the callsign it flew under, on its side's row, whichever of the account's devices that row came from
  const mine = who.pids.slice(0, 50);
  if (name) stmts.push(env.DB.prepare(`UPDATE snow_side SET name = ?2 WHERE event = ?1 AND pid IN (${mine.map((_, i) => '?' + (i + 3)).join(', ')})`)
    .bind(id, name, ...mine));
  await env.DB.batch(stmts);
  const paid = await runPrize(env, ev, id, b, r, who);
  return reply(Object.assign({ filed: true, mode: 'haul', paid, questsDone: [] }, await view(env.DB, id, ev, today, who.pids)));
}
async function runDays(req, env, ev, id, b, today, who) {
  const r = { score: int(b.score, 1e9), wave: int(b.wave, ev.days), kills: int(b.kills, 1e5), time: int(b.time, 86400),
              cleared: int(b.cleared, ev.days) };
  for (const f of Object.keys(r)) if (r[f] === null) return reply({ error: 'bad field: ' + f }, 400);
  const open = daysOpen(today);
  if (!daysPlausible(r, open)) return reply({ error: 'implausible run' }, 422);
  /* What the quests count (src/quests.js): the bosses it felled (each once a
     run, and only the days it reached), the days it held without a hit, the
     golden eggs it shot, the doves felled together. */
  const t = b.tally && typeof b.tally === 'object' ? b.tally : {};
  const tally = { felled: {} };
  for (const k of TALLY_KEYS) { const v = int(t[k], 1e5); tally[k] = v === null ? 0 : v; }
  const reached = TWELVE.slice(0, r.wave).map(D => D.boss);
  let felled = 0;
  for (const k of Object.keys(t.felled && typeof t.felled === 'object' ? t.felled : {})) {
    const v = int(t.felled[k], 1);
    if (v === null || !reached.includes(k)) return reply({ error: 'implausible run' }, 422);
    if (v) { tally.felled[k] = 1; felled++; }
  }
  if (felled > r.cleared + 1 || tally.clean > r.cleared + 1 || tally.together > 1 || tally.eggs > r.kills)
    return reply({ error: 'implausible run' }, 422);
  const paid = await runPrize(env, ev, id, b, r, who);
  const q = await questTurnIn(env.DB, id, b.pid, who.pids, { time: r.time, score: r.score, kills: r.kills, wave: r.wave, cleared: r.cleared, tally }, today);
  return reply(Object.assign({ filed: true, mode: 'days', paid, questsDone: q.done }, await view(env.DB, id, ev, today, who.pids)));
}

export default async function snow(req, env) {
  const today = utcDay();
  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams;
    const id = q.get('event') || '';
    const ev = hasOwn(SNOW, id) ? SNOW[id] : null;
    if (!ev) return reply({ error: 'no such event' }, 404);
    const who = await pidsOf(req, env, q.get('pid'));
    return reply(await view(env.DB, id, ev, today, who.pids));
  }
  if (req.method !== 'POST') return reply({ error: 'method not allowed' }, 405);
  if (!originOk(req)) return reply({ error: 'not from here' }, 403);
  if (!/^application\/json/.test(req.headers.get('content-type') || '')) return reply({ error: 'json only' }, 415);
  let b;
  try { b = await req.json(); } catch (e) { return reply({ error: 'bad json' }, 400); }
  if (!b || typeof b !== 'object') return reply({ error: 'bad json' }, 400);
  const id = String(b.event || '');
  const ev = hasOwn(SNOW, id) ? SNOW[id] : null;
  if (!ev) return reply({ error: 'no such event' }, 404);
  if (!isPid(b.pid)) return reply({ error: 'bad pid' }, 400);
  if (!snowOpen(ev, today)) return reply({ error: 'the event is closed' }, 409);
  const who = await pidsOf(req, env, b.pid);
  if (b.op === 'side') return join(req, env, ev, id, b, today, who);
  if (b.op === 'run') return run(req, env, ev, id, b, today, who);
  return reply({ error: 'bad op' }, 400);
}

/* The cron's part (index.js): every event whose last day has passed gets its
   verdict filed once, and its winners paid. Safe to run every day and beside
   itself: the verdict row is written once, payments are once per reason. */
export async function snowVerdicts(env, today = utcDay()) {
  if (!env || !env.DB) return;
  await ensureSnow(env.DB);
  for (const [id, ev] of Object.entries(SNOW)) {
    if (today <= ev.to) continue;
    const had = await env.DB.prepare('SELECT paid FROM snow_verdict WHERE event = ?1').bind(id).first();
    if (had && had.paid) continue;
    const data = await readAll(env.DB, id);
    const st = standings(ev, data, ev.to);
    const top = Math.max(...ev.sides.map(s => st.sides[s].total));
    const winners = ev.sides.filter(s => st.sides[s].total === top && st.sides[s].heads > 0);
    const totals = Object.fromEntries(ev.sides.map(s => [s, st.sides[s].total]));
    await env.DB.prepare('INSERT OR IGNORE INTO snow_verdict (event, winner, totals, paid, at) VALUES (?1, ?2, ?3, 0, ?4)')
      .bind(id, winners.join(',') || 'none', JSON.stringify(totals), Date.now()).run();
    const v = await env.DB.prepare('SELECT winner FROM snow_verdict WHERE event = ?1').bind(id).first();
    const won = v.winner.split(',');
    for (const h of st.heads.values()) {
      if (!won.includes(h.side) || !Object.keys(h.best).length) continue;
      const pids = [...h.pids].sort();
      const flew = pids.filter(p => data.runs.some(r => r.pid === p));
      const to = (flew.length ? flew : pids)[0];
      await pay(env.DB, to, ev.pay.win, id + ':win', { note: ev.notes.win, others: pids.filter(p => p !== to) })
        .catch(e => console.error('snow pay', e && e.message));
    }
    await env.DB.prepare('UPDATE snow_verdict SET paid = 1 WHERE event = ?1').bind(id).run();
  }
}
