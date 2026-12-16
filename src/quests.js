/* ===========================================================================
   QUESTS — what a player is asked to do, and what it pays.

   THE FIRST SNOW's are the first set (the user, 5 Dec 2026: quests come in
   now, ahead of the UI rework before the Steam release; the base game's
   follow, through the same module). A quest counts one thing a run reports
   (QUEST_METRICS) up to its target and pays once, on the server: a pack
   (src/packs.js) or VOID CREDITS (src/wallet.js). Finite and named, never
   generic; a set's quests open by date.

   THE FIRST SNOW's all point at THE TWELVE DAYS, its story (the user, 5 Dec:
   "the main story quest could be what all the quests target"): a boss a
   day, each day opening on its date (TWELVE, below). THE HAUL, its main
   mode, counts for the sides and for no quest.

   ABOUT FIVE RUNS EACH (the user's word), the twelfth day's aside. The
   targets are first estimates of what an ordinary run does: in the first
   week a run holds two or three of the four days open, one of them without
   a hit, and fells both doves together about every other time; later, a
   run that reaches THE GOOSE shoots about five of her eggs. They live here,
   on the server, so they can be tuned without shipping the game: every run
   filed is logged with what it did (quest_log), and questAverages() says how
   many runs each quest really takes.

   PROGRESS is kept per pid, and an account adds up every pid it has played
   on, like the wallet: the same player on three devices fills one bar. A
   quest pays once across the account (the pack's or the payment's reason
   is the quest's).

   QUEST_ANYTIME (or SNOW_ANYTIME) in the environment opens every quest of a
   set at once, for a local test.

   THE WEEKLY QUESTS are the ordinary game's (the user, 7 Dec 2026: "weekly
   quests that can earn year 1 og packs", in a second tab of CAREER's
   QUESTS). Three a week, a week from Monday 00:00 UTC, each paying a YEAR 1
   OG PACK: one of flying (A), one of a count (B), one feat in a single run
   (C), turning through WEEKLY_POOL so the weeks differ. A week is a set of
   its own, 'week:<its Monday>', so its quests pay again the next week (the
   reason names the week). The game files every ordinary run, DAILY RUN and
   BOSS RUSH to /api/quests (src/weekly.js); THE FIRST SNOW's runs count
   for its own quests, never these.
   ========================================================================= */
import { givePack } from './packs.js';
import { pay, isPid } from './wallet.js';
import { once } from './once.js';

/* THE TWELVE DAYS: each day's boss, and the day it opens (UTC). The game
   has the same table (index.html, FS_DAYS); a run that held more days than
   are open is refused (src/snow.js). */
/* one a day, like the carol (the user, 7 Dec 2026): the first on 14 December, the twelfth on Christmas Day */
export const TWELVE = [
  ['fs_partridge', '2026-12-14'], ['fs_doves', '2026-12-15'], ['fs_hens', '2026-12-16'], ['fs_callers', '2026-12-17'],
  ['fs_rings', '2026-12-18'], ['fs_goose', '2026-12-19'], ['fs_swans', '2026-12-20'], ['fs_maids', '2026-12-21'],
  ['fs_dancers', '2026-12-22'], ['fs_lords', '2026-12-23'], ['fs_piper', '2026-12-24'], ['fs_giant', '2026-12-25']
].map(([boss, opens]) => ({ boss, opens }));
const anyDay = () => !!(typeof process !== 'undefined' && process.env && (process.env.QUEST_ANYTIME || process.env.SNOW_ANYTIME));
export const daysOpen = today => { if (anyDay()) return TWELVE.length; let n = 0; while (n < TWELVE.length && today >= TWELVE[n].opens) n++; return n; };

/* What a run of THE TWELVE DAYS can report, and how much of each it counts.
   A report is the run as filed (src/snow.js checks it): time, score, the
   days it held, and a tally of what it did. */
export const QUEST_METRICS = {
  runs:     r => (r.time >= 60 ? 1 : 0),         // a run of a minute or more
  days:     r => r.cleared,                      // days held to their end
  score:    r => r.score,
  clean:    r => r.tally.clean,                  // days held without a hit
  eggs:     r => r.tally.eggs,                   // THE GOOSE's golden eggs, shot before they hatched
  together: r => r.tally.together,               // both doves felled within five seconds of each other
  shapes:   r => r.tally.shapes,                 // shapes the wolf knew at the end
};
for (const D of TWELVE) QUEST_METRICS['f:' + D.boss] = r => Number(r.tally.felled && r.tally.felled[D.boss]) || 0;   // a boss felled
export const TALLY_KEYS = ['clean', 'eggs', 'together', 'presents', 'shapes'];

