/* ===========================================================================
   PvP's Durable Objects (PVP-PLAN.md, Phase 5). SQLite-backed, so they run on
   the Free plan; both answer plain requests from the Worker, never the
   browser directly, so the account a request names is the session's.

     Match        one per match: who is in it and the referee (referee.js).
                  Its whole state is one stored document; an alarm looks at
                  it when nobody has reported for a while, and empties the
                  object once the verdict has been kept long enough.
     Matchmaker   one per queue (rules.js, QUEUES): the tickets waiting, the
                  pairing, and the queue's ratings, which only it writes, one
                  match at a time (records.js, applyRating). A ticket nobody
                  could be paired with for a while is found a bot (bots.js).

   The platform hands an object a new request while it waits on D1 or on
   another object, so each runs its changes one at a time itself (`one`):
   two reports at once can never each write over the other.
   ========================================================================= */
import { REF, cleanReport, newSide, take, decide, nextLook, recorded } from './referee.js';
import { recordMatch, applyRating, topOf, recordBot } from './records.js';
import { QUEUES, CASUAL, HIDDEN, lowerLeague } from './rules.js';
import { TOP_LEAGUE, tripChallenges, targetOf, challengeBegun, challengeEnded } from './challenge.js';
import { BOTS, botFor, botRating } from './bots.js';
import { nowNote, nowDrop, NOW_KEEP } from './now.js';
import { newId } from '../../src/auth.js';
const OWED_KEEP = 24 * 60 * 60 * 1000;   // the longest a decided match is kept for a write it still owes

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const post = (stub, path, body) =>
  stub.fetch('https://do/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

// an object's changes, one after another, whatever each waits on (the relay's too: broadcast.js)
export class Serial {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.chain = Promise.resolve(); }
  one(f) {
    const p = this.chain.then(f);
    this.chain = p.catch(() => {});
    return p;
  }
  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1);
    let b;
    try { b = await req.json(); } catch (e) { return reply({ error: 'bad json' }, 400); }
    if (!b || typeof b !== 'object') return reply({ error: 'bad json' }, 400);
    return this.one(() => this.handle(op, b, Date.now()));
  }
  alarm() { return this.one(() => this.look(Date.now())); }
}

/* --------------------------------- MATCH --------------------------------- */

/* What a side is told of the match: never the other side's account or
   fingerprints. With a rated verdict, once written, its own rating before
   and after (the result screen's). */
const view = (m, side) => Object.assign({
  ok: true, id: m.id, side, queue: m.queue,
  peer: m.sides[1 - side] ? { name: m.sides[1 - side].name, pilot: m.sides[1 - side].pilot } : null,
  verdict: m.verdict ? { v: m.verdict.v, winner: m.verdict.winner ?? null, score: m.verdict.score || null,
                         rating: (m.verdict.ratings && m.verdict.ratings[side]) || null } : null
}, m.air ? { air: true } : {});   // a dev asked to watch it: its host starts sending (onair.js; now.js)
const isCode = v => typeof v === 'string' && /^[A-Z0-9]{4}$/.test(v);

