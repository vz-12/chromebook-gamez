/* ===========================================================================
   /api/market — THE AFTERMARKET: players' looks, for VOID CREDITS

     GET  ?pid=                          what is up for sale (each look once: its
                                         cheapest listing and how many), what
                                         sold lately, and signed in: this
                                         account's listings, the looks it may
                                         list, what it may spend, its history
     POST {op:'list', pid, item, price}  one of the account's looks, up for sale
     POST {op:'off',  pid, id}           a listing taken down: the look comes back
     POST {op:'buy',  pid, id, price}    a listing bought: the look is the
                                         buyer's, the price less the cut is the
                                         seller's

   The user, 7 Dec 2026: player to player, open to every signed-in player.
   Anyone lists a look they own at a price they set; anyone else buys it with
   VOID CREDITS; the look moves to the buyer's account.

   WHAT CAN BE SOLD. A pack's look (src/pack-items.js: a skin, a decal on the
   wings, a trail) that came out of a pack, or was bought here: its grant
   says so ('FROM A … PACK', 'FROM THE AFTERMARKET'). A look given by the
   team, or owned by a perk, is never for sale.

   HELD BY THE MARKET WHILE IT IS UP. Listing takes the look off the seller's
   account (its grant goes into the listing, why and when), so it cannot be
   worn, listed twice or sold twice. Taking it down puts the grant back as it
   was. A sale gives the buyer a grant of their own.

   ONE BATCH, ONCE. A purchase is one D1 batch (a transaction): the buyer's
   spend, written only while the listing is open, the buyer does not hold
   the look, the day's purchases are under the cap and what they may spend
   covers the price; then the listing marked sold, only if that spend landed;
   then the look and the seller's credits, only for that sale. Two buyers at
   once: the first takes it, the second's spend never lands.

   THE CUT. The house keeps CUT_PCT of a sale (rounded up, at least one
   credit) and pays the seller the rest: credits leave the game, so trading
   a look back and forth costs something.

   THE BOUNDS. Each rarity has a floor and a ceiling (BOUNDS), so a common
   look cannot be priced at a fortune to carry one account's credits to
   another, nor a legendary given away for one.

   GIFTS BUY PACKS. What a buyer may spend here is their balance less the
   part of their gifts not yet spent on packs (wallet.js, tradeSql): a gift is
   paid to every new account, and accounts cost nothing to make.

   LIMITS. MAX_OPEN listings up at once per account; BUYS_A_DAY purchases a
   UTC day per account. MARKET_OFF in the environment closes listing and
   buying (taking a listing down still works, so every look can come home).
   ========================================================================= */
import { originOk, ensureAuth } from './auth.js';
import { ensureWallet, isPid, pidsOf, balanceSql, tradeSql } from './wallet.js';
import { PACKS, PACK_ITEMS, RARITIES } from './pack-items.js';
import { once } from './once.js';

