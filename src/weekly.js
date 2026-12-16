/* ===========================================================================
   /api/quests — THE WEEKLY QUESTS (src/quests.js: what they are and count)

     GET  ?pid=                       this week's three as this player stands:
                                      each one's progress, and when the week ends
     POST {op:'run', pid, rid, mode, score, wave, kills, time, down}
                                      a run of the ordinary game finished:
                                      mode 'run' (solo or co-op), 'daily' (the
                                      DAILY RUN) or 'rush' (BOSS RUSH, `down`
                                      the bosses it put down). Counted toward
                                      this week's quests; a quest it fills
                                      pays its YEAR 1 OG PACK (src/packs.js)

   WHAT COUNTS. The game sends every ordinary run, DAILY RUN and BOSS RUSH it
   records, whether or not the boards are open (they keep no part of this):
   never a challenge, freeplay, an outside pilot's or a run that has been up,
   and never THE FIRST SNOW's, which count for its own quests (src/snow.js).

   ONCE A RUN. `rid` is the game's own id for the run (QOL.runId), so a run
   the game sends again (it keeps the ones it could not send, and tries on
   the next load) counts once. A run is held to what its time could do: the
   bound is generous (the run that closed the boards, src/season.js, put
   down 77 bodies a second for forty hours), and turns away only what no run
   could be. No weekly quest counts score, so a score is logged, never held
   to anything.

   A WEEK is Monday 00:00 UTC to the next; the server says which it is, so a
   run filed after midnight on Sunday counts for the new week.
   ========================================================================= */
import { originOk } from './auth.js';
import { pidsOf, isPid } from './wallet.js';
import { ensureQuests, questView, questTurnIn, weekOf, weekEnds, weekSet } from './quests.js';

const MODES = ['run', 'daily', 'rush'];
const MIN_TIME = 15;            // s: a run shorter than this is not a run
const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const int = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const isRid = v => typeof v === 'string' && /^[a-z0-9]{4,40}$/.test(v);
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/* A run held to what its time could do: at most a hundred bodies a second,
   and a wave (or a rush's boss) every three seconds. */
export const weeklyPlausible = r =>
  r.time >= MIN_TIME &&
  r.kills <= r.time * 100 + 500 &&
  r.wave <= r.time / 3 + 5 &&
  r.down <= r.time / 3 + 2;

async function view(db, pids, today) {
  const monday = weekOf(today);
  return { week: monday, ends: weekEnds(monday), quests: await questView(db, weekSet(monday), pids, today) };
}

async function run(env, b, today, who) {
  const mode = String(b.mode || '');
  if (!MODES.includes(mode)) return reply({ error: 'bad mode' }, 400);
  if (!isRid(b.rid)) return reply({ error: 'bad rid' }, 400);
  const r = { mode, score: int(b.score, 1e13), wave: int(b.wave, 1e4), kills: int(b.kills, 1e9), time: int(b.time, 7 * 86400),
              down: mode === 'rush' ? int(b.down || 0, 1e4) : 0 };
  for (const f of Object.keys(r)) if (r[f] === null) return reply({ error: 'bad field: ' + f }, 400);
  if (!weeklyPlausible(r)) return reply({ error: 'implausible run' }, 422);
  const db = env.DB;
  await ensureQuests(db);
  const seen = await db.prepare('INSERT OR IGNORE INTO quest_runs (pid, rid, at) VALUES (?1, ?2, ?3)')
    .bind(b.pid, b.rid, Date.now()).run();
  if (!(seen && seen.meta && seen.meta.changes))
    return reply(Object.assign({ filed: true, already: true, questsDone: [] }, await view(db, who.pids, today)));
  const monday = weekOf(today);
  let q;
  try { q = await questTurnIn(db, weekSet(monday), b.pid, who.pids, r, today); }
  catch (e) {   // not counted: let the game's next try count it
    await db.prepare('DELETE FROM quest_runs WHERE pid = ?1 AND rid = ?2').bind(b.pid, b.rid).run().catch(() => {});
    throw e;
  }
  return reply({ filed: true, questsDone: q.done, week: monday, ends: weekEnds(monday), quests: q.quests });
}

export default async function quests(req, env) {
  const today = utcDay();
  if (req.method === 'GET') {
    const who = await pidsOf(req, env, new URL(req.url).searchParams.get('pid'));
    if (!who.pids.length) return reply({ error: 'bad pid' }, 400);
    return reply(await view(env.DB, who.pids, today));
  }
  if (req.method !== 'POST') return reply({ error: 'method not allowed' }, 405);
  if (!originOk(req)) return reply({ error: 'not from here' }, 403);
  if (!/^application\/json/.test(req.headers.get('content-type') || '')) return reply({ error: 'json only' }, 415);
  let b;
  try { b = await req.json(); } catch (e) { return reply({ error: 'bad json' }, 400); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return reply({ error: 'bad json' }, 400);
  if (!isPid(b.pid)) return reply({ error: 'bad pid' }, 400);
  const who = await pidsOf(req, env, b.pid);
  // written to the profile asking, unless it is another account's: then to this account's first (wallet.js, pidsOf)
  if (!who.pid) return reply({ error: 'that profile is another account\'s' }, 403);
  b.pid = who.pid;
  if (b.op === 'run') return run(env, b, today, who);
  return reply({ error: 'bad op' }, 400);
}