export class Match extends Serial {
  async handle(op, b, now) {
    let m = await this.ctx.storage.get('m');

    if (op === 'open') {
      if (m) return reply({ error: 'that match exists' }, 409);
      m = { v: 1, id: b.id, queue: b.queue, rated: !!b.rated, league: b.league || null, created: now, started: 0,
            sides: [newSide(b.acct, b.name, b.pilot, now)], mismatch: null, verdict: null, code: null, hidden: !!b.hidden };
      return this.save(m, now, view(m, 0));
    }
    /* A queued match, from its Matchmaker: both sides at once, so it starts
       now. Only the Matchmaker asks this (the Worker forwards a player's
       open, join, report and code, nothing else). */
    if (op === 'create') {
      if (m) return reply({ error: 'that match exists' }, 409);
      const [a, c] = b.sides || [];
      if (!a || !c) return reply({ error: 'two sides' }, 400);
      m = { v: 1, id: b.id, queue: b.queue, rated: !!b.rated, league: b.league || null, created: now, started: now,
            sides: [newSide(a.acct, a.name, a.pilot, now), newSide(c.acct, c.name, c.pilot, now)],
            mismatch: null, verdict: null, code: null, hidden: !!b.hidden };
      return this.save(m, now, { ok: true, id: m.id });
    }
    /* Practice put on air, to try the broadcast (watch.js, op practice): one
       player against a bot on their own machine, so one side, never
       refereed or recorded, on air from the start, and gone after NOW_KEEP.
       Only the Worker asks this, for an account it has let. */
    if (op === 'practice') {
      if (m) return reply({ error: 'that match exists' }, 409);
      m = { v: 1, id: b.id, queue: 'practice', rated: false, league: null, created: now, started: now,
            sides: [newSide(b.acct, b.name, b.pilot, now), null], mismatch: null, verdict: null, code: null,
            hidden: !!b.hidden, practice: true, air: true };
      return this.save(m, now, { ok: true, id: m.id });
    }
    if (!m || m.verdict && m.verdict.v === 'expired') return reply({ error: 'no such match' }, 404);
    /* A dev watching: its host is asked to start sending it (now.js; the
       host hears it in its next report's answer, onair.js). Only the Worker
       asks this, for a dev. */
    if (op === 'air') {
      if (!m.air) { m.air = true; await this.ctx.storage.put('m', m); }
      return reply({ ok: true, id: m.id, started: m.started || 0 });
    }
    const side = m.sides.findIndex(s => s && s.acct === b.acct);

    if (op === 'join') {
      if (side >= 0) return reply(view(m, side));            // asked twice: the same answer
      if (m.sides[1]) return reply({ error: 'that match is full' }, 409);
      if (m.verdict) return reply({ error: 'that match is over' }, 409);
      m.sides[1] = newSide(b.acct, b.name, b.pilot, now);
      m.hidden = m.hidden || !!b.hidden;    // a hidden pilot on either side (hidden.js)
      m.started = now;
      m.sides[0].seen = now;          // the host has been in its waiting room: its clock starts now
      return this.save(m, now, view(m, 1));
    }
    if (op === 'report') {
      if (side < 0) return reply({ error: 'not your match' }, 403);
      if (!m.sides[1]) return reply(view(m, side));          // nobody to play yet: nothing to referee
      const rep = cleanReport(b.report);
      if (!rep) return reply({ error: 'bad report' }, 400);
      if (!m.verdict) take(m, side, rep, now);
      return this.save(m, now, null, side);
    }
    /* Who the other side flies, for the Worker handing a hidden pilot's code
       to its opponent (hidden.js); and what this side flies, for the relay
       taking a broadcast only from the side flying a hidden pilot (watch.js).
       Only the Worker asks this. */
    if (op === 'peer') {
      if (side < 0) return reply({ error: 'not your match' }, 403);
      const other = m.sides[1 - side];
      return reply({ ok: true, side, pilot: m.sides[side].pilot, peerPilot: other ? other.pilot : null, air: !!m.air });
    }
    /* A queued match's room: the host opens one and leaves its code here,
       and the guest asks for it, so nobody types a code. */
    if (op === 'code') {
      if (side < 0) return reply({ error: 'not your match' }, 403);
      if (b.code !== undefined) {
        if (side !== 0) return reply({ error: 'only the host has a room' }, 403);
        if (!isCode(b.code)) return reply({ error: 'bad code' }, 400);
        m.code = b.code;
        await this.ctx.storage.put('m', m);
      }
      return reply({ ok: true, code: m.code || null, verdict: view(m, side).verdict });
    }
    return reply({ error: 'unknown op' }, 404);
  }

