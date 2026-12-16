/* ===========================================================================
   SEASONS — the arithmetic, and the rollover.

   Shared by the API handler and by the cron trigger that closes the board
   whether or not anybody is playing. It lives here so there is exactly one
   copy of the rule about when a season ends; two would drift, and the day
   they drifted is the day a season closed twice or not at all.

   Deliberately free of any platform import: the caller hands in a store. That
   is what lets the tests drive it with a fake one, and it means this module
   has no opinion about where it is running.
   ========================================================================= */
export const STORE = 'voidrunner-leaderboard';
export const KEY = 'top';
export const RETRIES = 6;

/* A pause before retrying a lost compare-and-swap: random, and longer each
   time. Retrying at once means every writer that just lost re-reads the same
   version and collides again, round after round, until the retries run out;
   spreading them lets one land per gap. A read-then-write against D1 can take
   tens of ms from a far-off edge, so the gaps are sized to that: under a
   second in total even for a writer that loses every round, and nothing at
   all for one that never collides. */
export const backoff = attempt =>
  new Promise(r => setTimeout(r, Math.random() * 40 * (attempt + 1)));

/* A season runs from the 6th to the 6th, UTC, and is named for the month it
   opens in: '2026-09' opens 6 Sep and closes 6 Oct. The 6th rather than the
   1st is deliberate — a reset on the 1st lands on New Year's Day, and a board
   that turns over during the one week of the year everybody is playing is a
   board that throws away its best month. */
export const SEASON_DAY = 6;

/* THE BOARDS ARE CLOSED (7 Dec 2026). A run of 4,173,973,309 was flown, by
   MSR (photographed; the Worker never saw it: a score is capped at 1e9),
   fifty-five times the all-time record. The user: "this calls for a rework
   of progression and scoring ... close off the leaderboard for now".

   While this is set:
     · /api/leaderboard files no run on any board, season, all-time or
       daily: a run is answered 423 { closed }
     · the boards are not shown: /api/leaderboard answers { closed, top: [] },
       /api/boards a board with no rows, a placement with no boards, and a
       profile with no placements on them (boards.js)
     · the season does not turn over: the pointer holds where it is and no
       season is filed, so no podium is paid from a board nobody could play
     · everything else goes on: awards, the vigil, the archive of finished
       seasons, the PvP ladder, profiles and their looks
   Nothing is deleted. Set it to null to open the boards again, and decide
   then what the held season is worth: the first request after that walks
   the calendar forward, filing the held season from its board as it stands.
   BOARDS_OPEN in the environment opens them whatever this says (the tests;
   `npm run dev -- --var BOARDS_OPEN:1`). */
export const BOARDS_CLOSED = {
  since: '2026-12-07', why: 'Scoring and progression are being reworked.',
  /* The run that closed them, shown off on the closed leaderboard page
     (leaderboard.js, recordCard; LB_ART.record counts it up). It was never
     filed: no board holds more than `limit`. Its numbers are as the game
     showed them: TIME 2402:20 is `time` in seconds, and THE LEAK ×6 is loop
     5, counted from 0 as a run counts it. `was` is the all-time record it
     beat, as the boards stood when they closed. */
  record: {
    name: 'MSR', user: 'msr', title: { id: 'limit-breaker', n: 'LIMIT BREAKER' },
    score: 4173973309, wave: 221, kills: 11137431, time: 2402 * 60 + 20, sector: 'THE LEAK', loop: 5,
    limit: 1e9, was: 75365295
  }
};
export const boardsClosed = env => !!BOARDS_CLOSED && !(env && env.BOARDS_OPEN);
// what a closed board tells the page asking: since when, why, and the run that closed it
export const closedNote = () => ({ since: BOARDS_CLOSED.since, why: BOARDS_CLOSED.why, record: BOARDS_CLOSED.record || null });
export const META = 'meta';            // { current: '<season>' }
export const ARCHIVE = 'seasons';      // { list: { '<season>': { top3, closedAt } } }
export const seasonKey = id => 'season:' + id;
export const isSeason = v => typeof v === 'string' && /^\d{4}-\d{2}$/.test(v);

