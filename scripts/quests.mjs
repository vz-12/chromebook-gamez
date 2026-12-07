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
   And THE WEEKLY QUESTS (src/weekly.js, /api/quests):
     the week          three a week from Monday, one of each part, turning;
                       the counts four to seven ordinary runs, the feats one
     counting          an ordinary run, the DAILY RUN and BOSS RUSH each count
                       what they did; a run sent twice counts once
     refused           a run no time could hold, a bad mode, a missing id
     paying            a YEAR 1 OG PACK, once a week across an account, and
                       again the next week
   ========================================================================= */
import { makeD1 } from './lib/d1-sqlite.mjs';
import { SNOW } from '../src/snow.js';
import { QUEST_SETS, QUEST_METRICS, TWELVE, questAverages,
         WEEKLY_POOL, WEEKLY_METRICS, WEEK_ONE, weekOf, weekEnds, weekSet, weeklyQuests, questTurnIn } from '../src/quests.js';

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

/* ---------------------------------------------------------------------- */
section('the weekly quests: the week');
{
  ok(weekOf('2026-12-07') === '2026-12-07' && weekOf('2026-12-13') === '2026-12-07' && weekOf('2026-12-14') === '2026-12-14',
     'a week runs Monday to Sunday (UTC)');
  ok(weekOf('2027-01-01') === '2026-12-28' && weekEnds('2026-12-28') === '2027-01-04', 'across the year\'s end');
  const one = weeklyQuests(WEEK_ONE);
  ok(one.length === 3 && one.map(q => q.id).join() === 'warm-up,body-count,deep-water', 'the first week: WARM-UP, BODY COUNT, DEEP WATER', one.map(q => q.id));
  const seen = new Set();
  for (let w = 0; w < 12; w++) {
    const mon = new Date(Date.parse(WEEK_ONE + 'T00:00:00Z') + w * 7 * 864e5).toISOString().slice(0, 10);
    const qs = weeklyQuests(mon);
    ok(qs.every((q, i) => WEEKLY_POOL[i].some(x => x.id === q.id)), 'week ' + w + ': one of each part');
    ok(qs.every(q => q.pay && q.pay.pack === 'og-y1' && q.opens === mon), 'week ' + w + ': each a YEAR 1 OG PACK, open all week');
    seen.add(qs.map(q => q.id).join());
  }
  ok(seen.size === 12, 'twelve weeks, twelve different threes', seen.size);
  ok(weeklyQuests('2026-11-30').length === 3, 'a week before the first still has its three');
  // an ordinary run, as the targets assume it (src/quests.js)
  const RUN = { mode: 'run', time: 420, score: 30000, wave: 10, kills: 250, down: 0 };
  const DAILY = Object.assign({}, RUN, { mode: 'daily' });
  const RUSH = { mode: 'rush', time: 300, score: 20000, wave: 3, kills: 60, down: 2 };
  for (const part of WEEKLY_POOL.slice(0, 2)) for (const q of part) {
    ok(!!WEEKLY_METRICS[q.m], q.n + ': counts something a run reports', q.m);
    const per = WEEKLY_METRICS[q.m](q.m === 'daily' ? DAILY : q.m === 'rush' ? RUSH : RUN);
    const runs = q.target / per;
    ok(runs >= 4 && runs <= 7, q.n + ': ' + runs.toFixed(1) + ' ordinary runs', { target: q.target, per });
  }
  for (const q of WEEKLY_POOL[2]) ok(q.target === 1 && !!WEEKLY_METRICS[q.m], q.n + ': one run does it');
  ok(WEEKLY_METRICS.deep(Object.assign({}, RUN, { wave: 15 })) === 1 && WEEKLY_METRICS.deep(RUN) === 0, 'DEEP WATER: wave 15, not 10');
  ok(WEEKLY_METRICS.long(Object.assign({}, RUN, { time: 900 })) === 1 && WEEKLY_METRICS.long(RUN) === 0, 'THE LONG ONE: fifteen minutes');
  ok(WEEKLY_METRICS.gauntlet(Object.assign({}, RUSH, { down: 4 })) === 1 && WEEKLY_METRICS.gauntlet(RUSH) === 0, 'THE GAUNTLET: four bosses in one rush');
  ok(WEEKLY_METRICS.waves(RUSH) === 0 && WEEKLY_METRICS.keepers(RUSH) === 0, 'a rush\'s waves are its bosses: no waves, no keepers');
  ok(WEEKLY_METRICS.keepers(Object.assign({}, RUN, { wave: 16 })) === 3, 'wave 16: three sector bosses beaten');
}

