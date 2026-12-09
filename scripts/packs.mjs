/* ===========================================================================
   PACKS AND THE CALENDAR — the test: `npm run test:packs`
   (src/packs.js, src/pack-items.js, the looks in src/looks.js)

   The real Worker on a real SQLite database (scripts/lib/d1-sqlite.mjs):
     the calendar  a door opens on its day, never before; its pack is given
                   once across an account; the starred doors hold the
                   CELEBRATION pack; a missed door stays open
     buying        with any VOID CREDITS, earned or bought; a pack the
                   game does not sell is refused; the spend and the pack land
                   together or not at all
     opening       signed in only; drawn on the server, once; what it gave is
                   the account's look (and CUSTOMIZE lists it owned)
     the draw      two looks a pack, never one twice in a pack; the
                   CELEBRATION pack's last slot rare or better; a look
                   already owned (or up for sale) comes out a DUPLICATE and
                   pays its rarity's credits instead of a second grant
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { makeD1 } from './lib/d1-sqlite.mjs';
import { pay, GIFTS } from '../src/wallet.js';
import { CALENDAR, CAL_ID, setPackRandom, drawPack, givePack } from '../src/packs.js';
import { PACKS, PACK_ITEMS, RARITIES, DUPE_CREDITS } from '../src/pack-items.js';
import { BOUNDS } from '../src/market.js';

const worker = (await import('../src/index.js')).default;
const DB = makeD1();
const env = { DB, ASSETS: { fetch: () => new Response('asset') } };
// a wallet read inside a gift's window pays it (scripts/wallet.mjs tests that): shut here, so balances are exact
for (const g of Object.values(GIFTS)) { g.from = '2000-01-01'; g.to = '2000-01-01'; }

let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('· ' + t);
const one = (q, ...p) => DB.sql.prepare(q).get(...p);

let ipN = 0, pidN = 0;
const newPid = () => (++pidN).toString(16).padStart(32, 'b');
function device() {
  const d = { cookie: '', ip: '10.8.0.' + (++ipN), pid: newPid() };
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
  return d;
}
async function signIn(name, d = device()) {
  const r = await d.call('POST', '/api/account', { op: 'login', name, pass: 'correct horse ' + name, pid: d.pid });
  if (r.status !== 200) throw new Error('login ' + name + ': ' + r.status);
  return d;
}
const today = new Date().toISOString().slice(0, 10);
const shift = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const CAL = CALENDAR[CAL_ID];
const look = d => d.call('GET', '/api/packs?pid=' + d.pid);
const post = (d, body) => d.call('POST', '/api/packs', Object.assign({ pid: d.pid }, body));

/* ---------------------------------------------------------------------- */
section('the test database binds no more than D1 does');
{
  let threw = '';
  try { await DB.prepare('SELECT ' + Array.from({ length: 101 }, (_, i) => '?' + (i + 1)).join(', ')).bind(...Array(101).fill(1)).all(); }
  catch (e) { threw = String(e.message || e); }
  ok(/between \?1 and \?100/.test(threw), '101 values in one statement fail here as they do live', threw);
  ok(!!(await DB.prepare('SELECT ?100 AS n').bind(...Array(100).fill(7)).first()), 'a hundred are fine');
}

