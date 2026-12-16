/* ===========================================================================
   /api/packs — packs, and THE FIRST SNOW's Christmas calendar
   (what is in a pack: src/pack-items.js; the looks it gives: src/looks.js)

     GET  ?pid=                       what this player holds and has drawn: each
                                      pack's odds, price and collection, the
                                      packs waiting to be opened, the calendar's
                                      doors, the balance, and whether signed in
     POST {op:'door', pid, day}       a door of the calendar: its pack
     POST {op:'buy',  pid, kind}      a pack, for VOID CREDITS the game earned
     POST {op:'open', pid, id}        a pack opened, signed in: drawn here

   HELD, THEN OPENED. A pack is held by a pid, like the currency (an account
   holds every pack of every profile it has played on), and opened by an
   account, because what comes out is a look the account owns (look_grants)
   and wears on its profile. A pack held before signing in waits for it.

   ONE DRAW, ON THE SERVER, ONCE. Opening writes the pack's contents to its
   row under compare-and-swap, so a pack opened twice, by a retry or a second
   device, gives what it gave the first time and nothing more. The odds come
   from src/pack-items.js and are shown on every pack.

   DUPLICATES (9 Dec 2026). A slot can give a look the account already has
   (granted, or up for sale on the aftermarket): it is marked dupe, and pays
   its rarity's DUPE_CREDITS to the profile that held the pack, once, with
   the opening (its reason 'pack:<id>:refund').

   BOUGHT WITH CREDITS, NEVER WITH MONEY. A pack is bought with VOID CREDITS,
   any of them, however they came (the user, 5 Dec 2026: credits are one
   currency, and the aftermarket (src/market.js) is a free way to earn them by selling
   looks). Nothing takes money for a pack directly: money buys credits.

   THE CALENDAR. A door a day from the event's first day to its last, one
   pack behind each, a YEAR 1 CELEBRATION PACK behind the starred doors and a
   YEAR 1 OG PACK behind the rest. A door missed stays open until the event
   ends: the calendar rewards coming back, it does not punish a day away.
   CAL_ANYTIME (or SNOW_ANYTIME) in the environment opens the first door
   early, for a local test.

   A DOOR IS AN ACCOUNT'S (7 Dec 2026). A guest sees the calendar but opens
   no door: clearing the browser starts a new profile with a calendar of its
   own, and its packs could be gathered into one account by signing in, door
   after door. Signed in, a door gives its pack once across the account, to
   the account's first profile, which every device adds up.

   ONE PACK A REASON. A reason gives its pack once across an account (a
   door, a quest, a pack by hand), but only across the profiles the account
   has when it gives. Profiles that each got it as guests, then signed in
   together, still count it once: the one opened, or else the oldest
   (canonical). The others are not shown and cannot be opened. A bought pack
   has a reason of its own, so it is always its own.
   ========================================================================= */
import { originOk, ensureAuth } from './auth.js';
import { ensureWallet, pay, isPid, pidsOf, balanceSql } from './wallet.js';
import { PACKS, PACK_ITEMS, RARITIES, DUPE_CREDITS } from './pack-items.js';
import { ensureMarket } from './market.js';
import { once } from './once.js';

