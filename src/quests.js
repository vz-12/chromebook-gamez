/* ===========================================================================
   QUESTS — what a player is asked to do, and what it pays.

   THE FIRST SNOW's are the first set (the user, 5 Dec 2026: quests come in
   now, ahead of the UI rework before the Steam release; the base game's
   follow, through the same module). A quest counts one thing a run reports
   (QUEST_METRICS) up to its target and pays once, on the server: a pack
   (src/packs.js) or VOID CREDITS (src/wallet.js). Finite and named, never
   generic; a set's quests open by date.

   ABOUT FIVE RUNS EACH (the user's word). The targets below are first
   estimates of what an ordinary run does: a run held to day four, about 36
   bodies, 6 prowlers, 3 or 4 stalkers, 12 puffs, 7,000 score; the wolf opens
   about 4 presents a run. They live here, on the server, so they can be
   tuned without shipping the game: every run filed is logged with what it
   did (quest_log), and questAverages() says how many runs each quest really
   takes.

   PROGRESS is kept per pid, and an account adds up every pid it has played
   on, like the wallet: the same player on three devices fills one bar. A
   quest pays once across the account (the pack's or the payment's reason
   is the quest's).

   QUEST_ANYTIME (or SNOW_ANYTIME) in the environment opens every quest of a
   set at once, for a local test.
   ========================================================================= */
import { givePack } from './packs.js';
import { pay, isPid } from './wallet.js';

/* What a run can report, and how much of each it counts. A report is the
   run as filed (src/snow.js checks it): time, score, kills, the days it
   cleared, and a tally of what it felled and opened. */
export const QUEST_METRICS = {
  runs:       r => (r.time >= 60 ? 1 : 0),         // a run of a minute or more
  days:       r => r.cleared,                      // days held to their end
  kills:      r => r.kills,
  score:      r => r.score,
  'k:puff':    r => r.tally.puff,
  'k:leaper':  r => r.tally.leaper,
  'k:prowler': r => r.tally.prowler,
  'k:crawler': r => r.tally.crawler,
  'k:mauler':  r => r.tally.mauler,
  'k:stalker': r => r.tally.stalker,
  presents:   r => r.tally.presents                // opened as WOLF IN STITCHES
};
export const TALLY_KEYS = ['puff', 'leaper', 'prowler', 'crawler', 'mauler', 'stalker', 'presents'];

const CEL = { pack: 'celebration-y1' };
export const QUEST_SETS = {
  'first-snow-2026': [
    // the first week
    { id: 'first-night',   n: 'THE FIRST NIGHT',        d: 'Fly THE TWELVE DAYS five times, a minute or more each.', m: 'runs',      target: 5,     opens: '2026-12-07', pay: CEL },
    { id: 'partridges',    n: 'A PARTRIDGE, EVERY DAY', d: 'Fell 18 STALKERS.',                                       m: 'k:stalker', target: 18,    opens: '2026-12-07', pay: CEL },
    { id: 'two-by-two',    n: 'TWO BY TWO',             d: 'Fell 30 PROWLERS.',                                       m: 'k:prowler', target: 30,    opens: '2026-12-07', pay: CEL },
    // the second
    { id: 'snowballing',   n: 'SNOWBALLING',            d: 'Fell 60 PUFFS.',                                          m: 'k:puff',    target: 60,    opens: '2026-12-14', pay: CEL },
    { id: 'long-nights',   n: 'THE LONG NIGHTS',        d: 'Hold 20 days of THE TWELVE DAYS in all.',                 m: 'days',      target: 20,    opens: '2026-12-14', pay: CEL },
    { id: 'wrapped',       n: 'WRAPPED',                d: 'As WOLF IN STITCHES, open 20 presents.',                  m: 'presents',  target: 20,    opens: '2026-12-14', pay: CEL },
    // the third
    { id: 'for-the-side',  n: 'FOR THE SIDE',           d: 'Win 35,000 score for your side.',                         m: 'score',     target: 35000, opens: '2026-12-21', pay: CEL },
    { id: 'lords-leaping', n: 'LORDS A-LEAPING',        d: 'Fell 40 LEAPERS.',                                        m: 'k:leaper',  target: 40,    opens: '2026-12-21', pay: CEL }
  ]
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS quest_progress (
     qset  TEXT NOT NULL, pid TEXT NOT NULL, quest TEXT NOT NULL,
     n     INTEGER NOT NULL,
     PRIMARY KEY (qset, pid, quest))`,
  `CREATE TABLE IF NOT EXISTS quest_log (
     qset  TEXT NOT NULL, pid TEXT NOT NULL, at INTEGER NOT NULL,
     run   TEXT NOT NULL)                     -- the run as reported, JSON: what tuning reads`
];
let ready = null;
export function ensureQuests(db) {
  if (!ready) ready = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
  return ready;
}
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
  const list = QUEST_SETS[set] || [];
  await ensureQuests(db);
  const have = await sums(db, set, pids);
  return list.map(q => ({ id: q.id, n: q.n, d: q.d, target: q.target, opens: q.opens, open: isOpen(q, today),
                          have: Math.min(q.target, have[q.id] || 0), done: (have[q.id] || 0) >= q.target, pay: q.pay }));
}

/* A run filed: what it counts toward every open quest, and what that pays.
   `pids` are the account's (the pid filing first). Returns the quests as they
   now stand, and the ones this run finished. */
export async function questTurnIn(db, set, pid, pids, run, today) {
  const list = QUEST_SETS[set] || [];
  if (!list.length || !isPid(pid)) return { quests: [], done: [] };
  await ensureQuests(db);
  const all = [...new Set([pid, ...pids.filter(isPid)])];
  const before = await sums(db, set, all);
  const stmts = [db.prepare('INSERT INTO quest_log (qset, pid, at, run) VALUES (?1, ?2, ?3, ?4)').bind(set, pid, Date.now(), JSON.stringify(run))];
  const add = {};
  for (const q of list) {
    if (!isOpen(q, today) || (before[q.id] || 0) >= q.target) continue;
    const n = Math.max(0, Math.floor(QUEST_METRICS[q.m](run) || 0));
    if (!n) continue;
    add[q.id] = n;
    stmts.push(db.prepare(`INSERT INTO quest_progress (qset, pid, quest, n) VALUES (?1, ?2, ?3, ?4)
                           ON CONFLICT (qset, pid, quest) DO UPDATE SET n = n + excluded.n`).bind(set, pid, q.id, n));
  }
  await db.batch(stmts);
  const done = [];
  for (const q of list) {
    if (!add[q.id] || (before[q.id] || 0) + add[q.id] < q.target) continue;
    let paid = false;
    if (q.pay.pack) paid = await givePack(db, pid, q.pay.pack, reasonOf(set, q), all);
    else if (q.pay.credits) paid = await pay(db, pid, q.pay.credits, reasonOf(set, q), { note: q.n, others: all.filter(p => p !== pid) });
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
  return (QUEST_SETS[set] || []).map(q => {
    const per = runs.length ? runs.reduce((a, r) => a + (QUEST_METRICS[q.m](r) || 0), 0) / runs.length : 0;
    return { id: q.id, target: q.target, perRun: Math.round(per * 100) / 100, runs: per ? Math.round(q.target / per * 10) / 10 : null };
  });
}
