/* ===========================================================================
   THE CURRENCY AND THE SIDES — the test: `npm run test:wallet`
   (src/wallet.js, src/snow.js; THE FIRST SNOW in index.html)

   The real Worker on a real SQLite database (scripts/lib/d1-sqlite.mjs):
     the wallet   read only; a reason pays once, and once across an account;
                  an account adds up its profiles; earned and paid kept apart
     the window   nothing before the event or after it
     a side       joined once, for the profile and its whole account; from our
                  own pages, as JSON; any number of new profiles from one address
     a run        needs a side; refused when implausible; the best of the day
                  kept; the first one long enough pays the run prize, once
     standings    per head: an account on two devices is one player; a side's
                  day is its members' average, members who did not fly as 0
     the verdict  filed once after the last day; each winner who flew paid
                  the win prize once, however often the cron runs
     a gift       paid by a signed-in wallet read inside its window, once an
                  account across its devices; never to a guest; nothing outside it
   ========================================================================= */
import { makeD1 } from './lib/d1-sqlite.mjs';
import { pay, walletOf, GIFTS, giveGifts } from '../src/wallet.js';
import { SNOW, snowVerdicts, haulPlausible } from '../src/snow.js';

const worker = (await import('../src/index.js')).default;
const DB = makeD1();
const env = { DB, ASSETS: { fetch: () => new Response('asset') } };
/* Any wallet read inside a gift's window pays it. The real ones are kept for
   their own section and closed until then, so every other balance below is
   only what its section paid. */
const GIFTS_REAL = JSON.parse(JSON.stringify(GIFTS));
const giftsShut = () => { for (const g of Object.values(GIFTS)) { g.from = '2000-01-01'; g.to = '2000-01-01'; } };
giftsShut();

let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('· ' + t);
const one = (q, ...p) => DB.sql.prepare(q).get(...p);

