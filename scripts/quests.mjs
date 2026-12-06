/* ===========================================================================
   QUESTS — the test: `npm run test:quests`  (src/quests.js, through
   src/snow.js's runs; the packs they pay, src/packs.js)

   The real Worker on a real SQLite database:
     about five runs   every target is 4 to 7 of the ordinary run the targets
                       assume (a run held to day four)
     counting          a filed run counts what it felled, opened and held
                       toward every open quest; a quest not yet open counts
                       nothing; a tally past the run's kills is refused
     paying            a quest done pays its pack once, across an account
                       whose devices filled one bar together
     tuning            every run is logged, and questAverages says how many
                       runs each quest really takes
   ========================================================================= */
import { makeD1 } from './lib/d1-sqlite.mjs';
import { SNOW } from '../src/snow.js';
import { QUEST_SETS, QUEST_METRICS, questAverages } from '../src/quests.js';

process.env.SNOW_ANYTIME = '';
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
// the ordinary run the targets assume: held to day four, about 36 bodies
const ORDINARY = { time: 240, score: 7000, kills: 36, wave: 5, cleared: 4,
                   tally: { puff: 12, leaper: 7, prowler: 6, crawler: 4, mauler: 0, stalker: 3.5, presents: 4 } };
const side = d => d.call('POST', '/api/snow', { event: ID, pid: d.pid, op: 'side', side: 'thaw', name: 'Q' + d.pid.slice(-3) });
const run = (d, over = {}) => d.call('POST', '/api/snow', Object.assign({ event: ID, pid: d.pid, op: 'run',
  score: 7000, wave: 5, kills: 36, time: 240, cleared: 4, name: 'Q' + d.pid.slice(-3),
  tally: { puff: 12, leaper: 7, prowler: 6, crawler: 4, mauler: 0, stalker: 4, presents: 0 } }, over));

/* ---------------------------------------------------------------------- */
section('about five runs each');
{
  ok(QS.length === 8, 'eight quests', QS.length);
  for (const q of QS) {
    const per = QUEST_METRICS[q.m](ORDINARY);
    const runs = q.target / per;
    ok(runs >= 4 && runs <= 7, q.n + ': ' + runs.toFixed(1) + ' ordinary runs', { target: q.target, per });
    ok(q.pay && q.pay.pack === 'celebration-y1', q.n + ': pays a YEAR 1 CELEBRATION PACK');
  }
}

/* ---------------------------------------------------------------------- */
section('counting');
{
  // the first week open, the rest not yet: today is the event's fourth day
  for (const q of QS) q.opens = q.opens <= '2026-12-07' ? EV.from : shift(today, 5);
  const d = device();
  await side(d);
  const v = (await d.call('GET', '/api/snow?event=' + ID + '&pid=' + d.pid)).d;
  ok(v.quests.length === 8 && v.quests.filter(q => q.open).length === 3, 'the standings carry the quests, three open', v.quests.map(q => q.open));
  const r = await run(d);
  ok(r.status === 200, 'a run filed', r);
  const qs = Object.fromEntries(r.d.quests.map(q => [q.id, q]));
  ok(qs['first-night'].have === 1 && qs['two-by-two'].have === 6 && qs['partridges'].have === 4, 'it counts toward the open quests', r.d.quests);
  ok(qs['snowballing'].have === 0 && !qs['snowballing'].open, 'and nothing toward one not yet open');
  const bad = await run(d, { tally: { prowler: 40 } });
  ok(bad.status === 422, 'more prowlers than kills: refused', bad);
  const bad2 = await run(d, { cleared: 9 });
  ok(bad2.status === 422, 'more days held than reached: refused', bad2);
  const short = await run(d, { time: 40 });
  ok(Object.fromEntries(short.d.quests.map(q => [q.id, q]))['first-night'].have === 1, 'a run under a minute is not one of the five');
}

/* ---------------------------------------------------------------------- */
section('paying, once, across an account');
{
  const a1 = await account('quester'), a2 = await account('quester', device(), 'login');
  await side(a1);
  let done = [];
  for (let i = 0; i < 3; i++) done.push(...(await run(a1)).d.questsDone);
  ok(!done.find(q => q.id === 'first-night'), 'three runs: not done yet');
  for (let i = 0; i < 2; i++) done.push(...(await run(a2)).d.questsDone);   // the other device fills the same bar
  ok(done.filter(q => q.id === 'first-night').length === 1, 'the fifth, from the other device: done, once', done);
  const packs = DB.sql.prepare("SELECT kind, reason FROM packs WHERE reason LIKE 'quest:%'").all();
  ok(packs.filter(p => p.reason === 'quest:' + ID + ':first-night').length === 1 && packs.every(p => p.kind === 'celebration-y1'),
     'its pack, given once', packs);
  const more = await run(a1);
  ok(!more.d.questsDone.find(q => q.id === 'first-night'), 'a sixth run pays nothing more');
  const p = (await a2.call('GET', '/api/packs?pid=' + a2.pid)).d;
  ok(p.packs['celebration-y1'].held >= 1, 'the account holds the pack on either device', p.packs['celebration-y1']);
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