export const CUT_PCT = 10;
export const BOUNDS = { common: [10, 150], rare: [25, 400], epic: [60, 1200], legendary: [150, 3000] };
export const MAX_OPEN = 12;
export const BUYS_A_DAY = 10;
export const cutOf = price => Math.max(1, Math.ceil(price * CUT_PCT / 100));
const FROM_MARKET = 'FROM THE AFTERMARKET';
// a grant that may be sold: out of a pack, or bought here
const SELLABLE_WHY = `(why LIKE 'FROM A %PACK' OR why = '${FROM_MARKET}')`;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS market (
     id         TEXT PRIMARY KEY,
     seller     TEXT    NOT NULL,      -- the account selling
     seller_pid TEXT    NOT NULL,      -- the profile its credits are paid to
     item       TEXT    NOT NULL,      -- '<kind>:<id>', a PACK_ITEMS look
     price      INTEGER NOT NULL,      -- VOID CREDITS
     status     TEXT    NOT NULL,      -- 'open' | 'sold' | 'off'
     why        TEXT,                  -- the seller's grant, held while it is up:
     got        INTEGER,               --   its why and when, to put back
     at         INTEGER NOT NULL,      -- listed
     buyer      TEXT,                  -- the account that bought it
     buyer_pid  TEXT,
     sold       INTEGER)               -- when it sold, or was taken down`,
  `CREATE INDEX IF NOT EXISTS market_open ON market (status, item, price)`,
  `CREATE INDEX IF NOT EXISTS market_seller ON market (seller, status)`,
  `CREATE INDEX IF NOT EXISTS market_buyer ON market (buyer, sold)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS market_once ON market (seller, item) WHERE status = 'open'`
];
// once an isolate, and never a promise shared between requests (src/once.js)
const setUp = once(db => db.batch(SCHEMA.map(s => db.prepare(s))));
export function ensureMarket(db) { return setUp(db); }

const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const marks = (n, from) => Array.from({ length: n }, (_, i) => '?' + (i + from)).join(', ');
const newId = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); };
const dayStart = (t = Date.now()) => Date.parse(new Date(t).toISOString().slice(0, 10) + 'T00:00:00Z');
const closed = env => !!(env && env.MARKET_OFF && String(env.MARKET_OFF) !== '0');

const ITEMS = new Map(PACK_ITEMS.map(it => [it.kind + ':' + it.id, it]));
export const lookOf = item => (typeof item === 'string' && ITEMS.get(item)) || null;
const face = (item, extra) => {
  const it = lookOf(item);
  return it ? Object.assign({ item, kind: it.kind, id: it.id, n: it.n, r: it.r, set: it.set, hull: it.hull }, extra || {}) : null;
};
const priceOk = (it, p) => Number.isInteger(p) && hasOwn(BOUNDS, it.r) && p >= BOUNDS[it.r][0] && p <= BOUNDS[it.r][1];

/* What may be spent here, and what a day's purchases have used. */
async function means(db, w) {
  if (!w.pids.length) return { balance: 0, spendable: 0, bought: 0 };
  const n = w.pids.length;
  const r = await db.prepare(`SELECT ${balanceSql(n)} AS bal, ${tradeSql(n)} AS spend,
      (SELECT COUNT(*) FROM wallet WHERE pid IN (${marks(n, 1)}) AND reason LIKE 'mkt:%:buy' AND at >= ?${n + 1}) AS today`)
    .bind(...w.pids, dayStart()).first();
  const balance = Number(r && r.bal) || 0;
  return { balance, spendable: Math.max(0, Math.min(balance, Number(r && r.spend) || 0)), bought: Number(r && r.today) || 0 };
}

async function view(env, w) {
  const db = env.DB;
  await ensureMarket(db); await ensureWallet(db);
  const me = w.account ? w.account.id : '';
  // each look once: its cheapest listing (not this account's), and how many there are
  const up = ((await db.prepare(`SELECT item, id, MIN(price) AS price, COUNT(*) AS n FROM market
      WHERE status = 'open' AND seller != ?1 GROUP BY item`).bind(me).all()).results) || [];
  // the last sale of each look, for a seller to price by
  const last = new Map((((await db.prepare(`SELECT item, price, MAX(sold) AS sold FROM market WHERE status = 'sold' GROUP BY item`)
    .all()).results) || []).map(r => [r.item, r.price]));
  const sales = (((await db.prepare(`SELECT item, price, sold FROM market WHERE status = 'sold' ORDER BY sold DESC LIMIT 8`)
    .all()).results) || []).map(r => face(r.item, { price: r.price, at: r.sold })).filter(Boolean);
  let owned = new Set(), mine = [], sellable = [], history = [];
  if (me) {
    const g = ((await db.prepare(`SELECT item, why FROM look_grants WHERE account = ?1`).bind(me).all()).results) || [];
    owned = new Set(g.map(r => r.item));
    sellable = g.filter(r => lookOf(r.item) && /^FROM A .*PACK$|^FROM THE AFTERMARKET$/.test(r.why || ''))
      .map(r => face(r.item, { last: last.get(r.item) || null }));
    mine = (((await db.prepare(`SELECT id, item, price, at FROM market WHERE seller = ?1 AND status = 'open' ORDER BY at DESC`)
      .bind(me).all()).results) || []).map(r => face(r.item, { lid: r.id, price: r.price, at: r.at, net: r.price - cutOf(r.price) })).filter(Boolean);
    history = (((await db.prepare(`SELECT id, item, price, seller, buyer, sold FROM market
        WHERE status = 'sold' AND (seller = ?1 OR buyer = ?1) ORDER BY sold DESC LIMIT 12`).bind(me).all()).results) || [])
      .map(r => face(r.item, { lid: r.id, sold: r.seller === me, price: r.price, net: r.seller === me ? r.price - cutOf(r.price) : -r.price, at: r.sold }))
      .filter(Boolean);
  }
  const looks = up.map(r => face(r.item, { lid: r.id, price: r.price, count: r.n, own: owned.has(r.item), last: last.get(r.item) || null }))
    .filter(Boolean).sort((a, b) => RARITIES.findIndex(x => x.id === b.r) - RARITIES.findIndex(x => x.id === a.r) || a.price - b.price);
  for (const s of sellable) { const c = up.find(r => r.item === s.item); s.cheapest = c ? c.price : null; }
  const m = await means(db, w);
  return { signedIn: !!w.account, open: !closed(env), cut: CUT_PCT, bounds: BOUNDS, maxOpen: MAX_OPEN, buysADay: BUYS_A_DAY,
           sets: Object.fromEntries(Object.entries(PACKS).map(([k, P]) => [k, P.n])),
           balance: m.balance, spendable: m.spendable, buysLeft: Math.max(0, BUYS_A_DAY - m.bought),
           looks, sales, mine, sellable, history };
}

async function list(env, w, b) {
  const db = env.DB, me = w.account.id, item = String(b.item || ''), it = lookOf(item), price = Number(b.price);
  if (!it) return reply({ error: 'that look cannot be sold here' }, 400);
  if (!priceOk(it, price)) return reply({ error: `a ${it.r} look sells for ${BOUNDS[it.r][0]} to ${BOUNDS[it.r][1]}` }, 400);
  const id = newId(), now = Date.now(), to = w.mine[0] || w.pid;
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO market (id, seller, seller_pid, item, price, status, why, got, at)
       SELECT ?1, ?2, ?3, item, ?4, 'open', why, at, ?5 FROM look_grants
       WHERE account = ?2 AND item = ?6 AND ${SELLABLE_WHY}
         AND (SELECT COUNT(*) FROM market WHERE seller = ?2 AND status = 'open') < ?7`)
      .bind(id, me, to, price, now, item, MAX_OPEN),
    db.prepare(`DELETE FROM look_grants WHERE account = ?1 AND item = ?2 AND EXISTS (SELECT 1 FROM market WHERE id = ?3 AND status = 'open')`)
      .bind(me, item, id)
  ]);
  const got = await db.prepare(`SELECT 1 AS ok FROM market WHERE id = ?1`).bind(id).first();
  if (!got) {
    const n = await db.prepare(`SELECT COUNT(*) AS n FROM market WHERE seller = ?1 AND status = 'open'`).bind(me).first();
    const why = (Number(n && n.n) || 0) >= MAX_OPEN ? [`at most ${MAX_OPEN} listings at once`, 409] : ['you do not have that look to sell', 409];
    return reply(Object.assign({ error: why[0] }, await view(env, w)), why[1]);
  }
  return reply(Object.assign({ listed: item, lid: id }, await view(env, w)));
}