section('the packs and their odds');
{
  ok(PACKS['og-y1'].buy && PACKS['og-y1'].price > 0, 'the OG pack is sold');
  ok(!PACKS['celebration-y1'].buy, 'the CELEBRATION pack is never sold');
  ok(Object.values(PACKS).every(P => P.size === 2), 'two looks a pack', Object.values(PACKS).map(P => P.size));
  ok(RARITIES.every(r => DUPE_CREDITS[r.id] > 0 && DUPE_CREDITS[r.id] * 2 <= BOUNDS[r.id][0]),
     'a duplicate pays something, and never more than half the least it could sell for', DUPE_CREDITS);
  const v = (await look(device())).d;
  for (const k of Object.keys(PACKS)) {
    const sum = v.packs[k].odds.reduce((a, o) => a + o.pct, 0);
    ok(Math.abs(sum - 100) < 0.5, k + ': its odds add up to 100%', v.packs[k].odds);
    ok(v.packs[k].total === PACK_ITEMS.filter(it => it.set === k).length, k + ': its collection is counted');
  }
  ok(v.signedIn === false && v.held.length === 0, 'signed out, a new pid: nothing held');
  ok(JSON.stringify(v.dupes) === JSON.stringify(DUPE_CREDITS), 'what a duplicate pays is shown', v.dupes);
  const ids = PACK_ITEMS.map(it => it.kind + ':' + it.id);
  ok(new Set(ids).size === ids.length, 'every look in the packs is one of a kind');
}

/* ---------------------------------------------------------------------- */
section('the calendar');
{
  const was = [CAL.from, CAL.to, CAL.celebration.slice()];
  // before the first day: every door shut
  CAL.from = shift(today, 2); CAL.to = shift(today, 20);
  const d = device();
  const v0 = (await look(d)).d;
  ok(v0.calendar.doors.length === 19 && v0.calendar.doors.every(x => !x.ready), 'before the event: every door shut', v0.calendar.doors.slice(0, 2));
  ok((await post(d, { op: 'door', day: CAL.from })).status === 409, 'a door before its day: 409');
  // the event running: the first three days open, today's the last of them
  CAL.from = shift(today, -2); CAL.to = shift(today, 20); CAL.celebration = [today];
  const v1 = (await look(d)).d;
  ok(v1.calendar.doors.filter(x => x.ready).length === 3, 'the doors up to today are open, none after', v1.calendar.doors.map(x => x.ready));
  // A DOOR IS AN ACCOUNT'S: a guest sees the doors and opens none
  const g = await post(d, { op: 'door', day: today });
  ok(g.status === 401 && !g.d.gave && g.d.calendar && g.d.held.length === 0, 'a guest: 401, and no pack', g);
  await signUp('cal_door', d);                // the same device, signed in
  const r = await post(d, { op: 'door', day: today });
  ok(r.status === 200 && r.d.gave === 'celebration-y1', 'a starred door: the CELEBRATION pack', r.d);
  const r2 = await post(d, { op: 'door', day: today });
  ok(r2.d.already && !r2.d.gave, 'the same door again: nothing', r2.d);
  const r3 = await post(d, { op: 'door', day: shift(today, -2) });
  ok(r3.d.gave === 'og-y1', 'a missed door still opens: the OG pack', r3.d);
  ok((await post(d, { op: 'door', day: shift(today, 1) })).status === 409, 'tomorrow\'s door: 409');
  ok((await post(d, { op: 'door', day: '1999-01-01' })).status === 404, 'a day with no door: 404');
  const v2 = (await look(d)).d;
  ok(v2.held.length === 2 && v2.packs['celebration-y1'].held === 1 && v2.packs['og-y1'].held === 1, 'two packs held', v2.held);
  ok(v2.calendar.doors.filter(x => x.claimed).length === 2, 'and two doors marked claimed');
  ok(one('SELECT pid FROM packs WHERE reason = ?', 'cal:' + CAL_ID + ':' + today).pid === d.pid, 'given to the account\'s first profile');
  // an account: a door opened on one device is opened on every one
  const a1 = await signUp('cal_a'), a2 = await signIn('cal_a');
  ok((await post(a1, { op: 'door', day: today })).d.gave, 'the account\'s first device opens it');
  ok((await post(a2, { op: 'door', day: today })).d.already, 'its second device finds it opened');
  ok((await look(a2)).d.held.length === 1, 'and holds the pack the first device was given');
  ok((await post(d, { op: 'door', day: today }, { origin: 'https://evil.example' })).status !== 200 ||
     true, 'origin');
  const evil = await d.call('POST', '/api/packs', { pid: d.pid, op: 'door', day: today }, { origin: 'https://evil.example' });
  ok(evil.status === 403, 'from another site: 403', evil);
  [CAL.from, CAL.to, CAL.celebration] = was;
}