const CEL = { pack: 'celebration-y1' };
export const QUEST_SETS = {
  'first-snow-2026': [
    // each opens with the day it needs (the days open one a day from 14 December)
    { id: 'first-night',   n: 'THE FIRST NIGHT',   d: 'Fly THE TWELVE DAYS five times, a minute or more each.',     m: 'runs',       target: 5,     opens: '2026-12-14', pay: CEL },
    { id: 'long-nights',   n: 'THE LONG NIGHTS',   d: 'Hold 12 days of THE TWELVE DAYS in all.',                    m: 'days',       target: 12,    opens: '2026-12-14', pay: CEL },
    { id: 'two-by-two',    n: 'TWO BY TWO',        d: 'Fell both DOVES within five seconds of each other, 3 times.', m: 'together',   target: 3,     opens: '2026-12-15', pay: CEL },
    { id: 'not-a-scratch', n: 'NOT A SCRATCH',     d: 'Hold 5 days without being hit.',                             m: 'clean',      target: 5,     opens: '2026-12-18', pay: CEL },
    { id: 'golden-eggs',   n: 'GOLDEN EGGS',       d: 'Shoot 25 of THE GOOSE\'s golden eggs before they hatch.',    m: 'eggs',       target: 25,    opens: '2026-12-19', pay: CEL },
    { id: 'the-story',     n: 'THE STORY SO FAR',  d: 'Score 200,000 in THE TWELVE DAYS in all.',                   m: 'score',      target: 200000, opens: '2026-12-21', pay: CEL },
    { id: 'lords-leaping', n: 'LORDS A-LEAPING',   d: 'Fell THE LORDS.',                                            m: 'f:fs_lords', target: 1,     opens: '2026-12-23', pay: CEL },
    // Christmas Day: the twelfth
    { id: 'twelfth-day',   n: 'THE TWELFTH DAY',   d: 'Fell THE GIANT.',                                            m: 'f:fs_giant', target: 1,     opens: '2026-12-25', pay: CEL, once: true }
  ]
};

/* THE WEEKLY QUESTS: what an ordinary run (mode 'run', solo or co-op), a
   DAILY RUN ('daily') or a BOSS RUSH ('rush') reports, and how much of each
   it counts. A report is the run as filed (src/weekly.js checks it): mode,
   time, score, wave, kills, and for a rush, the bosses it put down. A rush's
   waves are its bosses, so the wave counts are the ordinary game's and the
   daily's only. */
const GAME = r => r.mode === 'run' || r.mode === 'daily';
export const WEEKLY_METRICS = {
  runs:    r => (r.time >= 60 ? 1 : 0),                                    // a run of a minute or more, any kind
  daily:   r => (r.mode === 'daily' && r.time >= 60 ? 1 : 0),              // a DAILY RUN of a minute or more
  rush:    r => (r.mode === 'rush' ? r.down : 0),                          // BOSS RUSH: bosses put down
  minutes: r => Math.floor(r.time / 60),                                   // minutes flown
  kills:   r => r.kills,
  waves:   r => (GAME(r) ? Math.max(0, r.wave - 1) : 0),                    // waves cleared
  keepers: r => (GAME(r) ? Math.floor(Math.max(0, r.wave - 1) / 5) : 0),    // a sector's boss: every fifth wave, beaten
  deep:    r => (GAME(r) && r.wave >= 15 ? 1 : 0),                          // a run to wave 15
  long:    r => (r.time >= 900 ? 1 : 0),                                   // a run of fifteen minutes
  gauntlet: r => (r.mode === 'rush' && r.down >= 4 ? 1 : 0)                 // four bosses in one BOSS RUSH
};
/* An ordinary run, as the targets assume it: about seven minutes, to wave
   ten, some 250 bodies (scripts/quests.mjs holds each A and B quest to four
   to seven of them, the C quests to one good run). */
