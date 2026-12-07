/* ===========================================================================
   THE AFTERMARKET — the test: `npm run test:market` (src/market.js)

   The real Worker on a real SQLite database (scripts/lib/d1-sqlite.mjs):
     reading     anyone sees what is up; signed in, their own listings, the
                 looks they may list and what they may spend
     listing     a pack's look, out of a pack or bought here, priced inside
                 its rarity's bounds; held by the market while it is up (off
                 the seller's account); one listing a look; MAX_OPEN at once
     taking down the look comes home as it was
     buying      the look moves, the buyer pays the price, the seller gets it
                 less the cut; never your own, never twice, never a look you
                 have; gifts buy packs, not looks; BUYS_A_DAY a day; two
                 buyers at once, one sale
     the rest    MARKET_OFF closes it (taking down still works); a deleted
                 account's listings come down; another account's profile
                 trades nothing
   ========================================================================= */
import { makeD1 } from './lib/d1-sqlite.mjs';
import { pay, GIFTS, GIFT_REASONS } from '../src/wallet.js';
import { CUT_PCT, BOUNDS, MAX_OPEN, BUYS_A_DAY, cutOf } from '../src/market.js';
import { PACK_ITEMS } from '../src/pack-items.js';

const worker = (await import('../src/index.js')).default;
const DB = makeD1();
const env = { DB, ASSETS: { fetch: () => new Response('asset') } };
// a wallet read inside a gift's window pays it: shut here, so balances are exact (gifts are written by hand below)
for (const g of Object.values(GIFTS)) { g.from = '2000-01-01'; g.to = '2000-01-01'; }

let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 500) : ''));
}
const section = t => console.log('· ' + t);
const one = (q, ...p) => DB.sql.prepare(q).get(...p);
const run = (q, ...p) => DB.sql.prepare(q).run(...p);