async function off(env, w, b) {
  const db = env.DB, me = w.account.id, id = String(b.id || ''), now = Date.now();
  await db.batch([
    db.prepare(`UPDATE market SET status = 'off', sold = ?3 WHERE id = ?1 AND seller = ?2 AND status = 'open'`).bind(id, me, now),
    db.prepare(`INSERT OR IGNORE INTO look_grants (account, item, why, at)
       SELECT seller, item, COALESCE(why, '${FROM_MARKET}'), COALESCE(got, ?3) FROM market WHERE id = ?1 AND seller = ?2 AND status = 'off' AND sold = ?3`)
      .bind(id, me, now)
  ]);
  const row = await db.prepare(`SELECT status FROM market WHERE id = ?1 AND seller = ?2`).bind(id, me).first();
  if (!row) return reply(Object.assign({ error: 'no such listing' }, await view(env, w)), 404);
  if (row.status === 'sold') return reply(Object.assign({ error: 'it has already sold' }, await view(env, w)), 409);
  return reply(Object.assign({ off: id }, await view(env, w)));
}

async function buy(env, w, b) {
  const db = env.DB, me = w.account.id, id = String(b.id || ''), price = Number(b.price);
  const row = await db.prepare(`SELECT item, price, seller, status FROM market WHERE id = ?1`).bind(id).first();
  if (!row || row.status === 'off') return reply(Object.assign({ error: 'that listing is gone' }, await view(env, w)), 404);
  if (row.status === 'sold') return reply(Object.assign({ error: 'someone bought it first' }, await view(env, w)), 409);
  if (row.seller === me) return reply(Object.assign({ error: 'that listing is yours' }, await view(env, w)), 409);
  if (!Number.isInteger(price) || price !== row.price) return reply(Object.assign({ error: 'the price has changed' }, await view(env, w)), 409);
  const it = lookOf(row.item);
  if (!it) return reply({ error: 'that look cannot be sold here' }, 400);
  const now = Date.now(), spend = 'mkt:' + id + ':buy', earn = 'mkt:' + id + ':sold', ps = w.pids, n = ps.length;
  await db.batch([
    // the spend: only while it is open, not already the buyer's, under the day's cap, and covered
    db.prepare(`INSERT OR IGNORE INTO wallet (pid, reason, amount, kind, note, at)
       SELECT ?1, ?2, -m.price, 'spent', ?3, ?4 FROM market m
       WHERE m.id = ?5 AND m.status = 'open' AND m.price = ?6 AND m.seller != ?7
         AND NOT EXISTS (SELECT 1 FROM look_grants g WHERE g.account = ?7 AND g.item = m.item)
         AND (SELECT COUNT(*) FROM wallet WHERE pid IN (${marks(n, 10)}) AND reason LIKE 'mkt:%:buy' AND at >= ?8) < ?9
         AND ${tradeSql(n, 10)} >= m.price`)
      .bind(w.pid, spend, ('BOUGHT: ' + it.n).slice(0, 80), now, id, price, me, dayStart(now), BUYS_A_DAY, ...ps),
    // sold, only if that spend landed
    db.prepare(`UPDATE market SET status = 'sold', buyer = ?1, buyer_pid = ?2, sold = ?3
       WHERE id = ?4 AND status = 'open' AND EXISTS (SELECT 1 FROM wallet WHERE pid = ?2 AND reason = ?5)`)
      .bind(me, w.pid, now, id, spend),
    // the look, the buyer's
    db.prepare(`INSERT OR IGNORE INTO look_grants (account, item, why, at)
       SELECT buyer, item, '${FROM_MARKET}', ?2 FROM market WHERE id = ?1 AND status = 'sold' AND buyer = ?3 AND sold = ?2`)
      .bind(id, now, me),
    // and the price, less the cut, the seller's
    db.prepare(`INSERT OR IGNORE INTO wallet (pid, reason, amount, kind, note, at)
       SELECT seller_pid, ?1, ?2, 'earned', ?3, ?4 FROM market WHERE id = ?5 AND status = 'sold' AND buyer = ?6 AND sold = ?4`)
      .bind(earn, price - cutOf(price), ('SOLD ON THE AFTERMARKET: ' + it.n).slice(0, 80), now, id, me)
  ]);
  const done = await db.prepare(`SELECT status, buyer FROM market WHERE id = ?1`).bind(id).first();
  if (done && done.status === 'sold' && done.buyer === me)
    return reply(Object.assign({ bought: face(row.item, { lid: id, price }) }, await view(env, w)));
  // why not, as best it can be said now
  const v = await view(env, w);
  if (!done || done.status === 'off') return reply(Object.assign({ error: 'that listing is gone' }, v), 404);
  if (done.status === 'sold') return reply(Object.assign({ error: 'someone bought it first' }, v), 409);
  if (await db.prepare(`SELECT 1 AS ok FROM look_grants WHERE account = ?1 AND item = ?2`).bind(me, row.item).first())
    return reply(Object.assign({ error: 'you already have that look' }, v), 409);
  if (v.buysLeft <= 0) return reply(Object.assign({ error: `${BUYS_A_DAY} looks a day at most: more tomorrow` }, v), 429);
  if (v.spendable < price)
    return reply(Object.assign({ error: v.balance >= price ? 'gift credits buy packs, not other players\' looks' : 'not enough VOID CREDITS' }, v), 402);
  return reply(Object.assign({ error: 'could not buy it: try again' }, v), 409);
}