/* ---------------------------------------------------------------------- */
section('the weekly quests: counting, refused, paying');
{
  const MON = weekOf(today), SET = weekSet(MON);
  const qsNow = weeklyQuests(MON);
  let rid = 0;
  const run = (d, over = {}) => d.call('POST', '/api/quests', Object.assign({ op: 'run', pid: d.pid, rid: 'run' + (++rid).toString(36),
    mode: 'run', score: 30000, wave: 10, kills: 250, time: 420 }, over));
  const d = device();
  const v = await d.call('GET', '/api/quests?pid=' + d.pid);
  ok(v.status === 200 && v.d.week === MON && v.d.ends === weekEnds(MON) && v.d.quests.length === 3, 'this week, its end and its three', v.d);
  ok(v.d.quests.every(q => q.open && !q.done && q.have === 0 && q.pay.pack === 'og-y1'), 'all open, none begun');
  const r = await run(d, { rid: 'sameone1' });
  ok(r.status === 200 && r.d.filed && r.d.quests.some(q => q.have > 0), 'a run counts', r.d);
  const again = await run(d, { rid: 'sameone1' });
  ok(again.status === 200 && again.d.already, 'the same run again: already');
  const have = q => Object.fromEntries(q.map(x => [x.id, x.have]));
  ok(JSON.stringify(have(again.d.quests)) === JSON.stringify(have(r.d.quests)), 'and counts nothing more', [have(r.d.quests), have(again.d.quests)]);
  ok((await run(d, { mode: 'chal' })).status === 400, 'a challenge: not a mode it counts');
  ok((await run(d, { rid: '' })).status === 400, 'no run id: refused');
  ok((await run(d, { time: 10 })).status === 422, 'under fifteen seconds: refused');
  ok((await run(d, { kills: 1e6, time: 300 })).status === 422, 'a million bodies in five minutes: refused');
  ok((await run(d, { wave: 200, time: 300 })).status === 422, 'wave 200 in five minutes: refused');
  ok((await run(d, { mode: 'rush', down: 90, time: 60 })).status === 422, 'ninety bosses in a minute: refused');
  ok((await run(d, { score: 4173973309, wave: 221, kills: 11137431, time: 144140 })).status === 200, 'the run that closed the boards: counted');
  ok((await worker.fetch(new Request('https://voidrunner.online/api/quests', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
     body: JSON.stringify({ op: 'run', pid: d.pid, rid: 'abcd9', mode: 'run', score: 1, wave: 1, kills: 1, time: 60 }) }), env, { waitUntil() {} })).status === 403,
     'from another site: refused');

  // paying: each of this week's three, once, across an account
  const a1 = await account('weekly'), a2 = await account('weekly', device(), 'login');
  const runOf = q => q.m === 'daily' ? { mode: 'daily' } : q.m === 'rush' ? { mode: 'rush', wave: 4, kills: 60, time: 300, down: 2 }
                  : q.m === 'gauntlet' ? { mode: 'rush', wave: 5, kills: 80, time: 400, down: 4 }
                  : q.m === 'deep' ? { wave: 15, time: 700, kills: 450 } : q.m === 'long' ? { time: 900, wave: 14, kills: 420 } : {};
  const done = [];
  for (const q of qsNow) for (let i = 0; i < 4; i++) done.push(...(await run(a1, runOf(q))).d.questsDone);
  for (const q of qsNow) for (let i = 0; i < 4; i++) done.push(...(await run(a2, runOf(q))).d.questsDone);   // the other device fills the same bars
  const view = (await a2.call('GET', '/api/quests?pid=' + a2.pid)).d;
  ok(view.quests.every(q => q.done), 'eight runs of each, on two devices: all three done', view.quests);
  for (const q of qsNow) ok(done.filter(x => x.id === q.id).length === 1, q.n + ': paid once', done.map(x => x.id));
  const packs = DB.sql.prepare("SELECT kind, reason FROM packs WHERE reason LIKE 'quest:week:%' AND pid IN (?, ?)").all(a1.pid, a2.pid);
  ok(packs.length === 3 && packs.every(p => p.kind === 'og-y1' && p.reason.startsWith('quest:' + SET + ':')), 'three YEAR 1 OG PACKS, named for the week', packs);
  const p = (await a1.call('GET', '/api/packs?pid=' + a1.pid)).d;
  ok(p.packs['og-y1'].held === 3, 'the account holds them', p.packs['og-y1']);
  // the next week: its three are fresh, and pay again
  const NEXT = weekEnds(MON), nextQs = weeklyQuests(NEXT);
  const later = await questTurnIn(DB, weekSet(NEXT), a1.pid, [a2.pid], Object.assign({ mode: 'run', score: 1, wave: 15, kills: 2000, time: 3000, down: 0 }, {}), NEXT);
  ok(later.quests.length === 3 && later.quests.every(q => q.opens === NEXT), 'next week: its own three', later.quests);
  ok(later.done.length >= 1, 'and a quest done then pays again', later.done);
  const av = await questAverages(DB, SET);
  ok(av.length === 3 && av.every(x => x.perRun >= 0), 'the weekly runs are logged for tuning too', av);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