export function seasonOf(t = Date.now()) {
  const d = new Date(t);
  let y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (d.getUTCDate() < SEASON_DAY) { m -= 1; if (m < 0) { m = 11; y -= 1; } }
  return y + '-' + String(m + 1).padStart(2, '0');
}
export function seasonStart(id) {
  const [y, m] = id.split('-').map(Number);
  return Date.UTC(y, m - 1, SEASON_DAY);
}
export function seasonEnd(id) {
  const [y, m] = id.split('-').map(Number);
  return Date.UTC(y, m, SEASON_DAY);           // the 6th of the following month
}
export const seasonAfter = id => seasonOf(seasonEnd(id));

/* Files a finished season's top three. Only writes when that season has no
   record yet, so a second closer adds nothing and destroys nothing — which is
   what makes it safe for every request to attempt the close. */
export async function closeSeason(store, id) {
  for (let i = 0; i < RETRIES; i++) {
    const res = await store.getWithMetadata(ARCHIVE, { type: 'json', consistency: 'strong' })
      .catch(() => null);
    const list = (res && res.data && res.data.list) || {};
    if (list[id]) return;                              // already filed
    // a read that fails is thrown, never taken for an empty board: the archive is written once
    const board = await store.get(seasonKey(id), { type: 'json' });
    const top3 = ((board && board.entries) || []).slice(0, 3).map((e, i) => ({
      rank: i + 1, name: e.name, score: e.score, wave: e.wave, pid: e.pid || null
    }));
    list[id] = { top3, closedAt: Date.now() };
    const opts = res && res.etag ? { onlyIfMatch: res.etag } : { onlyIfNew: true };
    const wrote = await store.setJSON(ARCHIVE, { list }, opts)
      .catch(() => ({ modified: false }));
    if (wrote && wrote.modified) return;
  }
}

/* The season while the boards are closed (BOARDS_CLOSED): the pointer as it
   stands, with nothing closed, filed or moved. */
export async function heldSeason(store) {
  const res = await store.get(META, { type: 'json' }).catch(() => null);
  return res && isSeason(res.current) ? res.current : seasonOf();
}

/* The rollover. Lazy as a backstop: the Worker only runs while a request or
   the daily cron is in flight, so between those there is nobody to notice
   midnight on the 6th except the next caller. It walks forward one season at a time rather than jumping, so a
   month nobody played still gets closed and filed (empty) instead of being
   skipped — the archive stays a continuous record. */
export async function ensureSeason(store) {
  const now = seasonOf();
  for (let i = 0; i < 24; i++) {
    /* A read that fails is not "nothing there": taken for a first request it
       overwrote the pointer, and the season that had ended was never closed.
       Answer with the clock and write nothing; the next request tries again. */
    let res;
    try { res = await store.getWithMetadata(META, { type: 'json', consistency: 'strong' }); }
    catch (e) { console.error('season meta', e && e.message); return now; }
    if (!res || !res.data || !isSeason(res.data.current)) {
      // first request this store has ever seen: adopt today, close nothing
      await store.setJSON(META, { current: now, since: Date.now() }).catch(() => {});
      return now;
    }
    const cur = res.data.current;
    if (cur === now) return now;
    // a pointer ahead of the clock means somebody else's skew, not our cue
    if (seasonStart(cur) > seasonStart(now)) return now;
    try { await closeSeason(store, cur); }
    catch (e) { console.error('season close', e && e.message); return now; }   // not closed: not moved on either
    await store.setJSON(META, { current: seasonAfter(cur), since: Date.now() },
                        { onlyIfMatch: res.etag }).catch(() => ({ modified: false }));
    // whether that landed or another request got there first, re-read and see
  }
  return now;
}