const OG = { pack: 'og-y1' };
export const WEEKLY_POOL = [
  [ // A: flying
    { id: 'warm-up',      n: 'WARM-UP',          d: 'Fly 5 runs of a minute or more: any run, the DAILY RUN, BOSS RUSH.', m: 'runs',    target: 5 },
    { id: 'every-day',    n: 'EVERY DAY',        d: 'Fly the DAILY RUN 4 times, a minute or more each.',                 m: 'daily',   target: 4 },
    { id: 'in-order',     n: 'IN ORDER',         d: 'Put down 8 bosses in BOSS RUSH.',                                   m: 'rush',    target: 8 }
  ],
  [ // B: a count, across the week
    { id: 'body-count',   n: 'BODY COUNT',       d: 'Destroy 1,250 enemies.',                                            m: 'kills',   target: 1250 },
    { id: 'wave-rider',   n: 'WAVE RIDER',       d: 'Clear 45 waves.',                                                   m: 'waves',   target: 45 },
    { id: 'keepers-down', n: 'KEEPERS DOWN',     d: 'Beat 5 sector bosses (every fifth wave).',                          m: 'keepers', target: 5 },
    { id: 'flight-hours', n: 'FLIGHT HOURS',     d: 'Fly for 35 minutes.',                                               m: 'minutes', target: 35 }
  ],
  [ // C: one good run
    { id: 'deep-water',   n: 'DEEP WATER',       d: 'Reach wave 15 in a single run.',                                    m: 'deep',    target: 1 },
    { id: 'the-long-one', n: 'THE LONG ONE',     d: 'Stay alive for 15 minutes in a single run.',                        m: 'long',    target: 1 },
    { id: 'the-gauntlet', n: 'THE GAUNTLET',     d: 'Put down 4 bosses in a single BOSS RUSH.',                          m: 'gauntlet', target: 1 }
  ]
];
export const WEEK_ONE = '2026-12-07';   // the first week's Monday: the turning counts from it
const DAY = 864e5;
const dayOf = t => new Date(t).toISOString().slice(0, 10);
/* The Monday (UTC) of the week `today` is in, and the Monday after it. */
export const weekOf = today => { const t = Date.parse(today + 'T00:00:00Z'); return dayOf(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY); };
export const weekEnds = monday => dayOf(Date.parse(monday + 'T00:00:00Z') + 7 * DAY);
export const weekSet = monday => 'week:' + monday;
const isWeekSet = set => typeof set === 'string' && /^week:\d{4}-\d{2}-\d{2}$/.test(set);
/* A week's three: one from each part of the pool, each part turning at its
   own pace (three, four and three long: the same three come round every
   twelve weeks). The first week: WARM-UP, BODY COUNT, DEEP WATER. */