let ipN = 0, pidN = 0;
const newPid = () => (++pidN).toString(16).padStart(32, 'a');
function device(ip) {
  const d = { cookie: '', ip: ip || '10.9.0.' + (++ipN), pid: newPid() };
  d.call = async (method, p, body, { origin = 'https://voidrunner.online', type = 'application/json', text } = {}) => {
    const headers = { 'cf-connecting-ip': d.ip };
    if (origin) headers.origin = origin;
    if (d.cookie) headers.cookie = 'vr_s=' + d.cookie;
    if (body !== undefined || text !== undefined) headers['content-type'] = type;
    const ctx = { waits: [], waitUntil(p2) { this.waits.push(p2); } };
    const res = await worker.fetch(new Request('https://voidrunner.online' + p,
      { method, headers, body: text !== undefined ? text : body === undefined ? undefined : JSON.stringify(body) }), env, ctx);
    await Promise.all(ctx.waits);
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
  if (r.status !== 200) throw new Error('login ' + name + ': ' + r.status + ' ' + JSON.stringify(r.d));
  return d;
}
const ID = 'first-snow-2026', EV = SNOW[ID];
const today = new Date().toISOString().slice(0, 10);
const shift = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const side = (d, s, name) => d.call('POST', '/api/snow', { event: ID, pid: d.pid, op: 'side', side: s, name: name || 'P' + d.pid.slice(-3) });
const run = (d, over = {}) => d.call('POST', '/api/snow', Object.assign(
  { event: ID, pid: d.pid, op: 'run', mode: 'haul', score: 5000, wave: 6, kills: 60, time: 240, presents: 60, longest: 30, name: 'P' + d.pid.slice(-3) }, over));
const look = d => d.call('GET', '/api/snow?event=' + ID + '&pid=' + d.pid);
const purse = d => d.call('GET', '/api/wallet?pid=' + d.pid);

/* ---------------------------------------------------------------------- */
section('the wallet: read only, paid once');
{
  const d = device();
  ok((await d.call('GET', '/api/wallet?pid=nope')).status === 400, 'a bad pid: 400');
  ok((await d.call('POST', '/api/wallet', { pid: d.pid, amount: 999 })).status === 405, 'no POST: nothing pays from a request');
  const w = await purse(d);
  ok(w.status === 200 && w.d.balance === 0 && w.d.rows.length === 0, 'a new profile holds nothing', w);
  ok(await pay(DB, d.pid, 100, 'test:one', { note: 'a test' }) === true, 'a payment lands');
  ok(await pay(DB, d.pid, 100, 'test:one') === false, 'the same reason does not pay twice');
  ok(await pay(DB, d.pid, 40, 'test:two', { kind: 'paid' }) === true, 'a second reason pays');
  const w2 = await purse(d);
  ok(w2.d.balance === 140 && w2.d.earned === 100 && w2.d.paid === 40, 'earned and paid add up, kept apart', w2.d);
  ok(w2.d.rows.length === 2 && w2.d.rows.some(r => r.note === 'a test'), 'the history', w2.d.rows);
  let threw = 0;
  for (const bad of [[d.pid, 0, 'x'], [d.pid, -5, 'x'], [d.pid, 1.5, 'x'], ['nope', 5, 'x'], [d.pid, 5, 'BAD REASON'], [d.pid, 5, 'x', { kind: 'free' }]])
    try { await pay(DB, ...bad); } catch (e) { threw++; }
  ok(threw === 6, 'bad payments refused: zero, negative, fractions, bad pids, reasons, kinds', threw);
}

/* ---------------------------------------------------------------------- */
section('an account adds up its profiles, and pays a reason once across them');
{
  const a1 = await signUp('wallet_a');
  const a2 = await signIn('wallet_a');                     // the same account, another device and pid
  ok(await pay(DB, a1.pid, 30, 'test:acct') === true, 'paid to the first device');
  ok(await pay(DB, a2.pid, 30, 'test:acct', { others: [a1.pid] }) === false, 'not again to the second, for the same reason');
  ok(await pay(DB, a2.pid, 70, 'test:acct2', { others: [a1.pid] }) === true, 'another reason pays the second');
  const w = await purse(a2);
  ok(w.d.balance === 100, 'signed in, either device sees both', w.d);
  const guest = device(); guest.pid = a2.pid;               // the same pid, signed out: only its own
  const g = await guest.call('GET', '/api/wallet?pid=' + a2.pid);
  ok(g.d.balance === 70, 'signed out, a pid holds only its own', g.d);
}

/* ---------------------------------------------------------------------- */
section('a reason gathered from fresh profiles counts once (cleared cookies, 7 Dec 2026)');
{
  // a fresh profile for each run prize: clear the browser, fly a minute, again
  const fresh = [device(), device(), device()];
  for (const f of fresh) await pay(DB, f.pid, EV.pay.run, ID + ':run', { note: EV.notes.run });
  for (const f of fresh) await pay(DB, f.pid, 15, 'test:own-' + f.pid);     // each one's own reason: these all count
  const main = await signUp('gather_w', fresh[0]);
  await signIn('gather_w', fresh[1]); await signIn('gather_w', fresh[2]);
  const w = (await purse(main)).d;
  ok(w.balance === EV.pay.run + 45, 'three run prizes, one account: paid once; the other reasons all count', w);
  ok(w.rows.filter(r => r.reason === ID + ':run').length === 1, 'and its history shows it once', w.rows);
  // a spend is checked against the same balance
  await pay(DB, fresh[2].pid, 100 - (EV.pay.run + 45) + 10, 'test:top-up');
  const b1 = await main.call('POST', '/api/packs', { op: 'buy', pid: main.pid, kind: 'og-y1' });
  ok(b1.status === 200 && b1.d.balance === 10, 'a pack is bought from the balance counted once', b1.d && b1.d.balance);
  const b2 = await main.call('POST', '/api/packs', { op: 'buy', pid: main.pid, kind: 'og-y1' });
  ok(b2.status === 402, 'and the copies left behind buy nothing more', b2.status);
}

/* ---------------------------------------------------------------------- */
section('the window');
{
  const was = [EV.from, EV.to];
  EV.from = shift(today, 3); EV.to = shift(today, 20);
  const d = device();
  const r = await side(d, 'thaw');
  ok(r.status === 409, 'before the first day: closed', r);
  EV.from = shift(today, -20); EV.to = shift(today, -1);
  ok((await side(d, 'thaw')).status === 409, 'after the last day: closed');
  ok((await look(d)).d.open === false, 'and the standings say so');
  [EV.from, EV.to] = [today, shift(today, 24)];
  ok((await look(d)).d.open === true, 'inside it: open');
  void was;
}

/* ---------------------------------------------------------------------- */
section('joining a side');
{
  const d = device();
  ok((await side(d, 'nobody')).status === 400, 'no such side: 400');
  ok((await d.call('POST', '/api/snow', { event: ID, pid: d.pid, op: 'side', side: 'thaw' }, { origin: 'https://evil.example' })).status === 403,
     'from another site: 403');
  ok((await d.call('POST', '/api/snow', undefined, { type: 'text/plain', text: JSON.stringify({ event: ID, pid: d.pid, op: 'side', side: 'thaw' }) })).status === 415,
     'not as JSON: 415');
  ok((await d.call('POST', '/api/snow', { event: 'winter-1999', pid: d.pid, op: 'side', side: 'thaw' })).status === 404, 'no such event: 404');
  const j = await side(d, 'faithful', 'KNEELER');
  ok(j.status === 200 && j.d.joined === 'faithful' && j.d.mine && j.d.mine.side === 'faithful', 'joined', j.d);
  const again = await side(d, 'thaw');
  ok(again.d.already === true && again.d.mine.side === 'faithful', 'once a season: a second pick changes nothing', again.d);
  // an account: a side picked on one device is the account's on every device
  const b1 = await signUp('side_b'), b2 = await signIn('side_b');
  await side(b1, 'thaw', 'HEARTH');
  const b = await side(b2, 'faithful');
  ok(b.d.already === true && b.d.mine.side === 'thaw', 'the account already has a side: the other device keeps it', b.d);
  // new profiles from one address: no daily limit (it was six; lifted 7 Dec 2026)
  const ip = '10.77.0.1';
  const joins = [];
  for (let i = 0; i < 12; i++) joins.push(await side(device(ip), 'thaw'));
  ok(joins.every(r => r.status === 200 && r.d.joined === 'thaw'), 'a dozen new profiles from one address in a day: every one joins',
     joins.map(r => r.status));
}

/* ---------------------------------------------------------------------- */
section('a run');
{
  const d = device();
  ok((await run(d)).status === 409, 'no side yet: 409');
  await side(d, 'thaw', 'FIRESTARTER');
  ok((await run(d, { score: 9e8 })).status === 422, 'implausible: 422');
  ok((await run(d, { time: 5 })).status === 422, 'too short to be a run: 422');
  ok((await run(d, { mode: 'days', wave: 13, cleared: 12 })).status === 400, 'THE TWELVE DAYS past day twelve: 400');
  const short = await run(d, { score: 800, time: 40 });
  ok(short.status === 200 && short.d.filed && short.d.paid === 0, 'filed, but too short for the run prize', short.d);
  const r = await run(d, { score: 5000 });
  ok(r.d.paid === EV.pay.run, 'the first run long enough pays the run prize', r.d);
  ok(r.d.mine.today === 5000, 'its best today', r.d.mine);
  const r2 = await run(d, { score: 3000 });
  ok(r2.d.paid === 0 && r2.d.mine.today === 5000, 'a worse run: kept the best, paid nothing again', r2.d);
  const r3 = await run(d, { score: 7000 });
  ok(r3.d.mine.today === 7000, 'a better one replaces it');
  ok(one('SELECT COUNT(*) AS n FROM snow_run WHERE pid = ?', d.pid).n === 1, 'one row a day');
  ok((await purse(d)).d.balance === EV.pay.run, 'the wallet shows it');
  ok(haulPlausible({ score: 5000, wave: 6, kills: 60, time: 240, presents: 40, longest: 20 }) && !haulPlausible({ score: 5e6, wave: 2, kills: 3, time: 60, presents: 5, longest: 5 }),
     'the ceiling');
  // an account's two devices: one run prize between them
  const c1 = await signUp('runner_c'), c2 = await signIn('runner_c');
  await side(c1, 'faithful', 'PILGRIM');
  ok((await run(c1)).d.paid === EV.pay.run, 'the account\'s first run pays');
  ok((await run(c2)).d.paid === 0, 'its second device does not pay again');
}

/* ---------------------------------------------------------------------- */
section('standings, per head');
{
  DB.sql.exec('DELETE FROM snow_side; DELETE FROM snow_run;');
  const f1 = await signUp('head_f1'), f1b = await signIn('head_f1');
  const f2 = device(), t1 = device(), t2 = device(), t3 = device();
  await side(f1, 'faithful', 'ONE'); await side(f2, 'faithful', 'TWO');
  await side(t1, 'thaw', 'THREE'); await side(t2, 'thaw', 'FOUR'); await side(t3, 'thaw', 'FIVE');
  await run(f1, { score: 4000, name: 'ONE' }); await run(f1b, { score: 6000, name: 'ONE' });   // one head: its best is 6000
  await run(t1, { score: 9000, name: 'THREE' });                                     // t2 and t3 fly nothing
  const s = (await look(t1)).d;
  ok(s.sides.faithful.heads === 2 && s.sides.thaw.heads === 3, 'an account on two devices is one head', s.sides);
  ok(s.sides.faithful.today === 3000, 'faithful: (6000 + 0) / 2', s.sides.faithful);
  ok(s.sides.thaw.today === 3000, 'thaw: (9000 + 0 + 0) / 3', s.sides.thaw);
  ok(s.sides.faithful.players[0].name === 'ONE' && s.sides.faithful.players[0].today === 6000, 'named, best first', s.sides.faithful.players);
  ok(s.mine && s.mine.side === 'thaw' && s.mine.today === 9000, 'mine', s.mine);
  ok(!JSON.stringify(s).includes(f1.pid), 'no pid leaves the Worker');
}

/* ---------------------------------------------------------------------- */
section('the verdict');
{
  // the faithful lead: one more faithful run today
  const f3 = device();
  await side(f3, 'faithful', 'SIX');
  await run(f3, { score: 9000 });
  const before = (await look(f3)).d;
  ok(before.verdict === null, 'no verdict while it runs');
  const winners = before.sides.faithful.total > before.sides.thaw.total ? 'faithful' : 'thaw';
  EV.to = today;
  await snowVerdicts(env, shift(today, 1));
  const v = one('SELECT winner, paid FROM snow_verdict WHERE event = ?', ID);
  ok(v && v.winner === winners && v.paid === 1, 'filed, and the winners paid', v);
  const wins = DB.sql.prepare("SELECT pid, amount FROM wallet WHERE reason = ?").all(ID + ':win');
  ok(wins.length === 2 && wins.every(w => w.amount === EV.pay.win), 'each faithful head who flew, once (ONE on one of its pids, SIX)', wins);
  await snowVerdicts(env, shift(today, 1));
  DB.sql.exec(`UPDATE snow_verdict SET paid = 0`);
  await snowVerdicts(env, shift(today, 2));
  ok(DB.sql.prepare("SELECT COUNT(*) AS n FROM wallet WHERE reason = ?").get(ID + ':win').n === 2, 'run again, even unmarked: nobody paid twice');
  const after = (await look(f3)).d;
  ok(after.verdict && after.verdict.winner.includes(winners), 'the standings carry the verdict', after.verdict);
  const w = await walletOf(DB, [f3.pid]);
  ok(w.balance === EV.pay.run + EV.pay.win, 'a winner holds both prizes', w);
}

/* ---------------------------------------------------------------------- */
section('the Christmas gift');
{
  const G = 'first-snow-2026:gift', real = GIFTS_REAL[G];
  ok(real && real.amount === 200 && real.from <= '2026-12-07' && real.to >= '2026-12-25',
     '200 to everyone, from the first day of THE FIRST SNOW to past Christmas Day', real);
  const g = GIFTS[G];
  [g.from, g.to] = [today, today];
  // a guest: nothing, until it signs in
  const guest = device();
  const gw = await purse(guest);
  ok(gw.status === 200 && gw.d.gift === 0 && gw.d.balance === 0, 'a guest profile is not gifted', gw.d);
  await signUp('gift_g', guest);
  const gs = await purse(guest);
  ok(gs.d.gift === 200 && gs.d.balance === 200, 'the same profile, signed up: gifted', gs.d);
  // an account's devices: one gift between them, whichever reads first
  const a1 = await signUp('gift_a'), a2 = await signIn('gift_a');
  const r2 = await purse(a2);
  ok(r2.d.gift === 200 && r2.d.balance === 200, 'signed in, the first wallet read pays it, and says so', r2.d);
  ok(r2.d.rows.some(r => r.reason === G && r.note === g.note), 'the history names it', r2.d.rows);
  const r1 = await purse(a1), again = await purse(a2);
  ok(r1.d.gift === 0 && again.d.gift === 0, 'not again: on the other device, or read again', [r1.d.gift, again.d.gift]);
  ok(r1.d.balance === 200 && again.d.balance === 200, 'both devices see the one gift', [r1.d.balance, again.d.balance]);
  const held = DB.sql.prepare('SELECT pid FROM wallet WHERE reason = ? AND pid IN (?, ?)').all(G, a1.pid, a2.pid);
  ok(held.length === 1 && held[0].pid === a1.pid, 'paid to the account\'s first profile', held);
  const off = device(); off.pid = a2.pid;                  // the account's profile, signed out
  ok((await off.call('GET', '/api/wallet?pid=' + a2.pid)).d.gift === 0, 'signed out on an account\'s profile: no second gift');
  // spent like any credit
  ok((await a2.call('POST', '/api/packs', { op: 'buy', pid: a2.pid, kind: 'og-y1' })).status === 200, 'a gift buys a pack');
  ok((await purse(a2)).d.gift === 0, 'and having spent it does not pay it again');
  // outside its window: nothing
  [g.from, g.to] = [shift(today, 1), shift(today, 5)];
  const early = await purse(await signUp('gift_early'));
  ok(early.d.gift === 0 && early.d.balance === 0, 'before its first day: nothing', early.d);
  [g.from, g.to] = [shift(today, -5), shift(today, -1)];
  const late = await purse(await signUp('gift_late'));
  ok(late.d.gift === 0 && late.d.balance === 0, 'after its last day: nothing', late.d);
  [g.from, g.to] = [real.from, real.to];
  const e = device();
  ok(await giveGifts(DB, [e.pid], '2026-12-25') === 200 && await giveGifts(DB, [e.pid], '2026-12-26') === 0,
     'the real window: paid on Christmas Day, once');
  ok(await giveGifts(DB, [device().pid], '2027-01-01') === 0, 'New Year\'s Day: over');
  giftsShut();
}

/* ---------------------------------------------------------------------- */
section('the 2.0 beta gift');
{
  const G = 'v2-beta:tester', real = GIFTS_REAL[G];
  ok(real && real.amount === 500 && real.claim === 'v2beta' && real.from <= '2026-12-08', '500 for testing VOIDRUNNER 2.0, claimed', real);
  const g = GIFTS[G];
  [g.from, g.to] = [today, today];
  const claim = d => d.call('GET', '/api/wallet?pid=' + d.pid + '&claim=v2beta');
  const a = await signUp('beta_a');
  const plain = await purse(a);
  ok(plain.d.gift === 0 && plain.d.balance === 0, 'a read that does not ask for it is not paid it (the save has not opted in)', plain.d);
  const asked = await claim(a);
  ok(asked.d.gift === 500 && asked.d.balance === 500, 'a read that asks: paid', asked.d);
  ok(Array.isArray(asked.d.giftNotes) && asked.d.giftNotes[0] === g.note, 'and the reply says what for', asked.d.giftNotes);
  const again = await claim(await signIn('beta_a'));
  ok(again.d.gift === 0 && again.d.balance === 500, 'once an account, whichever device asks', again.d);
  const guest = device();
  const gw = await claim(guest);
  ok(gw.d.gift === 0 && gw.d.balance === 0, 'a guest is not paid it', gw.d);
  await signUp('beta_g', guest);
  ok((await claim(guest)).d.gift === 500, 'until it signs in');
  ok((await guest.call('GET', '/api/wallet?pid=' + guest.pid + '&claim=' + encodeURIComponent('x;drop'))).status === 200, 'a malformed claim is ignored');
  giftsShut();
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