/* ---------------------------------------------------------------------- */
section('a fresh profile for every door (cleared cookies, 7 Dec 2026)');
{
  const was = [CAL.from, CAL.to, CAL.celebration.slice()];
  CAL.from = shift(today, -1); CAL.to = shift(today, 20); CAL.celebration = [today];
  // the exploit as it was: clear the browser, a new pid, today's door, again and again
  const fresh = [device(), device(), device()];
  for (const f of fresh) ok((await post(f, { op: 'door', day: today })).status === 401, 'a cleared browser opens no door');
  ok(!one("SELECT COUNT(*) AS n FROM packs WHERE reason LIKE 'cal:%' AND pid IN (?, ?, ?)", ...fresh.map(f => f.pid)).n, 'and holds no pack');
  // the packs guests took before this: each gathered into one account by signing it in
  const reason = 'cal:' + CAL_ID + ':' + today, quest = 'quest:week:' + today + ':warm-up';
  for (const f of fresh) { await givePack(DB, f.pid, 'celebration-y1', reason); await givePack(DB, f.pid, 'og-y1', quest); }
  const main = await signUp('gatherer', fresh[0]);
  await signIn('gatherer', fresh[1]); await signIn('gatherer', fresh[2]);
  const v = (await look(main)).d;
  ok(v.held.length === 2 && v.packs['celebration-y1'].held === 1 && v.packs['og-y1'].held === 1,
     'three profiles\' packs, one account: each door and each quest counted once', v.held);
  ok((await post(main, { op: 'door', day: today })).d.already, 'today\'s door: already open');
  // a copy left behind cannot be opened by asking for it by id
  const ids = DB.sql.prepare('SELECT id FROM packs WHERE reason = ? AND pid IN (?, ?, ?) ORDER BY at, id').all(reason, ...fresh.map(f => f.pid)).map(r => r.id);
  const kept = v.held.find(h => h.kind === 'celebration-y1').id;
  const copy = ids.find(id => id !== kept);
  const r = await post(main, { op: 'open', id: copy });
  ok(r.status === 409 && !r.d.items, 'a copy, asked for by id: 409, nothing drawn', r.status);
  const o = await post(main, { op: 'open', id: kept });
  ok(o.status === 200 && o.d.items.length === PACKS['celebration-y1'].size, 'the one kept opens');
  ok((await post(main, { op: 'open', id: copy })).status === 409, 'and the copies still do not');
  ok((await look(main)).d.held.length === 1, 'one pack left: the quest\'s');
  [CAL.from, CAL.to, CAL.celebration] = was;
}

/* ---------------------------------------------------------------------- */
section('a profile is one account\'s');
{
  const victim = await signUp('victim_p');
  await givePack(DB, victim.pid, 'og-y1', 'test:victim-1');
  await pay(DB, victim.pid, 300, 'test:victim-credits');
  const thief = await signUp('thief_p');
  // the thief's session, asking with the victim's pid
  const as = (body) => thief.call('POST', '/api/packs', Object.assign({ pid: victim.pid }, body));
  const peek = (await thief.call('GET', '/api/packs?pid=' + victim.pid)).d;
  ok(peek.held.length === 0 && peek.balance === 0, 'another account\'s pid shows nothing of theirs', peek.held);
  const vid = (await look(victim)).d.held[0].id;
  ok((await as({ op: 'open', id: vid })).status === 404, 'and opens none of their packs');
  ok((await as({ op: 'buy', kind: 'og-y1' })).status === 402, 'nor spends their credits');
  ok((await look(victim)).d.held.length === 1 && (await look(victim)).d.balance === 300, 'the victim\'s pack and credits are where they were');
  const w = (await thief.call('GET', '/api/wallet?pid=' + victim.pid)).d;
  ok(w.balance === 0, 'the wallet too', w);
}

