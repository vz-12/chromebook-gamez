/* ===========================================================================
   GET /api/wallet — the currency: what a profile, or an account, holds.

   VOIDRUNNER's first currency that lasts between runs (introduced with THE
   FIRST SNOW, December 2026). It will pay for a cosmetics shop with rotating
   stock and a modification shop for the hulls; neither is built yet. Its
   name is the game's (CUR in index.html): this file only knows amounts.

   ONLY THE SERVER WRITES IT. Every payment is a row here, and a balance is
   the sum of its rows. The game reads the balance and never adds to it, so
   nothing in a save, in localStorage or in a hand-written request can make
   any. There is no POST: payments are made by the Worker's own code (pay(),
   from snow.js and its cron) and by hand (`npm run pay`).

   ONE ROW PER REASON. A reason ('first-snow-2026:run') pays a profile once,
   and once across an account: pay() is given the account's other profiles
   and pays nobody who already holds that reason. So a payout can be run
   twice, by a retry, a second cron or a second device, and pays once.

   PIDS, AND ACCOUNTS. Every payment is addressed to a pid, the way podiums,
   grants and the vigil are. An account's balance adds up all its profiles
   (account_pids), so what a profile earned before it signed in is the
   account's as soon as it does, on every device.

   ONE CURRENCY. Every credit buys the same things, however it came. A row
   still says how it came — 'earned' in the game, 'paid' bought with money
   (through an exchange to come) — only so that a refund or a chargeback can
   take back exactly what was paid for. Money never buys anything else here
   directly: it buys credits, and credits buy the rest (src/packs.js).

   SPENDING is a negative row, kind 'spent', written in the same batch as the
   thing it buys, and refused when the whole balance would go below zero.

   COUNTED ONCE. pay() holds a reason to once across an account, but only
   across the profiles the account has when it pays. A profile costs nothing
   to make (clear the browser and the game starts a new one), so a reason
   could be paid to a string of fresh profiles, each a guest, and every one
   of them gathered into one account by signing them in (7 Dec 2026). So a
   balance counts each reason once, whichever profiles hold it: the row paid
   first (onceSql). Spending never repeats a reason, so it always counts.

   A PROFILE IS ONE ACCOUNT'S. Once a pid has been signed in to an account,
   another account's session cannot use it (pidsOf): what it holds is the
   first account's. Signed out, a pid is a bearer token, as it always was.

   GIFTS are credits every player with an account is given just for turning
   up while one is on (GIFTS, below): the first read of their wallet, signed
   in, inside its window pays it to the account, once like any reason, and
   the reply says so (`gift`) for the game to announce. A guest profile is
   never gifted (the user, 7 Dec 2026): fresh profiles cost nothing to make,
   so a gift to each could be gathered into one account by signing them in.

   A CLAIMED gift (one with `claim`) is paid only to a read that asks for it
   (?claim=...): the VOIDRUNNER 2.0 beta's, which the game asks for once its
   save has opted in to the beta (the user, 8 Dec 2026: "500 tokens as a gift
   for testing"). Otherwise it is a gift like the rest: signed in, once an
   account, inside its window, and spent on packs before anything else.
   ========================================================================= */