export const CALENDAR = {
  'first-snow-2026': {
    n: 'THE FIRST SNOW', from: '2026-12-07', to: '2026-12-31',
    celebration: ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-24', '2026-12-25', '2026-12-31']
  }
};
export const CAL_ID = 'first-snow-2026';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS packs (
     id       TEXT PRIMARY KEY,
     pid      TEXT    NOT NULL,      -- who holds it
     kind     TEXT    NOT NULL,      -- PACKS' key
     reason   TEXT    NOT NULL,      -- how it came: 'cal:<event>:<day>' | 'buy:<id>' | by hand
     at       INTEGER NOT NULL,
     opened   INTEGER,               -- when, or null while it waits
     account  TEXT,                  -- who opened it
     contents TEXT,                  -- what it gave, as JSON
     UNIQUE (pid, reason))`,
  `CREATE INDEX IF NOT EXISTS packs_pid ON packs (pid)`
];
// the same tables as plain SQL, for scripts/pack.mjs (a pack given by hand)
export const PACKS_SCHEMA = SCHEMA.map(s => s.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ') + ';').join('\n');
// once an isolate, and never a promise shared between requests (src/once.js)
const setUp = once(db => db.batch(SCHEMA.map(s => db.prepare(s))));
export function ensurePacks(db) { return setUp(db); }

const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const anytime = () => !!(typeof process !== 'undefined' && process.env && (process.env.CAL_ANYTIME || process.env.SNOW_ANYTIME));
const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const marks = (n, from) => Array.from({ length: n }, (_, i) => '?' + (i + from)).join(', ');

/* A random number in [0, 1) from the platform's own source. Tests hand in
   their own (setPackRandom), so a draw can be checked. */
let rand = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
export function setPackRandom(fn) { rand = fn; }
const newId = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); };

export const doorKind = (cal, day) => cal.celebration.includes(day) ? 'celebration-y1' : 'og-y1';
function doorsOf(cal, today) {
  const out = [];
  const open = anytime() && today < cal.from ? cal.from : today;   // a local test sees the first door
  for (let t = Date.parse(cal.from + 'T00:00:00Z'); ; t += 864e5) {
    const day = utcDay(t);
    if (day > cal.to) break;
    out.push({ day, n: Number(day.slice(8)), kind: doorKind(cal, day), star: cal.celebration.includes(day),
               ready: day <= open && today <= cal.to });
  }
  return out;
}

/* Who is asking: the pid, and signed in, every pid of the account (wallet.js). */
const who = (req, env, pid) => pidsOf(req, env, pid);

/* ONE PACK A REASON: of these rows (one account's), the ones that count, by
   id. For each reason, the row opened (the earliest, if more than one was),
   else the oldest. */
export function canonical(rows) {
  const best = new Map();
  const rank = r => [r.opened ? 0 : 1, r.opened || r.at, r.id];
  const less = (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
  for (const r of rows) { const b = best.get(r.reason); if (!b || less(r, b)) best.set(r.reason, r); }
  return new Set([...best.values()].map(r => r.id));
}

/* Gives `pid` a pack of `kind` for `reason`, once across these pids. True if this call gave it. */
export async function givePack(db, pid, kind, reason, pids = [pid]) {
  if (!hasOwn(PACKS, kind) || !isPid(pid)) throw new Error('bad pack');
  await ensurePacks(db);
  const all = [...new Set([pid, ...pids.filter(isPid)])];
  const r = await db.prepare(`INSERT OR IGNORE INTO packs (id, pid, kind, reason, at)
     SELECT ?1, ?2, ?3, ?4, ?5 WHERE NOT EXISTS (SELECT 1 FROM packs WHERE reason = ?4 AND pid IN (${marks(all.length, 6)}))`)
    .bind(newId(), pid, kind, reason, Date.now(), ...all).run();
  return !!(r && r.meta && r.meta.changes);
}

/* The looks of a set the account already holds (granted, by a pack or a hand),
   and with `listed`, the ones it has up for sale too: a draw counts those as
   held, so one comes out a duplicate rather than a second copy.
   The account's grants are read whole and kept to the set here, not with an
   IN list of the set's looks: D1 binds at most 100 values a statement, and the
   OG pack alone holds more looks than that. */
async function heldLooks(db, account, set, listed) {
  const keys = new Set(PACK_ITEMS.filter(it => it.set === set).map(it => it.kind + ':' + it.id));
  if (!account || !keys.size) return new Set();
  const res = await db.prepare(`SELECT item FROM look_grants WHERE account = ?1`).bind(account).all();
  const out = new Set();
  for (const r of (res && res.results) || []) if (keys.has(r.item)) out.add(r.item);
  if (listed) {
    await ensureMarket(db);
    const up = await db.prepare(`SELECT item FROM market WHERE seller = ?1 AND status = 'open'`).bind(account).all();
    for (const r of (up && up.results) || []) if (keys.has(r.item)) out.add(r.item);
  }
  return out;
}

/* The draw: `size` slots, each a rarity by weight (the last no lower than the
   pack's floor), then any look of it in the set but one this pack has already
   given; a rarity with none gives the nearest that has some (lower first). A
   look in `held` comes out a DUPLICATE: dupe, and its DUPE_CREDITS, which
   `refund` adds up. */
export function drawPack(kind, held) {
  const P = PACKS[kind], pool = PACK_ITEMS.filter(it => it.set === kind), own = new Set(held);
  const got = [], inPack = new Set();
  let refund = 0;
  for (let slot = 0; slot < P.size; slot++) {
    const floor = slot === P.size - 1 && P.floor ? RARITIES.findIndex(r => r.id === P.floor) : 0;
    const tiers = RARITIES.slice(floor);
    let x = rand() * tiers.reduce((a, r) => a + r.w, 0), ri = floor;
    for (const r of tiers) { if ((x -= r.w) < 0) break; ri++; }
    ri = Math.min(ri, RARITIES.length - 1);
    const order = [ri];
    for (let d = 1; d < RARITIES.length; d++) { if (ri - d >= floor) order.push(ri - d); if (ri + d < RARITIES.length) order.push(ri + d); }
    let pick = null;
    for (const t of order) {
      const left = pool.filter(it => it.r === RARITIES[t].id && !inPack.has(it.kind + ':' + it.id));
      if (left.length) { pick = left[Math.floor(rand() * left.length)]; break; }
    }
    if (!pick) break;   // a set smaller than a pack: it has given everything once
    const key = pick.kind + ':' + pick.id;
    inPack.add(key);
    const out = { kind: pick.kind, id: pick.id, n: pick.n, r: pick.r, hull: pick.hull };
    if (own.has(key)) { out.dupe = true; out.credits = DUPE_CREDITS[pick.r] || 0; refund += out.credits; }
    got.push(out);
  }
  return { items: got, refund };
}

async function view(db, today, w) {
  await ensurePacks(db);
  await ensureWallet(db);
  const pids = w.pids;
  let held = [], recent = [], claimed = new Set(), balance = 0;
  if (pids.length) {
    const all = ((await db.prepare(`SELECT id, kind, reason, at, opened, contents FROM packs WHERE pid IN (${marks(pids.length, 1)}) ORDER BY at`)
      .bind(...pids).all()).results) || [];
    const keep = canonical(all), rows = all.filter(r => keep.has(r.id));
    held = rows.filter(r => !r.opened).map(r => ({ id: r.id, kind: r.kind, at: r.at }));
    recent = rows.filter(r => r.opened).sort((a, b) => b.opened - a.opened).slice(0, 5)
      .map(r => ({ id: r.id, kind: r.kind, opened: r.opened, contents: JSON.parse(r.contents || '{}') }));
    for (const r of rows) if (r.reason.startsWith('cal:')) claimed.add(r.reason);
    const bal = await db.prepare(`SELECT ${balanceSql(pids.length)} AS n`).bind(...pids).first();
    balance = Number(bal && bal.n) || 0;
  }
  const out = {};
  for (const [k, P] of Object.entries(PACKS)) {
    const owned = w.account ? (await heldLooks(db, w.account.id, k)).size : 0;
    const total = RARITIES.reduce((a, r) => a + r.w, 0);
    out[k] = { n: P.n, size: P.size, price: P.price, buy: !!P.buy, floor: P.floor || null,
               odds: RARITIES.map(r => ({ id: r.id, n: r.n, col: r.col, pct: Math.round(r.w / total * 1000) / 10 })),
               held: held.filter(h => h.kind === k).length, owned, total: PACK_ITEMS.filter(it => it.set === k).length };
  }
  const cal = CALENDAR[CAL_ID];
  const doors = doorsOf(cal, today).map(d => Object.assign(d, { claimed: claimed.has('cal:' + CAL_ID + ':' + d.day) }));
  return { signedIn: !!w.account, packs: out, held, recent, balance, dupes: DUPE_CREDITS,
           calendar: { event: CAL_ID, n: cal.n, from: cal.from, to: cal.to, today, doors } };
}

async function door(env, w, b, today) {
  const cal = CALENDAR[CAL_ID], day = String(b.day || '');
  const d = doorsOf(cal, today).find(x => x.day === day);
  if (!d) return reply({ error: 'no such door' }, 404);
  if (!d.ready) return reply({ error: 'that door is not open' }, 409);
  // A DOOR IS AN ACCOUNT'S: to its first profile, once across all of them
  if (!w.account || !w.pid) return reply(Object.assign({ error: 'sign in to open a door' }, await view(env.DB, today, w)), 401);
  const to = w.mine[0] || w.pid;
  const gave = await givePack(env.DB, to, d.kind, 'cal:' + CAL_ID + ':' + day, w.pids);
  return reply(Object.assign({ door: day, gave: gave ? d.kind : null, already: !gave }, await view(env.DB, today, w)));
}

async function buy(env, w, b, today) {
  const kind = String(b.kind || ''), P = hasOwn(PACKS, kind) ? PACKS[kind] : null;
  if (!P) return reply({ error: 'no such pack' }, 404);
  if (!P.buy || !(P.price > 0)) return reply({ error: 'that pack is not sold' }, 409);
  await ensurePacks(env.DB); await ensureWallet(env.DB);
  if (!w.pid) return reply({ error: 'bad pid' }, 400);
  const id = newId(), reason = 'buy:' + id, now = Date.now(), ps = w.pids;
  // the spend, only if the balance (each reason once) covers it, and the pack, only if the spend landed: one batch
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO wallet (pid, reason, amount, kind, note, at)
       SELECT ?1, ?2, ?3, 'spent', ?4, ?5
       WHERE ${balanceSql(ps.length, 7)} >= ?6`)
      .bind(w.pid, reason, -P.price, P.n, now, P.price, ...ps),
    env.DB.prepare(`INSERT INTO packs (id, pid, kind, reason, at)
       SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM wallet WHERE pid = ?2 AND reason = ?4)`)
      .bind(id, w.pid, kind, reason, now)
  ]);
  const got = await env.DB.prepare('SELECT 1 AS ok FROM packs WHERE id = ?1').bind(id).first();
  if (!got) return reply(Object.assign({ error: 'not enough VOID CREDITS' }, await view(env.DB, today, w)), 402);
  return reply(Object.assign({ bought: kind }, await view(env.DB, today, w)));
}