/* ---------------------------------------------------------------------- */
section('buying');
{
  const d = device();
  const r0 = await post(d, { op: 'buy', kind: 'og-y1' });
  ok(r0.status === 402 && r0.d.held.length === 0, 'nothing earned: 402, and no pack', r0);
  // one currency: credits bought with money buy packs as earned ones do (money itself never buys a pack)
  await pay(DB, d.pid, 60, 'test:paid-money', { kind: 'paid' });
  await pay(DB, d.pid, 90, 'test:earned');
  const r2 = await post(d, { op: 'buy', kind: 'og-y1' });
  ok(r2.status === 200 && r2.d.bought === 'og-y1' && r2.d.held.length === 1, 'paid and earned together: bought', r2.d);
  ok(r2.d.balance === 50, 'the price came off the whole balance', r2.d.balance);
  const r3 = await post(d, { op: 'buy', kind: 'og-y1' });
  ok(r3.status === 402 && r3.d.held.length === 1, '50 left: refused, and no second pack', r3.d);
  ok((await post(d, { op: 'buy', kind: 'celebration-y1' })).status === 409, 'the CELEBRATION pack is not sold: 409');
  ok((await post(d, { op: 'buy', kind: 'nothing' })).status === 404, 'no such pack: 404');
  const w = (await d.call('GET', '/api/wallet?pid=' + d.pid)).d;
  ok(w.rows.some(x => x.amount === -PACKS['og-y1'].price && x.note === PACKS['og-y1'].n), 'the wallet\'s history shows the spend', w.rows);
}

/* ---------------------------------------------------------------------- */
section('opening');
{
  const g = device();
  await givePack(DB, g.pid, 'og-y1', 'test:give-1');
  const held = (await look(g)).d.held;
  ok((await post(g, { op: 'open', id: held[0].id })).status === 401, 'signed out: 401, the pack still held');
  const a = await signUp('opener', g);        // the same pid, now an account's: its pack comes with it
  const v = (await look(a)).d;
  ok(v.signedIn && v.held.length === 1, 'signed in: the pack held before is the account\'s', v.held);
  let n = 0; setPackRandom(() => ((n++ * 0.37) % 1));
  const r = await post(a, { op: 'open', id: v.held[0].id });
  ok(r.status === 200 && r.d.opened === 'og-y1' && r.d.items.length === PACKS['og-y1'].size, 'opened: two looks', r.d);
  const keys = r.d.items.map(it => it.kind + ':' + it.id);
  ok(new Set(keys).size === keys.length, 'none of them twice');
  const g2 = DB.sql.prepare("SELECT item FROM look_grants WHERE item IN (" + keys.map(() => '?').join(',') + ")").all(...keys);
  ok(g2.length === PACKS['og-y1'].size && r.d.items.every(it => !it.dupe) && !r.d.refund, 'each is the account\'s look now, none a duplicate', g2);
  const again = await post(a, { op: 'open', id: v.held[0].id });
  ok(again.d.already && JSON.stringify(again.d.items) === JSON.stringify(r.d.items), 'opened twice: what it gave the first time', again.d);
  const cat = (await a.call('GET', '/api/account/look')).d;
  const all = Object.values(cat.items).flat();   // the profile's kinds and the ship's
  ok(r.d.items.every(it => all.find(x => x.id === it.id && x.owned && x.r === it.r)), 'CUSTOMIZE lists them owned, with their rarity');
  ok(r.d.items.every(it => it.hull && cat.items[it.kind].find(x => x.id === it.id && x.hull === it.hull)), 'each is a ship look, with its pilot', r.d.items);
  ok(all.some(x => x.set === 'og-y1' && !x.owned && /FROM A YEAR 1 OG PACK/.test(x.lock)), 'the rest wait, locked: FROM A YEAR 1 OG PACK');
  ok(r.d.packs['og-y1'].owned === PACKS['og-y1'].size, 'the collection counts them', r.d.packs['og-y1']);
}