  // nobody has reported for a while: what does that come to
  async look(now) {
    const m = await this.ctx.storage.get('m');
    if (!m) return;
    /* Kept past REF.KEEP while anything is still owed (its record, its
       rating, a challenge's end), so a write that kept failing is tried
       again rather than thrown away with the match; for a day at most. */
    const v = m.verdict;
    const owed = v && ((recorded(v.v) && (!v.written || (m.rated && !v.rated))) || (m.hidden && !v.aired));
    const done = m.practice ? now >= m.created + NOW_KEEP
      : v && (v.v === 'expired' || (now >= v.at + REF.KEEP && (!owed || now >= v.at + OWED_KEEP)));
    if (done && owed) console.error('pvp owed, given up', m.id, JSON.stringify({ written: !!v.written, rated: !!v.rated, aired: !!v.aired }));
    if (done) {
      if (m.listed && !m.unlisted) await nowDrop(this.env.DB, m.id).catch(e => console.error('pvp now', m.id, e && e.message));
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.save(m, now);
  }

  /* The match, after whatever just changed: decided if it now is, written
     to D1 once, its ratings asked of its queue's Matchmaker once, stored,
     and looked at again when it next needs to be. A failed write or rating
     is tried again at the next look, fifteen seconds on. */
  async save(m, now, answer, side) {
    const d = m.practice ? null : decide(m, now);    // a practice has nobody to referee
    if (d) m.verdict = Object.assign({ at: now }, d);
    const v = m.verdict;
    // on now, for dev accounts to watch (now.js): from its start to its verdict
    if (m.started && !v && !m.listed) {
      m.listed = true;
      await nowNote(this.env.DB, m).catch(e => console.error('pvp now', m.id, e && e.message));
    }
    if (v && m.listed && !m.unlisted) {
      m.unlisted = true;
      await nowDrop(this.env.DB, m.id).catch(e => console.error('pvp now', m.id, e && e.message));
    }
    if (m.practice) {
      await this.ctx.storage.put('m', m);
      await this.ctx.storage.setAlarm(m.created + NOW_KEEP);
      return reply(answer || view(m, side));
    }
    /* A match with a hidden pilot in it is decided like any other, for the
       result screen, and written nowhere: no ladder, profile or history
       shows it to anyone (hidden.js). It counts as written, so nothing waits on it. */
    if (v && m.hidden) { v.written = true; v.rated = true; }
    /* And a hidden pilot's challenge, if this was its match, goes off air
       (challenge.js): once, whatever the verdict. A match played to its end
       also decides it, for whoever won. A failed write leaves it to the
       live flag's own limit (LIVE.MAX). */
    if (v && m.hidden && !v.aired) {
      const won = v.v === 'played' && m.sides[v.winner] ? m.sides[v.winner].acct : null;
      // aired once it is written: a failed write is tried again at the next look (challengeEnded is once a match)
      try { await challengeEnded(this.env.DB, m.id, now, won); v.aired = true; }
      catch (e) { console.error('pvp challenge end', m.id, e && e.message); }
    }
    if (v && recorded(v.v) && !v.written) {
      try { await recordMatch(this.env.DB, m, v); v.written = true; }
      catch (e) { console.error('pvp record', m.id, e && e.message); }
    }
    if (v && v.written && m.rated && !v.rated) {
      try {
        const mm = this.env.MATCHMAKER;
        const r = await post(mm.get(mm.idFromName(m.queue)), 'rate', { id: m.id });
        if (r.ok) {
          v.rated = true;
          const d = await r.json().catch(() => null);
          if (d && Array.isArray(d.ratings) && d.ratings.length === 2) v.ratings = d.ratings;
        } else console.error('pvp rating', m.id, r.status);
      } catch (e) { console.error('pvp rating', m.id, e && e.message); }
    }
    await this.ctx.storage.put('m', m);
    const owed = v && ((recorded(v.v) && (!v.written || (m.rated && !v.rated))) || (m.hidden && !v.aired));
    await this.ctx.storage.setAlarm(v && v.v === 'expired' ? now + 1000 : owed ? now + 15000 : nextLook(m, now));
    return reply(answer || view(m, side));
  }
}

/* ------------------------------ MATCHMAKER ------------------------------- */

export const MM = {
  STALE: 12 * 1000,      // a ticket nobody has polled for this long has gone: dropped
  KEEP: 30 * 1000,       // a match found is held this long for its players to collect
  TICK: 2000,            // the alarm's beat while anybody waits
  REGION: 300,           // a pairing across continents costs this much rating apart
  LEAGUE: 400,           // and one across leagues (ranked), this much
  WINDOW: {              // how far apart a pairing may be: from, more each second waited, at most
    ranked: [100, 8, 1500],
    casual: [200, 15, 3000]
  }
};

const cost = (queue, t, u) => Math.abs(t.rating - u.rating) + (t.region !== u.region ? MM.REGION : 0)
  + (QUEUES[queue].leagues && t.league !== u.league ? MM.LEAGUE : 0);
const windowOf = (queue, waited) => {
  const [from, per, most] = MM.WINDOW[queue];
  return Math.min(most, from + per * waited / 1000);
};
/* What a player polling is told: still waiting (with a bot to fly
   meanwhile, once it has one: bots.js), or the match found (held for KEEP
   once first collected). */
function status(t, now, tab) {
  if (!t) return { state: 'none' };
  if (tab && t.tab && t.tab !== tab) return { state: 'elsewhere' };    // the account searches from another tab now
  if (!t.match) return t.bot ? { state: 'waiting', waited: now - t.since, bot: t.bot } : { state: 'waiting', waited: now - t.since };
  if (!t.got) t.got = now;
  return { state: 'matched', match: t.match };
}

/* A queue. Its tickets are the Worker's (pvp/src/queue.js): who, flying
   what, the rating and league they are matched on, the region. The oldest
   ticket is paired first, with whoever is nearest within how long it has
   waited (cost, windowOf), never across brackets (rules.js, bracketOf),
   never with itself. A pair is given a Match (above), the older ticket
   hosts, and each player finds it at their next poll.

   Bots (bots.js) come after all of that, never before it: a ticket still
   unpaired once the real players have been, that has waited BOTS.after
   (or BOTS.again since its last bot), is given one to fly while it waits.
   It stays in the queue, as pairable as ever: a real player who can be
   paired with it is, bot or no bot. In ranked a bot match is rated (the
   `bot` op, below): the queue keeps each one its player's page has started
   (q.bots) until it is over, walked out of, gone quiet or let go for a real
   opponent, apart from the tickets, so a ticket dropped meanwhile loses
   nothing. */
export class Matchmaker extends Serial {
  async handle(op, b, now) {
    if (op === 'rate') {
      const r = await applyRating(this.env.DB, b.id);
      // somebody in VOID after it: an armed challenge goes out now if anybody has held it a day (challenge.js); the rating stands either way
      if (r.moved && r.ratings.some(x => x.league === TOP_LEAGUE))
        await tripChallenges(this.env.DB).catch(e => console.error('pvp challenge', e && e.message));
      return reply(r, r.ok ? 200 : 404);
    }
    if (!Object.prototype.hasOwnProperty.call(QUEUES, b.queue)) return reply({ error: 'unknown queue' }, 400);
    const q = (await this.ctx.storage.get('q')) || { queue: b.queue, tickets: [] };
    q.bots = q.bots || [];
    this.sweep(q, now);
    await this.expire(q, now);
    let t = q.tickets.find(x => x.acct === b.acct);

    if (op === 'bot') {
      if (t && !(b.tab && t.tab && t.tab !== b.tab)) t.seen = now;      // its page, still there
      const [code, body] = await this.botOp(q, t, b, now);
      await this.store(q, now);
      return reply(body, code);
    }
    if (op === 'join') {
      // a match found and not yet collected stays found; anything else starts again
      if (!(t && t.match && !t.got)) {
        if (t) q.tickets.splice(q.tickets.indexOf(t), 1);
        t = Object.assign({}, b.ticket, { acct: b.acct, tab: b.tab || null, since: now, seen: now, match: null, at: 0, got: 0,
                                          bot: null, botAt: now + BOTS.after[b.queue] });
        q.tickets.push(t);
      } else t.tab = b.tab || t.tab;
    } else if (op === 'poll') {
      if (t && !(b.tab && t.tab && t.tab !== b.tab)) {
        t.seen = now;
        // its player is done with its bot: another only after a while more with nobody
        if (t.bot && b.botOver === t.bot.id) { t.bot = null; t.botAt = now + BOTS.again; }
      }
    } else if (op === 'leave') {
      // only the tab holding the ticket gives it up
      if (t && !t.match && !(b.tab && t.tab && t.tab !== b.tab)) { q.tickets.splice(q.tickets.indexOf(t), 1); t = null; }
      await this.store(q, now);
      return reply(t ? status(t, now, b.tab) : { state: 'left' });
    } else {
      return reply({ error: 'unknown op' }, 404);
    }
    await this.pair(q, now);
    const out = status(t, now, b.tab);
    await this.store(q, now);
    return reply(out);
  }