async function open(env, w, b, today) {
  if (!w.account) return reply({ error: 'sign in to open packs' }, 401);
  const id = String(b.id || ''), db = env.DB;
  await ensurePacks(db); await ensureAuth(db);
  const row = await db.prepare(`SELECT id, pid, kind, reason, opened, contents FROM packs WHERE id = ?1 AND pid IN (${marks(w.pids.length, 2)})`)
    .bind(id, ...w.pids).first();
  if (!row) return reply({ error: 'no such pack' }, 404);
  if (row.opened) return reply(Object.assign({ opened: row.kind, already: true }, JSON.parse(row.contents || '{}'), await view(db, today, w)));
  // ONE PACK A REASON: a second copy of a door's or a quest's pack, gathered from another profile, never opens
  const same = ((await db.prepare(`SELECT id, reason, at, opened FROM packs WHERE reason = ?1 AND pid IN (${marks(w.pids.length, 2)})`)
    .bind(row.reason, ...w.pids).all()).results) || [];
  if (!canonical(same).has(row.id)) return reply(Object.assign({ error: 'that pack is already yours once' }, await view(db, today, w)), 409);
  const held = await heldLooks(db, w.account.id, row.kind, true);
  const drawn = drawPack(row.kind, held);
  const now = Date.now(), acct = w.account.id;
  const why = 'FROM A ' + PACKS[row.kind].n, fresh = drawn.items.filter(it => !it.dupe);
  /* Opened, its looks granted and its duplicates paid back: one batch (a
     transaction), each later statement only if THIS call's UPDATE took (its
     own time and account), as market.js buy does. Marked opened first and
     granted after, a failure or a dropped request between them left a pack
     opened with nothing in it, for good: a retry only replays the contents. */
  const mine = `EXISTS (SELECT 1 FROM packs WHERE id = ?1 AND opened = ?2 AND account = ?3)`;
  await ensureWallet(db);
  await db.batch([
    db.prepare('UPDATE packs SET opened = ?2, account = ?3, contents = ?4 WHERE id = ?1 AND opened IS NULL')
      .bind(id, now, acct, JSON.stringify(drawn)),
    ...fresh.map(it => db.prepare(`INSERT OR IGNORE INTO look_grants (account, item, why, at) SELECT ?3, ?4, ?5, ?2 WHERE ${mine}`)
      .bind(id, now, acct, it.kind + ':' + it.id, why)),
    ...(drawn.refund > 0 && isPid(row.pid) ? [db.prepare(`INSERT OR IGNORE INTO wallet (pid, reason, amount, kind, note, at)
       SELECT ?4, ?5, ?6, 'earned', ?7, ?2 WHERE ${mine} AND NOT EXISTS (SELECT 1 FROM wallet WHERE reason = ?5 AND pid = ?4)`)
      .bind(id, now, acct, row.pid, 'pack:' + id + ':refund', drawn.refund, (PACKS[row.kind].n + ': DUPLICATES').slice(0, 80))] : [])
  ]);
  const won = await db.prepare('SELECT 1 AS ok FROM packs WHERE id = ?1 AND opened = ?2 AND account = ?3').bind(id, now, acct).first();
  if (!won) {   // opened elsewhere a moment ago: what it gave there
    const again = await db.prepare('SELECT kind, contents FROM packs WHERE id = ?1').bind(id).first();
    return reply(Object.assign({ opened: again.kind, already: true }, JSON.parse(again.contents || '{}'), await view(db, today, w)));
  }
  return reply(Object.assign({ opened: row.kind }, drawn, await view(db, today, w)));
}

export default async function packs(req, env) {
  const today = utcDay();
  await ensureAuth(env.DB);
  if (req.method === 'GET') {
    const w = await who(req, env, new URL(req.url).searchParams.get('pid'));
    return reply(await view(env.DB, today, w));
  }
  if (req.method !== 'POST') return reply({ error: 'method not allowed' }, 405);
  if (!originOk(req)) return reply({ error: 'not from here' }, 403);
  if (!/^application\/json/.test(req.headers.get('content-type') || '')) return reply({ error: 'json only' }, 415);
  let b;
  try { b = await req.json(); } catch (e) { return reply({ error: 'bad json' }, 400); }
  if (!b || typeof b !== 'object' || !isPid(b.pid)) return reply({ error: 'bad pid' }, 400);
  const w = await who(req, env, b.pid);
  // written to the profile asking, unless it is another account's: then to this account's first (wallet.js, pidsOf)
  if (!w.pid) return reply({ error: 'that profile is another account\'s' }, 403);
  b.pid = w.pid;
  if (b.op === 'door') return door(env, w, b, today);
  if (b.op === 'buy') return buy(env, w, b, today);
  if (b.op === 'open') return open(env, w, b, today);
  return reply({ error: 'bad op' }, 400);
}