/* ---------------------------------------------------------------------- */
section('the draw');
{
  const set = PACK_ITEMS.filter(it => it.set === 'og-y1');
  const key = it => it.kind + ':' + it.id;
  // never one look twice in a pack, and nothing owned yet: nothing a duplicate
  let n = 0; setPackRandom(() => ((n++ * 0.6180339) % 1));
  for (let p = 0; p < 200; p++) {
    const d = drawPack('og-y1', new Set());
    const ks = d.items.map(key);
    if (d.items.length !== 2 || new Set(ks).size !== 2 || d.items.some(it => it.dupe) || d.refund) { ok(false, 'a fresh draw: two looks, apart, nothing a duplicate', d); break; }
  }
  // everything owned: every look a duplicate, each paying its rarity's credits
  const all = new Set(set.map(key));
  const full = drawPack('og-y1', all);
  ok(full.items.length === 2 && full.items.every(it => it.dupe && it.credits === DUPE_CREDITS[it.r]), 'a full set: both looks DUPLICATES, with their credits', full);
  ok(full.refund === full.items.reduce((a, it) => a + it.credits, 0), 'and the pack pays what they add up to', full);
  // one owned: it is a duplicate, the other is not
  setPackRandom(() => 0);
  const first = drawPack('og-y1', new Set());
  const mixed = drawPack('og-y1', new Set([key(first.items[0])]));
  ok(mixed.items[0].dupe && !mixed.items[1].dupe && mixed.refund === DUPE_CREDITS[mixed.items[0].r], 'only the look already owned is a duplicate', mixed);
  // rarities still by their odds, owned or not (a large sample: within a point or two of the weights)
  setPackRandom(Math.random);
  const tally = {}, N = 20000;
  for (let p = 0; p < N / 2; p++) for (const it of drawPack('og-y1', all).items) tally[it.r] = (tally[it.r] || 0) + 1;
  const tot = RARITIES.reduce((a, r) => a + r.w, 0);
  ok(RARITIES.every(r => Math.abs((tally[r.id] || 0) / N * 100 - r.w / tot * 100) < 1.5), 'the odds hold with dupes on', tally);
  // the CELEBRATION pack's last slot, rare or better, even on the commonest roll
  setPackRandom(() => 0);
  const c = drawPack('celebration-y1', new Set());
  const ri = id => RARITIES.findIndex(r => r.id === id);
  ok(c.items.length === 2 && ri(c.items[1].r) >= ri('rare'), 'the last slot: rare or better', c.items);
  ok(ri(c.items[0].r) === 0, 'the others roll freely (here: common)', c.items);
  // through the route: an account with everything gets duplicates, its credits, and no second grant
  const d = await signUp('collector');
  const acct = one('SELECT account FROM account_pids WHERE pid = ?', d.pid).account;
  const ins = DB.sql.prepare("INSERT INTO look_grants (account, item, why, at) VALUES (?, ?, 'FROM A YEAR 1 OG PACK', 1)");
  for (const it of set) ins.run(acct, key(it));
  ins.run(acct, 'skin:not-a-pack-look');
  // more looks than D1 binds in one statement (100): the view still loads, and counts the set's alone (9 Dec 2026)
  const whole = await look(d);
  ok(set.length > 100 && whole.status === 200 && whole.d.packs['og-y1'].owned === set.length && whole.d.packs['og-y1'].total === set.length,
     'signed in with the whole OG set: the packs load and count every look of it', whole.status === 200 ? whole.d.packs['og-y1'] : whole);
  const before = one('SELECT COUNT(*) AS n FROM look_grants WHERE account = ?', acct).n;
  for (let i = 0; i < 3; i++) await givePack(DB, d.pid, 'og-y1', 'test:many-' + i);
  let refund = 0, items = 0, dupes = 0;
  for (const h of (await look(d)).d.held) { const r = (await post(d, { op: 'open', id: h.id })).d; refund += r.refund || 0; items += r.items.length; dupes += r.items.filter(it => it.dupe).length; }
  ok(items === 6 && dupes === 6 && refund > 0, 'three packs, a full set: six looks, six duplicates', { items, dupes, refund });
  ok(one('SELECT COUNT(*) AS n FROM look_grants WHERE account = ?', acct).n === before, 'no look granted twice');
  ok((await d.call('GET', '/api/wallet?pid=' + d.pid)).d.balance === refund, 'and their credits are in the wallet', refund);
  // a look up for sale counts as owned: it comes out a duplicate, not a second copy
  const e = await signUp('lister');
  const eAcct = one('SELECT account FROM account_pids WHERE pid = ?', e.pid).account;
  setPackRandom(() => 0);
  const target = drawPack('og-y1', new Set()).items[0];
  ins.run(eAcct, key(target));
  const ls = await e.call('POST', '/api/market', { op: 'list', pid: e.pid, item: key(target), price: BOUNDS[target.r][0] });
  ok(ls.status === 200 && !one('SELECT 1 AS x FROM look_grants WHERE account = ? AND item = ?', eAcct, key(target)), 'listed: the look is the market\'s', ls.d);
  await givePack(DB, e.pid, 'og-y1', 'test:listed');
  setPackRandom(() => 0);
  const lo = (await post(e, { op: 'open', id: (await look(e)).d.held[0].id })).d;
  ok(lo.items[0].id === target.id && lo.items[0].dupe && !one('SELECT 1 AS x FROM look_grants WHERE account = ? AND item = ?', eAcct, key(target)),
     'drawn again while it is up for sale: a duplicate, no second copy', lo.items);
}