  // the beat: gone tickets dropped, bot matches gone quiet lost, and anyone who can be paired now is
  async look(now) {
    const q = await this.ctx.storage.get('q');
    if (!q) return;
    q.bots = q.bots || [];
    this.sweep(q, now);
    await this.expire(q, now);
    await this.pair(q, now);
    await this.store(q, now);
  }

  /* A bot match (bots.js), from its player's page. `start`: the bot this
     ticket was handed, from this tab; in a rated queue it is kept from now
     on, with the rating it is played against. Then `over`, with the score
     ([the player's, the bot's], best of three), no sooner than BOTS.least
     after the start; or `quit`, a loss. Each is rated once, and a ticket
     dropped meanwhile changes nothing. */
  async botOp(q, t, b, now) {
    if (b.as === 'start') {
      if (!t || (b.tab && t.tab && t.tab !== b.tab) || !t.bot || t.bot.id !== b.id) return [404, { error: 'no such bot' }];
      if (!QUEUES[q.queue].rated) return [200, { ok: true, rated: false }];
      if (!q.bots.some(x => x.id === b.id))
        q.bots.push({ id: t.bot.id, acct: t.acct, name: t.bot.name, pilot: t.bot.pilot, mine: t.pilot, league: t.league,
                      rating: botRating(t.rating), rd: BOTS.rd, at: now, queue: q.queue });
      return [200, { ok: true, rated: true }];
    }
    const x = q.bots.find(y => y.id === b.id && y.acct === b.acct);
    if (!x) return [404, { error: 'no such bot match' }];
    let how;
    if (b.as === 'quit') how = { won: false, score: null, v: 'forfeit', reason: 'quit' };
    else {
      if (now - x.at < BOTS.least) return [409, { error: 'too soon' }];
      const sc = b.score;
      if (!(Array.isArray(sc) && sc.length === 2 && sc.every(n => Number.isInteger(n) && n >= 0) && Math.max(...sc) === 2 && Math.min(...sc) <= 1))
        return [400, { error: 'bad score' }];
      how = { won: sc[0] === 2, score: sc, v: 'played', reason: 'bot' };
    }
    return this.botKept(q, x, how, now, t);
  }
  // a bot match's end, written and rated (records.js); a write that fails keeps it, to be asked again
  async botKept(q, x, how, now, t) {
    let r;
    try { r = await recordBot(this.env.DB, x, how, now, BOTS.ceiling); }
    catch (e) { console.error('pvp bot record', x.id, e && e.message); return [503, { error: 'not written: try again' }]; }
    q.bots.splice(q.bots.indexOf(x), 1);
    if (t && t.bot && t.bot.id === x.id) { t.bot = null; t.botAt = now + BOTS.again; }
    return [200, { ok: true, rated: true, rating: r }];
  }
  // started bot matches that have said nothing of their end for BOTS.expire: losses
  async expire(q, now) {
    for (const x of q.bots.filter(y => now - y.at > BOTS.expire))
      await this.botKept(q, x, { won: false, score: null, v: 'forfeit', reason: 'quiet' }, now, q.tickets.find(t => t.acct === x.acct));
  }