let ipN = 0, pidN = 0;
const newPid = () => (++pidN).toString(16).padStart(32, 'c');
function device() {
  const d = { cookie: '', ip: '10.9.0.' + (++ipN), pid: newPid() };
  d.call = async (method, p, body, { origin = 'https://voidrunner.online', type = 'application/json' } = {}) => {
    const headers = { 'cf-connecting-ip': d.ip };
    if (origin) headers.origin = origin;
    if (d.cookie) headers.cookie = 'vr_s=' + d.cookie;
    if (body !== undefined) headers['content-type'] = type;
    const res = await worker.fetch(new Request('https://voidrunner.online' + p,
      { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env, { waitUntil() {} });
    const m = /^vr_s=([^;]*)/.exec(res.headers.get('set-cookie') || '');
    if (m) d.cookie = m[1];
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { status: res.status, d: data };
  };
  return d;
}
async function signUp(name, d = device()) {
  const r = await d.call('POST', '/api/account', { op: 'register', name, pass: 'correct horse ' + name, pid: d.pid });
  if (r.status !== 201) throw new Error('register ' + name + ': ' + r.status + ' ' + JSON.stringify(r.d));
  d.name = name;
  d.acct = one('SELECT id FROM accounts WHERE name = ?', name).id;
  return d;
}
const view = d => d.call('GET', '/api/market?pid=' + d.pid);
const post = (d, body) => d.call('POST', '/api/market', Object.assign({ pid: d.pid }, body));
const purse = async d => (await d.call('GET', '/api/wallet?pid=' + d.pid)).d.balance;
const give = (d, item, why = 'FROM A YEAR 1 OG PACK', at = 1000) =>
  run('INSERT OR REPLACE INTO look_grants (account, item, why, at) VALUES (?, ?, ?, ?)', d.acct, item, why, at);
const has = (d, item) => one('SELECT why, at FROM look_grants WHERE account = ? AND item = ?', d.acct, item) || null;
let reasonN = 0;
const earn = (d, n) => pay(DB, d.pid, n, 'test:earn:' + (++reasonN));
const LOOK = rarity => PACK_ITEMS.filter(it => it.r === rarity);
const key = it => it.kind + ':' + it.id;
const C0 = LOOK('common')[0], C1 = LOOK('common')[1], C2 = LOOK('common')[2], R0 = LOOK('rare')[0], L0 = LOOK('legendary')[0];

/* ---------------------------------------------------------------------- */
section('reading');
{
  const g = await view(device());
  ok(g.status === 200 && g.d.open === true && g.d.signedIn === false, 'anyone reads it, open', g.d);
  ok(Array.isArray(g.d.looks) && g.d.looks.length === 0 && g.d.mine.length === 0 && g.d.sellable.length === 0, 'nothing up yet', g.d);
  ok(g.d.cut === CUT_PCT && g.d.bounds.common[0] === BOUNDS.common[0] && g.d.buysADay === BUYS_A_DAY, 'the rules are in the reply', g.d);
  ok(cutOf(100) === 10 && cutOf(11) === 2 && cutOf(5) === 1, 'the cut: a tenth, rounded up, at least one');
  const r = await post(device(), { op: 'list', item: key(C0), price: 50 });
  ok(r.status === 401, 'a guest lists nothing: 401', r);
  ok((await device().call('POST', '/api/market', { pid: 'nope', op: 'list' })).status === 400, 'a bad pid: 400');
}

/* ---------------------------------------------------------------------- */
section('listing');
const S = await signUp('mkt_seller');
{
  give(S, key(C0), 'FROM A YEAR 1 OG PACK', 1234);
  give(S, key(R0));
  give(S, key(LOOK('common')[3]), 'GIVEN BY THE TEAM');
  const v = (await view(S)).d;
  ok(v.signedIn && v.sellable.length === 2 && v.sellable.every(x => x.item !== key(LOOK('common')[3])),
     'the looks it may list: out of a pack, not the team\'s gift', v.sellable);
  ok((await post(S, { op: 'list', item: key(C0), price: BOUNDS.common[0] - 1 })).status === 400, 'under its rarity\'s floor: 400');
  ok((await post(S, { op: 'list', item: key(C0), price: BOUNDS.common[1] + 1 })).status === 400, 'over its ceiling: 400');
  ok((await post(S, { op: 'list', item: key(C0), price: 20.5 })).status === 400, 'not a whole number: 400');
  ok((await post(S, { op: 'list', item: 'banner:world', price: 50 })).status === 400, 'not a pack\'s look: 400');
  const t = await post(S, { op: 'list', item: key(LOOK('common')[3]), price: 50 });
  ok(t.status === 409 && has(S, key(LOOK('common')[3])), 'a look the team gave: 409, and kept', t.d);
  ok((await post(S, { op: 'list', item: key(L0), price: 500 })).status === 409, 'a look it does not have: 409');
  const r = await post(S, { op: 'list', item: key(C0), price: 40 });
  ok(r.status === 200 && r.d.listed === key(C0) && r.d.mine.length === 1 && r.d.mine[0].price === 40, 'listed', r.d);
  ok(r.d.mine[0].net === 40 - cutOf(40), 'its listing says what the seller would get', r.d.mine[0]);
  ok(!has(S, key(C0)), 'held by the market: off the seller\'s account while it is up');
  const own = (await S.call('GET', '/api/account/look')).d.items[C0.kind].find(x => x.id === C0.id);
  ok(own && own.owned === false, 'CUSTOMIZE no longer lists it owned', own);
  ok((await post(S, { op: 'list', item: key(C0), price: 60 })).status === 409, 'the same look twice: 409');
  const sv = (await view(S)).d;
  ok(sv.looks.length === 0, 'a seller does not see their own listing for sale', sv.looks);
  const gv = (await view(device())).d;
  ok(gv.looks.length === 1 && gv.looks[0].item === key(C0) && gv.looks[0].price === 40 && gv.looks[0].count === 1, 'anyone else does', gv.looks);
}

/* ---------------------------------------------------------------------- */
section('taking down');
{
  const lid = (await view(S)).d.mine[0].lid;
  const other = await signUp('mkt_other');
  ok((await post(other, { op: 'off', id: lid })).status === 404, 'another account\'s listing: 404');
  const r = await post(S, { op: 'off', id: lid });
  ok(r.status === 200 && r.d.mine.length === 0, 'taken down', r.d);
  const g = has(S, key(C0));
  ok(g && g.why === 'FROM A YEAR 1 OG PACK' && g.at === 1234, 'the look comes home as it was', g);
  ok((await view(device())).d.looks.length === 0, 'and is not for sale');
  ok((await post(S, { op: 'off', id: lid })).status === 200 && has(S, key(C0)), 'taken down twice: still home, once');
}

/* ---------------------------------------------------------------------- */
section('buying');
const B = await signUp('mkt_buyer');
let lid;
{
  lid = (await post(S, { op: 'list', item: key(C0), price: 40 })).d.lid;
  await earn(B, 100);
  ok((await post(S, { op: 'buy', id: lid, price: 40 })).status === 409, 'your own listing: 409');
  ok((await post(B, { op: 'buy', id: lid, price: 30 })).status === 409, 'at a price it is not: 409');
  ok((await post(B, { op: 'buy', id: 'nope', price: 40 })).status === 404, 'no such listing: 404');
  const sBefore = await purse(S);
  const r = await post(B, { op: 'buy', id: lid, price: 40 });
  ok(r.status === 200 && r.d.bought && r.d.bought.item === key(C0), 'bought', r);
  ok(has(B, key(C0)) && has(B, key(C0)).why === 'FROM THE AFTERMARKET', 'the look is the buyer\'s', has(B, key(C0)));
  ok(!has(S, key(C0)), 'and not the seller\'s');
  ok(await purse(B) === 60, 'the buyer paid the price', await purse(B));
  ok(await purse(S) === sBefore + 40 - cutOf(40), 'the seller got it less the cut', [sBefore, await purse(S)]);
  ok(r.d.history.length === 1 && r.d.history[0].sold === false && r.d.history[0].net === -40, 'the buyer\'s history says so', r.d.history);
  const sh = (await view(S)).d.history;
  ok(sh.length === 1 && sh[0].sold === true && sh[0].net === 40 - cutOf(40), 'and the seller\'s', sh);
  ok((await view(device())).d.sales[0].item === key(C0), 'the sale shows among the latest');
  const own = (await B.call('GET', '/api/account/look')).d.items[C0.kind].find(x => x.id === C0.id);
  ok(own && own.owned === true, 'CUSTOMIZE lists it owned for the buyer', own);
  // a second buyer, too late
  const B2 = await signUp('mkt_late');
  await earn(B2, 100);
  const late = await post(B2, { op: 'buy', id: lid, price: 40 });
  ok(late.status === 409 && !has(B2, key(C0)) && await purse(B2) === 100, 'sold already: 409, nothing spent', late.d);
  ok((await post(B, { op: 'buy', id: lid, price: 40 })).status === 409 && await purse(B) === 60, 'bought twice: 409, paid once');
  // a look the buyer already has
  const S2 = await signUp('mkt_seller2');
  give(S2, key(C0));
  const l2 = (await post(S2, { op: 'list', item: key(C0), price: 30 })).d.lid;
  const v = (await view(B)).d;
  ok(v.looks.find(x => x.item === key(C0)).own === true, 'a look the buyer has is marked so');
  const dup = await post(B, { op: 'buy', id: l2, price: 30 });
  ok(dup.status === 409 && /already have/.test(dup.d.error) && await purse(B) === 60, 'a look you have: 409, nothing spent', dup.d);
  // not enough
  give(S2, key(L0));
  const l3 = (await post(S2, { op: 'list', item: key(L0), price: 2000 })).d.lid;
  const poor = await post(B, { op: 'buy', id: l3, price: 2000 });
  ok(poor.status === 402 && /not enough/.test(poor.d.error) && await purse(B) === 60 && !has(B, key(L0)), 'not enough: 402', poor.d);
  // a look bought here can be sold again
  const again = await post(B, { op: 'list', item: key(C0), price: 45 });
  ok(again.status === 200 && !has(B, key(C0)), 'a look bought here can be listed again', again.d);
  await post(B, { op: 'off', id: again.d.lid });
  ok(has(B, key(C0)) && has(B, key(C0)).why === 'FROM THE AFTERMARKET', 'and taken down again');
}

/* ---------------------------------------------------------------------- */
section('gifts buy packs, not looks');
{
  const G = await signUp('mkt_gifted');
  const gift = GIFT_REASONS[0];
  run("INSERT INTO wallet (pid, reason, amount, kind, note, at) VALUES (?, ?, 200, 'earned', 'gift', ?)", G.pid, gift, Date.now());
  const S3 = await signUp('mkt_seller3');
  give(S3, key(C1)); give(S3, key(C2));
  const a = (await post(S3, { op: 'list', item: key(C1), price: 30 })).d.lid;
  const b = (await post(S3, { op: 'list', item: key(C2), price: 60 })).d.lid;
  let v = (await view(G)).d;
  ok(v.balance === 200 && v.spendable === 0, 'a gift alone: nothing to spend here', [v.balance, v.spendable]);
  const r = await post(G, { op: 'buy', id: a, price: 30 });
  ok(r.status === 402 && /gift/.test(r.d.error) && await purse(G) === 200, 'refused, and the reason given', r.d);
  // a pack bought with it spends the gift first
  const pk = await G.call('POST', '/api/packs', { pid: G.pid, op: 'buy', kind: 'og-y1' });
  ok(pk.status === 200, 'the gift buys a pack', pk.status);
  await earn(G, 50);
  v = (await view(G)).d;
  ok(v.balance === 150 && v.spendable === 50, 'earned credits on top: those can be spent', [v.balance, v.spendable]);
  ok((await post(G, { op: 'buy', id: b, price: 60 })).status === 402, 'not past them: 402');
  const ok30 = await post(G, { op: 'buy', id: a, price: 30 });
  ok(ok30.status === 200 && await purse(G) === 120, 'within them: bought', ok30.d);
  v = (await view(G)).d;
  ok(v.spendable === 20, 'what is left to spend here', v.spendable);
}

/* ---------------------------------------------------------------------- */
section('two buyers at once');
{
  const S4 = await signUp('mkt_seller4');
  give(S4, key(R0));
  const l = (await post(S4, { op: 'list', item: key(R0), price: 100 })).d.lid;
  const X = await signUp('mkt_x'), Y = await signUp('mkt_y');
  await earn(X, 300); await earn(Y, 300);
  const [rx, ry] = await Promise.all([post(X, { op: 'buy', id: l, price: 100 }), post(Y, { op: 'buy', id: l, price: 100 })]);
  const wins = [rx, ry].filter(r => r.status === 200).length;
  ok(wins === 1, 'one sale', [rx.status, ry.status]);
  const total = (await purse(X)) + (await purse(Y));
  ok(total === 500, 'one price paid between them', total);
  ok(!!has(X, key(R0)) !== !!has(Y, key(R0)), 'one of them has it');
  ok(one("SELECT COUNT(*) AS n FROM wallet WHERE reason = ?", 'mkt:' + l + ':sold').n === 1, 'the seller paid once');
}

/* ---------------------------------------------------------------------- */
section('the limits');
{
  const M = await signUp('mkt_many');
  const pool = PACK_ITEMS.slice(0, MAX_OPEN + 1);
  for (const it of pool) give(M, key(it));
  let listed = 0;
  for (const it of pool.slice(0, MAX_OPEN)) {
    const [lo] = BOUNDS[it.r];
    if ((await post(M, { op: 'list', item: key(it), price: lo })).status === 200) listed++;
  }
  ok(listed === MAX_OPEN, MAX_OPEN + ' listings up at once', listed);
  const last = pool[MAX_OPEN];
  const r = await post(M, { op: 'list', item: key(last), price: BOUNDS[last.r][0] });
  ok(r.status === 409 && /at most/.test(r.d.error) && has(M, key(last)), 'one more: 409, and the look kept', r.d);
  // a day's purchases
  const D = await signUp('mkt_daily');
  await earn(D, 1000);
  const now = Date.now();
  for (let i = 0; i < BUYS_A_DAY; i++)
    run("INSERT INTO wallet (pid, reason, amount, kind, note, at) VALUES (?, ?, -1, 'spent', 'x', ?)", D.pid, 'mkt:fake' + i + ':buy', now);
  const m = (await view(M)).d.mine[0];
  const cap = await post(D, { op: 'buy', id: m.lid, price: m.price });
  ok(cap.status === 429 && cap.d.buysLeft === 0 && !has(D, m.item), BUYS_A_DAY + ' a day: the next is refused', cap.d);
  run("UPDATE wallet SET at = ? WHERE pid = ? AND reason LIKE 'mkt:fake%'", now - 2 * 864e5, D.pid);
  const next = await post(D, { op: 'buy', id: m.lid, price: m.price });
  ok(next.status === 200, 'a new day: bought', next.d);
}

/* ---------------------------------------------------------------------- */
section('closed');
{
  const S5 = await signUp('mkt_seller5');
  give(S5, key(C1)); give(S5, key(C2));
  const l = (await post(S5, { op: 'list', item: key(C1), price: 30 })).d.lid;
  const Q = await signUp('mkt_q');
  await earn(Q, 300);
  env.MARKET_OFF = '1';
  ok((await view(Q)).d.open === false, 'the reply says it is closed');
  ok((await post(S5, { op: 'list', item: key(C2), price: 30 })).status === 503 && has(S5, key(C2)), 'no listing: 503');
  ok((await post(Q, { op: 'buy', id: l, price: 30 })).status === 503 && await purse(Q) === 300, 'no buying: 503');
  const o = await post(S5, { op: 'off', id: l });
  ok(o.status === 200 && has(S5, key(C1)), 'taking down still works: the look comes home', o.d);
  delete env.MARKET_OFF;
}

/* ---------------------------------------------------------------------- */
section('accounts');
{
  const Z = await signUp('mkt_gone_soon');
  give(Z, key(C1));
  const l = (await post(Z, { op: 'list', item: key(C1), price: 30 })).d.lid;
  const r = await Z.call('POST', '/api/account', { op: 'delete', pass: 'correct horse mkt_gone_soon' });
  ok(r.status === 200, 'an account deleted', r);
  ok(one('SELECT status FROM market WHERE id = ?', l).status === 'off', 'its listings come down');
  ok(!(await view(device())).d.looks.some(x => x.lid === l), 'and are not for sale');
  // another account's profile: from a session of its own, it is that session's account that trades
  give(S, key(C2));
  const sl = (await post(S, { op: 'list', item: key(C2), price: 30 })).d.lid;
  await earn(S, 77);
  const T = await signUp('mkt_thief'), tPid = T.pid;
  T.pid = S.pid;                              // the seller's profile, from the thief's session
  const tv = (await view(T)).d;
  ok(!tv.mine.some(x => x.lid === sl) && tv.balance === 0, 'the seller\'s listings and credits are not the thief\'s', [tv.mine, tv.balance]);
  ok((await post(T, { op: 'off', id: sl })).status === 404 && one('SELECT status FROM market WHERE id = ?', sl).status === 'open', 'nor theirs to take down');
  give(T, key(C1));
  const t = await post(T, { op: 'list', item: key(C1), price: 30 });
  const row = t.d && t.d.lid ? one('SELECT seller, seller_pid FROM market WHERE id = ?', t.d.lid) : null;
  ok(row && row.seller === T.acct && row.seller_pid === tPid, 'what the thief lists is theirs, paid to their own profile', row);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