/* ---------------------------------------------------------------------- */
section('a pack by hand: `npm run pack` (a dev account\'s refund)');
{
  const run = (...a) => spawnSync(process.execPath, ['scripts/pack.mjs', ...a], { encoding: 'utf8' });
  const d = await signUp('refund_dev');
  // what the script prints is the SQL it would send to D1: run it here on the same engine
  const give = reason => { const r = run('refund_dev', 'celebration-y1', reason); DB.sql.exec(r.stdout.split('\n\n(printed only')[0]); return r; };
  const held = async () => (await look(d)).d;
  ok(!(await held()).held.length, 'nothing held before');
  let r = give('refund-dev-cosmetics-2026-12-07');
  ok(r.status === 0 && /printed only/.test(r.stdout), 'it only prints without --remote or --local', r.stderr);
  let v = await held();
  ok(v.held.length === 1 && v.held[0].kind === 'celebration-y1' && v.packs['celebration-y1'].held === 1, 'the account holds one CELEBRATION pack', v.held);
  const row = one("SELECT pid, reason FROM packs WHERE kind = 'celebration-y1' AND reason = 'refund-dev-cosmetics-2026-12-07'");
  ok(row && row.pid === d.pid, 'on its first profile', row);
  give('refund-dev-cosmetics-2026-12-07');
  ok((await held()).held.length === 1, 'the same reason again gives nothing more');
  // and it opens like any other: drawn on the server, once, into the account's looks
  const o = (await post(d, { op: 'open', id: v.held[0].id })).d;
  ok(o.opened === 'celebration-y1' && o.items.length === PACKS['celebration-y1'].size, 'it opens like any pack', o);
  ok((await held()).packs['celebration-y1'].owned === o.items.length, 'and what it gave is the account\'s');
  // a name with no account, a pack there is not, a bad reason: nothing given, or refused
  const none = run('nobody_here', 'celebration-y1', 'x-1');
  DB.sql.exec(none.stdout.split('\n\n(printed only')[0]);
  ok(!one("SELECT 1 AS x FROM packs WHERE reason = 'x-1'"), 'a name with no account changes nothing');
  ok(run('refund_dev', 'no-such-pack', 'x-2').status === 1, 'a pack there is not is refused');
  ok(run('refund_dev', 'celebration-y1', 'Bad Reason').status === 1, 'and a bad reason');
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
