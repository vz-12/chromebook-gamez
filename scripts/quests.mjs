/* ===========================================================================
   QUESTS — the test: `npm run test:quests`  (src/quests.js, through
   src/snow.js's runs; the packs they pay, src/packs.js)

   The real Worker on a real SQLite database:
     about five runs   every target is 4 to 7 of the ordinary run the targets
                       assume (the twelfth day's aside: once)
     counting          a run of THE TWELVE DAYS counts what it did toward
                       every open quest, with no side needed; a quest not yet
                       open counts nothing; THE HAUL counts for none of them
     refused           more days held than reached, or than are open; a boss
                       felled on a day it never reached
     paying            a quest done pays its pack once, across an account
                       whose devices filled one bar together
     tuning            every run is logged, and questAverages says how many
                       runs each quest really takes
   ========================================================================= */
import { makeD1 } from './lib/d1-sqlite.mjs';
import { SNOW } from '../src/snow.js';
import { QUEST_SETS, QUEST_METRICS, TWELVE, questAverages } from '../src/quests.js';

process.env.SNOW_ANYTIME = '';
process.env.QUEST_ANYTIME = '';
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
let ipN = 0, pidN = 0;
const newPid = () => (++pidN).toString(16).padStart(32, 'c');
function device() {
  const d = { cookie: '', ip: '10.6.0.' + (++ipN), pid: newPid() };
  d.call = async (method, p, body) => {
    const headers = { 'cf-connecting-ip': d.ip, origin: 'https://voidrunner.online' };
    if (d.cookie) headers.cookie = 'vr_s=' + d.cookie;
    if (body !== undefined) headers['content-type'] = 'application/json';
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
async function account(name, d = device(), op = 'register') {
  const r = await d.call('POST', '/api/account', { op, name, pass: 'correct horse ' + name, pid: d.pid });
  if (r.status !== (op === 'register' ? 201 : 200)) throw new Error(op + ' ' + name + ': ' + r.status);
  return d;
}
const ID = 'first-snow-2026', EV = SNOW[ID], QS = QUEST_SETS[ID];
const today = new Date().toISOString().slice(0, 10);
const shift = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
EV.from = shift(today, -3); EV.to = shift(today, 20);
// the ordinary runs the targets assume: in the first week, two or three of the four days held, one of them
// clean, the doves together every other time; later, a run held to day six or so (one in five gets to THE LORDS)
const ORDINARY = { time: 300, score: 12000, kills: 30, wave: 4, cleared: 2.5,
                   tally: { felled: { fs_partridge: 1, fs_doves: 1 }, clean: 1, eggs: 0, together: 0.6, shapes: 3 } };
const LATE = { time: 600, score: 45000, kills: 70, wave: 7, cleared: 6,
               tally: { felled: { fs_lords: 0.2 }, clean: 1.5, eggs: 5, together: 0.6, shapes: 6 } };
const days = (d, over = {}) => d.call('POST', '/api/snow', Object.assign({ event: ID, pid: d.pid, op: 'run', mode: 'days',
  score: 9000, wave: 3, kills: 24, time: 260, cleared: 2, name: 'Q' + d.pid.slice(-3),
  tally: { felled: { fs_partridge: 1, fs_doves: 1 }, clean: 1, eggs: 0, together: 1, presents: 0, shapes: 3 } }, over));
const side = d => d.call('POST', '/api/snow', { event: ID, pid: d.pid, op: 'side', side: 'thaw', name: 'Q' + d.pid.slice(-3) });
const haul = d => d.call('POST', '/api/snow', { event: ID, pid: d.pid, op: 'run', mode: 'haul', score: 6000, wave: 8, kills: 70,
  time: 300, presents: 50, longest: 25, name: 'Q' + d.pid.slice(-3) });

/* ---------------------------------------------------------------------- */
section('about five runs each');
{
  ok(QS.length === 8, 'eight quests', QS.length);
  for (const q of QS) {
    ok(q.pay && q.pay.pack === 'celebration-y1', q.n + ': pays a YEAR 1 CELEBRATION PACK');
    ok(!!QUEST_METRICS[q.m], q.n + ': counts something a run reports', q.m);
    if (q.once) continue;
    const late = q.opens > '2026-12-19' || q.m === 'eggs';   // the later days' quests: a run holds more of them
    const per = QUEST_METRICS[q.m](late ? LATE : ORDINARY);
    const runs = q.target / per;
    ok(runs >= 4 && runs <= 7, q.n + ': ' + runs.toFixed(1) + ' ordinary runs', { target: q.target, per });
  }
  ok(TWELVE.length === 12 && TWELVE[11].boss === 'fs_giant' && TWELVE[11].opens === '2026-12-25', 'twelve days, the last on Christmas Day');
}

/* ---------------------------------------------------------------------- */
section('counting');
{
  // the first quests open (the three on days one and two) and four days, the rest not yet
  for (const q of QS) q.opens = q.opens <= '2026-12-15' ? EV.from : shift(today, 5);
  TWELVE.forEach((D, i) => { D.opens = i < 4 ? EV.from : shift(today, 5); });
  const d = device();
  const v = (await d.call('GET', '/api/snow?event=' + ID + '&pid=' + d.pid)).d;
  ok(v.quests.length === 8 && v.quests.filter(q => q.open).length === 3, 'the standings carry the quests, three open', v.quests.map(q => q.open));
  const r = await days(d);
  ok(r.status === 200 && r.d.mode === 'days', 'a run of THE TWELVE DAYS filed, with no side', r);
  const qs = Object.fromEntries(r.d.quests.map(q => [q.id, q]));
  ok(qs['first-night'].have === 1 && qs['long-nights'].have === 2 && qs['two-by-two'].have === 1, 'it counts toward the open quests', r.d.quests);
  ok(qs['not-a-scratch'].have === 0 && !qs['not-a-scratch'].open, 'and nothing toward one not yet open');
  ok(!r.d.mine, 'and nothing toward a side');
  const short = await days(d, { time: 40 });
  ok(Object.fromEntries(short.d.quests.map(q => [q.id, q]))['first-night'].have === 1, 'a run under a minute is not one of the five');
  await side(d);
  const h = await haul(d);
  ok(h.status === 200 && h.d.mode === 'haul' && h.d.mine.today === 6000, 'THE HAUL files for the side', h.d && h.d.mine);
  ok(Object.fromEntries(h.d.quests.map(q => [q.id, q]))['first-night'].have === 1, 'and counts for no quest');
}

/* ---------------------------------------------------------------------- */
section('refused');
{
  const d = device();
  ok((await days(d, { cleared: 4, wave: 3 })).status === 422, 'more days held than reached: refused');
  ok((await days(d, { wave: 6, cleared: 5 })).status === 422, 'more days than are open: refused');
  ok((await days(d, { tally: { felled: { fs_giant: 1 } } })).status === 422, 'a boss felled on a day it never reached: refused');
  ok((await days(d, { tally: { felled: {}, clean: 9 } })).status === 422, 'more clean days than held: refused');
  ok((await days(d, { score: 5e6 })).status === 422, 'a score the days could never pay: refused');
}

/* ---------------------------------------------------------------------- */
section('paying, once, across an account');
{
  const a1 = await account('quester'), a2 = await account('quester', device(), 'login');
  let done = [];
  for (let i = 0; i < 3; i++) done.push(...(await days(a1)).d.questsDone);
  ok(done.filter(q => q.id === 'two-by-two').length === 1, 'three runs with the doves felled together: TWO BY TWO done', done);
  ok(!done.find(q => q.id === 'first-night'), 'three runs: THE FIRST NIGHT not done yet');
  for (let i = 0; i < 2; i++) done.push(...(await days(a2)).d.questsDone);   // the other device fills the same bar
  ok(done.filter(q => q.id === 'first-night').length === 1, 'the fifth, from the other device: done, once', done);
  const packs = DB.sql.prepare("SELECT kind, reason FROM packs WHERE reason LIKE 'quest:%'").all();
  ok(packs.filter(p => p.reason === 'quest:' + ID + ':first-night').length === 1 && packs.every(p => p.kind === 'celebration-y1'),
     'its pack, given once', packs);
  const more = await days(a1);
  ok(!more.d.questsDone.find(q => q.id === 'first-night'), 'a sixth run pays nothing more');
  const p = (await a2.call('GET', '/api/packs?pid=' + a2.pid)).d;
  ok(p.packs['celebration-y1'].held >= 2, 'the account holds the packs on either device', p.packs['celebration-y1']);
}

/* ---------------------------------------------------------------------- */
section('tuning');
{
  const av = await questAverages(DB, ID);
  const fn = av.find(x => x.id === 'first-night');
  ok(fn && fn.perRun > 0 && fn.runs > 0, 'every run is logged, and the average says how many runs a quest takes', av);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