export default async function market(req, env) {
  await ensureAuth(env.DB);
  if (req.method === 'GET') {
    const w = await pidsOf(req, env, new URL(req.url).searchParams.get('pid'));
    return reply(await view(env, w));
  }
  if (req.method !== 'POST') return reply({ error: 'method not allowed' }, 405);
  if (!originOk(req)) return reply({ error: 'not from here' }, 403);
  if (!/^application\/json/.test(req.headers.get('content-type') || '')) return reply({ error: 'json only' }, 415);
  let b;
  try { b = await req.json(); } catch (e) { return reply({ error: 'bad json' }, 400); }
  if (!b || typeof b !== 'object' || !isPid(b.pid)) return reply({ error: 'bad pid' }, 400);
  const w = await pidsOf(req, env, b.pid);
  if (!w.account) return reply(Object.assign({ error: 'sign in to trade on the aftermarket' }, await view(env, w)), 401);
  if (!w.pid) return reply({ error: 'that profile is another account\'s' }, 403);
  await ensureMarket(env.DB); await ensureWallet(env.DB);
  if (b.op === 'off') return off(env, w, b);
  if (b.op !== 'list' && b.op !== 'buy') return reply({ error: 'bad op' }, 400);
  if (closed(env)) return reply(Object.assign({ error: 'the aftermarket is closed for now' }, await view(env, w)), 503);
  if (b.op === 'list') return list(env, w, b);
  return buy(env, w, b);
}