  sweep(q, now) {
    q.tickets = q.tickets.filter(t => (t.match ? now - (t.got || t.at) <= MM.KEEP : now - t.seen <= MM.STALE));
  }

  async store(q, now) {
    await this.ctx.storage.put('q', q);
    const bots = q.bots || [];
    if (q.tickets.length) await this.ctx.storage.setAlarm(now + MM.TICK);
    else if (bots.length) await this.ctx.storage.setAlarm(Math.min(...bots.map(x => x.at)) + BOTS.expire + 1000);
    else await this.ctx.storage.deleteAlarm();
  }

  async pair(q, now) {
    const queue = q.queue, open = q.tickets.filter(t => !t.match).sort((a, b) => a.since - b.since);
    const taken = new Set(), pairs = [];
    /* A hidden pilot's ticket (hidden.js) is paired with the season's #1 and
       nobody else, before anybody else is paired: never across any window,
       never with another hidden one. Once it has sent its challenge
       (challenge.js) it waits for the account it sent it to instead, #1 by
       then or not; and if that cannot be read, for nobody this beat. */
    const hiddenT = open.filter(t => t.hidden);
    let sent = null;                                        // the account its challenge went to: their match is the story fight
    if (hiddenT.length) {
      const t = hiddenT[0];
      let top = null;
      try { sent = await targetOf(this.env.DB, t.pilot); top = sent || (await topOf(this.env.DB, queue)); } catch (e) {}
      const one = top && open.find(u => !u.hidden && u.acct === top);
      if (one && one.acct !== t.acct) { taken.add(t); taken.add(one); pairs.push([t, one]); }
      for (const h of hiddenT) taken.add(h);              // the rest wait, and nobody else is theirs
    }
    for (const t of open) {
      if (taken.has(t)) continue;
      const room = windowOf(queue, now - t.since);
      let best = null, bestCost = Infinity;
      for (const u of open) {
        if (u === t || taken.has(u) || u.acct === t.acct || u.bracket !== t.bracket) continue;
        const c = cost(queue, t, u);
        if (c <= room && c < bestCost) { best = u; bestCost = c; }
      }
      if (best) { taken.add(t); taken.add(best); pairs.push([t, best]); }
    }
    for (const [t, u] of pairs) {
      const def = QUEUES[queue], hidden = !!(t.hidden || u.hidden);
      // a hidden pilot's match: its own rules, unrated (rules.js, HIDDEN)
      const rule = hidden ? HIDDEN : def.leagues ? lowerLeague(t.league, u.league) : CASUAL;
      const id = newId();
      const res = await post(this.env.MATCH.get(this.env.MATCH.idFromName(id)), 'create', {
        id, queue, rated: def.rated && !hidden, league: def.leagues ? rule.id : null, hidden,
        sides: [t, u].map(x => ({ acct: x.acct, name: x.name, pilot: x.pilot }))
      }).catch(e => { console.error('pvp match create', e && e.message); return null; });
      if (!res || !res.ok) continue;      // both wait on, and are tried again at the next beat
      // a bot match either was playing is let go, unrated: a real opponent comes first
      if (q.bots) q.bots = q.bots.filter(x => x.acct !== t.acct && x.acct !== u.acct);
      // a hidden pilot's match with the one its challenge went to: that challenge is on air (challenge.js)
      if (hidden) {
        const [h, o] = t.hidden ? [t, u] : [u, t];
        await challengeBegun(this.env.DB, h.pilot, o.acct, id, now).catch(e => console.error('pvp challenge on', id, e && e.message));
      }
      // the match as each player is told it: the rules it flies, and both sides, never an account
      const sides = [t, u].map(x => ({ name: x.name, pilot: x.pilot, awake: !!x.awake, ups: x.ups || [] }));
      const league = { id: rule.id, n: rule.n, bestOf: rule.bestOf, pilots: rule.pilots, awake: rule.awake };
      // with the one its challenge went to, a hidden pilot's match is the story fight (its kit's script: pvp/site/js/rounds.js)
      const story = hidden && !!sent && (t.acct === sent || u.acct === sent);
      for (const [side, x] of [[0, t], [1, u]]) {
        x.match = Object.assign({ id, side, role: side ? 'guest' : 'host', queue, rated: def.rated && !hidden, league, bestOf: rule.bestOf, sides },
                                story ? { story: true } : {});
        x.at = now;
        x.bot = null;
      }
    }
    // only now, with every real pairing made: a bot for whoever has waited long enough with nobody (bots.js)
    for (const t of open) {
      if (t.match || taken.has(t) || t.hidden || t.bot) continue;
      if (now >= (t.botAt || t.since + BOTS.after[queue])) t.bot = botFor(t);
    }
  }
}