import { sessionOf, accountPids } from './auth.js';
import { once } from './once.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wallet (
     pid     TEXT    NOT NULL,      -- the profile paid
     reason  TEXT    NOT NULL,      -- what for: once per reason, per profile and per account
     amount  INTEGER NOT NULL,      -- paid in (spending, later: negative)
     kind    TEXT    NOT NULL,      -- 'earned' | 'paid' (bought with money)
     note    TEXT,                  -- the line the game's history shows
     at      INTEGER NOT NULL,
     PRIMARY KEY (pid, reason))`,
  `CREATE INDEX IF NOT EXISTS wallet_at ON wallet (pid, at)`
];
// the same, for scripts/pay.mjs to put ahead of its own SQL: one line each, comments out
export const WALLET_SCHEMA = SCHEMA.map(s => s.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ') + ';').join('\n');

// once an isolate, and never a promise shared between requests (src/once.js)
const setUp = once(db => db.batch(SCHEMA.map(s => db.prepare(s))));
export function ensureWallet(db) { return setUp(db); }

export const KINDS = ['earned', 'paid'];
export const isPid = v => typeof v === 'string' && /^[0-9a-f]{16,64}$/.test(v);
export const REASON = /^[a-z0-9][a-z0-9:._-]{0,79}$/;
const HISTORY = 20;              // rows the game is shown
const MAX_PAY = 1000000;         // no one payment is ever this large

/* Each gift: its reason (paid once a player), what it pays, and the UTC days,
   inclusive, a wallet read pays it in. */
export const GIFTS = {
  'first-snow-2026:gift': { amount: 200, from: '2026-12-07', to: '2026-12-31',
                            note: 'THE FIRST SNOW: a Christmas gift' },   // the user, 7 Dec 2026
  'v2-beta:tester':       { amount: 500, from: '2026-12-08', to: '2027-06-30', claim: 'v2beta',
                            note: 'VOIDRUNNER 2.0 BETA: thanks for testing' }   // the user, 8 Dec 2026
};
const CLAIM = /^[a-z0-9]{1,16}$/;
const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/* Pays `amount` to `pid` for `reason`, once. True when this call paid it,
   false when the profile, or any of `others` (the rest of its account), had
   already been paid for that reason. One statement, so two payouts racing
   for the same reason cannot both land. */
export async function pay(db, pid, amount, reason, { kind = 'earned', note = '', others = [] } = {}) {
  if (!isPid(pid) || typeof reason !== 'string' || !REASON.test(reason) || !Number.isInteger(amount) ||
      amount <= 0 || amount > MAX_PAY || !KINDS.includes(kind)) throw new Error('bad payment');
  await ensureWallet(db);
  const all = [...new Set([pid, ...others.filter(isPid)])];
  const marks = all.map((_, i) => '?' + (i + 7)).join(', ');
  const r = await db.prepare(
    `INSERT OR IGNORE INTO wallet (pid, reason, amount, kind, note, at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6
     WHERE NOT EXISTS (SELECT 1 FROM wallet WHERE reason = ?2 AND pid IN (${marks}))`)
    .bind(pid, reason, amount, kind, String(note || '').slice(0, 80), Date.now(), ...all).run();
  return !!(r && r.meta && r.meta.changes);
}

/* The wallet's rows for these profiles, each reason once (COUNTED ONCE):
   SQL for a FROM, with the pids bound from ?`from`. SQLite (and so D1) takes
   a row's other columns from the row MIN() picked: the one paid first. */
export const onceSql = (n, from = 1) =>
  `SELECT reason, amount, kind, note, MIN(at) AS at FROM wallet WHERE pid IN (${Array.from({ length: n }, (_, i) => '?' + (i + from)).join(', ')}) GROUP BY reason`;
/* A balance, as one SQL expression (for a spend's own check, src/packs.js). */
export const balanceSql = (n, from = 1) => `(SELECT COALESCE(SUM(amount), 0) FROM (${onceSql(n, from)}))`;

/* GIFTS BUY PACKS. What may be spent on THE AFTERMARKET (src/market.js): the
   balance, less whatever of the gifts has not yet gone on packs. A gift is
   paid to every account for turning up, and an account costs nothing to
   make, so a gift spent on another player's look would carry credits from a
   string of new accounts into one (the user, 7 Dec 2026: a reward is counted
   once). Packs spend the gift first. One SQL expression, like balanceSql. */
export const GIFT_REASONS = Object.keys(GIFTS);
if (!GIFT_REASONS.every(r => REASON.test(r))) throw new Error('bad gift reason');
export const tradeSql = (n, from = 1) => {
  const g = GIFT_REASONS.map(r => `'${r}'`).join(', ') || "''";
  return `(SELECT COALESCE(SUM(amount), 0) - MAX(0, COALESCE(SUM(CASE WHEN reason IN (${g}) THEN amount END), 0)` +
         ` + COALESCE(SUM(CASE WHEN reason LIKE 'buy:%' THEN amount END), 0)) FROM (${onceSql(n, from)}))`;
};

/* What these profiles hold together: the balance, its earned and paid
   shares, and the latest rows. */
/* D1 binds at most 100 values a statement, and the statements that take a
   list of profiles bind up to ten others beside it (market.js buy, packs.js
   open): a list is kept to this many, the asking profile and the oldest first. */
export const MAX_PIDS = 85;

export async function walletOf(db, pids) {
  const list = [...new Set(pids.filter(isPid))].slice(0, MAX_PIDS);
  if (!list.length) return { balance: 0, earned: 0, paid: 0, rows: [] };
  await ensureWallet(db);
  const once = onceSql(list.length);
  const sums = await db.prepare(`SELECT kind, SUM(amount) AS n FROM (${once}) GROUP BY kind`)
    .bind(...list).all();
  const by = {};
  for (const r of (sums && sums.results) || []) by[r.kind] = Number(r.n) || 0;
  const rows = await db.prepare(
    `SELECT reason, amount, kind, note, at FROM (${once}) ORDER BY at DESC LIMIT ${HISTORY}`)
    .bind(...list).all();
  const earned = by.earned || 0, paid = by.paid || 0, spent = by.spent || 0;
  return { balance: earned + paid + spent, earned, paid, spent,
           rows: ((rows && rows.results) || []).map(r => ({ reason: r.reason, amount: r.amount, kind: r.kind,
                                                           note: r.note || '', at: r.at })) };
}

/* Pays these profiles (the first is paid, the rest are its account) every
   gift open today that none of them holds yet, a claimed one only when
   `claims` names it. What this call paid; `notes` is given what each was for. */
export async function giveGifts(db, pids, today = utcDay(), claims = [], notes = null) {
  const list = [...new Set(pids.filter(isPid))];
  if (!list.length) return 0;
  let paid = 0;
  for (const [reason, g] of Object.entries(GIFTS)) {
    if (today < g.from || today > g.to) continue;
    if (g.claim && !claims.includes(g.claim)) continue;
    if (await pay(db, list[0], g.amount, reason, { note: g.note, others: list.slice(1) })) {
      paid += g.amount;
      if (notes) notes.push(g.note);
    }
  }
  return paid;
}

/* The profile asking, and, signed in, every profile of its account.
     pids     every profile whose rows count for this request
     pid      the one to write to: the asking profile, or when that one is
              another account's (A PROFILE IS ONE ACCOUNT'S), this account's first
     mine     the account's own, oldest first ([] signed out)
     foreign  the asking profile was another account's, and is left out */
export async function pidsOf(req, env, pid) {
  const s = await sessionOf(req, env, { peek: true }).catch(() => null);
  const mine = s ? await accountPids(env.DB, s.account.id).catch(() => []) : [];
  let own = isPid(pid), foreign = false;
  if (own && s && !mine.includes(pid)) {
    const row = await env.DB.prepare('SELECT account FROM account_pids WHERE pid = ?1').bind(pid).first().catch(() => null);
    if (row && row.account !== s.account.id) { own = false; foreign = true; }
  }
  const pids = [...new Set([...(own ? [pid] : []), ...mine])].slice(0, MAX_PIDS);
  /* Signed in, what is spent or paid back is written to one of the account's
     own profiles: a profile not linked to it counts only while it is the one
     asking, so a spend written there would be left out of every balance asked
     for from any other profile, and spent again (a double spend by rotating
     the pid). Signed out, the profile asking is the only one there is. */
  const to = s && mine.length ? (mine.includes(pid) ? pid : mine[0]) : (own ? pid : null);
  return { account: s ? s.account : null, mine, foreign, pid: to, pids };
}

export default async function wallet(req, env) {
  if (req.method !== 'GET') return reply({ error: 'the wallet is paid by the game, never by a request' }, 405);
  const url = new URL(req.url);
  const pid = url.searchParams.get('pid');
  const claims = String(url.searchParams.get('claim') || '').split(',').filter(c => CLAIM.test(c)).slice(0, 4);
  const who = await pidsOf(req, env, pid);
  if (!who.pids.length) return reply({ error: 'bad pid' }, 400);
  // signed in only, and paid to the account's own first profile
  const giftNotes = [];
  const gift = who.account && who.mine.length ? await giveGifts(env.DB, [...who.mine, ...who.pids], utcDay(), claims, giftNotes) : 0;
  return reply(Object.assign(await walletOf(env.DB, who.pids), { gift, giftNotes }));
}