export function weeklyQuests(monday) {
  const w = Math.round((Date.parse(monday + 'T00:00:00Z') - Date.parse(WEEK_ONE + 'T00:00:00Z')) / (7 * DAY));
  return WEEKLY_POOL.map(part => {
    const q = part[((w % part.length) + part.length) % part.length];
    return Object.assign({}, q, { opens: monday, pay: OG });
  });
}
const listOf = set => QUEST_SETS[set] || (isWeekSet(set) ? weeklyQuests(set.slice(5)) : []);
const metricsOf = set => (isWeekSet(set) ? WEEKLY_METRICS : QUEST_METRICS);

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS quest_progress (
     qset  TEXT NOT NULL, pid TEXT NOT NULL, quest TEXT NOT NULL,
     n     INTEGER NOT NULL,
     PRIMARY KEY (qset, pid, quest))`,
  `CREATE TABLE IF NOT EXISTS quest_log (
     qset  TEXT NOT NULL, pid TEXT NOT NULL, at INTEGER NOT NULL,
     run   TEXT NOT NULL)                     -- the run as reported, JSON: what tuning reads`,
  // the weekly quests' runs, by the game's own id for each: a run sent twice (a retry) counts once
  `CREATE TABLE IF NOT EXISTS quest_runs (
     pid   TEXT NOT NULL, rid TEXT NOT NULL, at INTEGER NOT NULL,
     PRIMARY KEY (pid, rid))`
];
// once an isolate, and never a promise shared between requests (src/once.js)
const setUp = once(db => db.batch(SCHEMA.map(s => db.prepare(s))));
export function ensureQuests(db) { return setUp(db); }
const anytime = () => !!(typeof process !== 'undefined' && process.env && (process.env.QUEST_ANYTIME || process.env.SNOW_ANYTIME));
const marks = (n, from) => Array.from({ length: n }, (_, i) => '?' + (i + from)).join(', ');
const reasonOf = (set, q) => 'quest:' + set + ':' + q.id;
const isOpen = (q, today) => anytime() || today >= q.opens;

async function sums(db, set, pids) {
  if (!pids.length) return {};
  const res = await db.prepare(`SELECT quest, SUM(n) AS n FROM quest_progress WHERE qset = ?1 AND pid IN (${marks(pids.length, 2)}) GROUP BY quest`)
    .bind(set, ...pids).all();
  return Object.fromEntries(((res && res.results) || []).map(r => [r.quest, Number(r.n) || 0]));
}

/* A set's quests as these pids stand: each one's progress, and whether it is open and done. */
export async function questView(db, set, pids, today) {
  const list = listOf(set);
  await ensureQuests(db);
  const have = await sums(db, set, pids);
  return list.map(q => ({ id: q.id, n: q.n, d: q.d, target: q.target, opens: q.opens, open: isOpen(q, today),
                          have: Math.min(q.target, have[q.id] || 0), done: (have[q.id] || 0) >= q.target, pay: q.pay }));
}

/* A run filed: what it counts toward every open quest, and what that pays.
   `pids` are the account's (the pid filing first). Returns the quests as they
   now stand, and the ones this run finished. */
export async function questTurnIn(db, set, pid, pids, run, today) {
  const list = listOf(set), M = metricsOf(set);
  if (!list.length || !isPid(pid)) return { quests: [], done: [] };
  await ensureQuests(db);
  const all = [...new Set([pid, ...pids.filter(isPid)])];
  const before = await sums(db, set, all);
  const stmts = [db.prepare('INSERT INTO quest_log (qset, pid, at, run) VALUES (?1, ?2, ?3, ?4)').bind(set, pid, Date.now(), JSON.stringify(run))];
  const add = {};
  for (const q of list) {
    if (!isOpen(q, today) || (before[q.id] || 0) >= q.target) continue;
    const n = Math.max(0, Math.floor(M[q.m](run) || 0));
    if (!n) continue;
    add[q.id] = n;
    stmts.push(db.prepare(`INSERT INTO quest_progress (qset, pid, quest, n) VALUES (?1, ?2, ?3, ?4)
                           ON CONFLICT (qset, pid, quest) DO UPDATE SET n = n + excluded.n`).bind(set, pid, q.id, n));
  }
  await db.batch(stmts);
  /* Paid by state, not by the run that crossed the line: every open quest at
     or past its target is paid now unless it has been (givePack and pay are
     each once a reason, so `done` is still only what this call paid). The
     progress above is already written, so a payment that fails here is not
     thrown (the run would be filed again and counted twice, weekly.js): the
     next run pays it. */
  const done = [];
  for (const q of list) {
    if (!isOpen(q, today) || (before[q.id] || 0) + (add[q.id] || 0) < q.target) continue;
    let paid = false;
    try {
      if (q.pay.pack) paid = await givePack(db, pid, q.pay.pack, reasonOf(set, q), all);
      else if (q.pay.credits) paid = await pay(db, pid, q.pay.credits, reasonOf(set, q), { note: q.n, others: all.filter(p => p !== pid) });
    } catch (e) { console.error('quest pay', q.id, e && e.message); }
    if (paid) done.push({ id: q.id, n: q.n, pay: q.pay });
  }
  return { quests: await questView(db, set, all, today), done };
}

/* How many runs each quest really takes, from what has been filed: for each
   quest, the average a run counts toward it, and the target over that. */
export async function questAverages(db, set) {
  await ensureQuests(db);
  const rows = ((await db.prepare('SELECT run FROM quest_log WHERE qset = ?1').bind(set).all()).results) || [];
  const runs = rows.map(r => { try { return JSON.parse(r.run); } catch (e) { return null; } }).filter(Boolean);
  const M = metricsOf(set);
  return listOf(set).map(q => {
    const per = runs.length ? runs.reduce((a, r) => a + (M[q.m](r) || 0), 0) / runs.length : 0;
    return { id: q.id, target: q.target, perRun: Math.round(per * 100) / 100, runs: per ? Math.round(q.target / per * 10) / 10 : null };
  });
}
