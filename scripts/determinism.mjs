#!/usr/bin/env node
/* VOIDRUNNER — the determinism test (Phase 1 of the lockstep co-op rework).

   Lockstep co-op runs the same game on two machines and sends only inputs, so
   the same seed, the same inputs and the same run settings must give the same
   game, step for step, whatever else differs. This plays each scenario twice
   and compares a fingerprint of the game state every second of game time:

     run A   never drawn, every graphics effect off, the devices idle
     run B   drawn every few steps (to a stub canvas) with every effect on,
             at another window size, while the keyboard, mouse, autofire and
             the save's own flags are scrambled every step

   Both are fed the same seed, the same view (runViewNext), the same run
   settings (taken from the same save) and the same inputs, written straight
   into the input record by a bot. Anything the game reads that it should not
   (Math.random, the camera, the window, the devices, the drawing, the live
   save) makes B part from A, and the test names the second it happened.

     run C   a second copy of the game, loaded on its own, takes over a
             snapshot of run A a third of the way in (RUN SNAPSHOTS: what
             lockstep's safety net sends) and plays the rest as run B does

   C must match A from the snapshot on, and nothing in the snapshot may be
   something that cannot travel. If C parts, the snapshot left out something
   the run needs: --restore name prints the first field that differs. With
   Node's --expose-internals (npm test), the snapshot's reading of the
   game's own text is also held to a real parse.

   No browser and no dependencies: the game's script is loaded into a bare
   context where the canvas, audio, storage and network are stubs.

     node scripts/determinism.mjs [path/to/index.html] [--quick] [--only name,name] [--restore name]
                                  [--outside path/to/module.js] [--up path/to/rooms.js]
                                  [--away path/to/rooms-apart.js]

   --outside flies the 'outside' scenario with that module (OUTSIDE PILOTS)
   in place of the tests' stand-in, so a pilot kept out of this repo can be
   held to the same rules from wherever it is kept. --up does the same for
   the 'up' scenario's rooms (THE WAY UP): the tests' stand-in, or a module
   kept out of this repo; --away for the 'apart' scenario's rooms apart.

   Exits 1 if any scenario's runs differ, or if a different seed fails to. */
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { loadGame, canvasCalls, gameScript } from './lib/game-vm.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const QUICK = args.includes('--quick');
const ONLY = (() => { const i = args.indexOf('--only'); return i >= 0 ? new Set(args[i + 1].split(',')) : null; })();
const IDX = args.find(a => a.endsWith('.html')) || path.join(here, '..', 'index.html');
// the module the 'outside' scenario flies: the tests' stand-in, unless one is named
const OUTSIDE_FILE = (() => { const i = args.indexOf('--outside'); return i >= 0 ? path.resolve(args[i + 1]) : path.join(here, 'fixtures', 'outside-pilot.js'); })();

// and the rooms the 'up' scenario climbs through (THE WAY UP)
const UP_FILE = (() => { const i = args.indexOf('--up'); return i >= 0 ? path.resolve(args[i + 1]) : path.join(here, 'fixtures', 'up-rooms.js'); })();
// and the rooms apart the 'apart' scenario goes into, one a sector (THE WAY UP: ROOMS APART)
const AWAY_FILE = (() => { const i = args.indexOf('--away'); return i >= 0 ? path.resolve(args[i + 1]) : path.join(here, 'fixtures', 'up-apart.js'); })();

/* ------------------------------ load the game ------------------------------ */
const g = loadGame(IDX, { w: 1280, h: 720 });
const { win, ctx, loadMs } = g;

/* --------------------- the harness, inside the game's scope --------------------- */
const HARNESS = `(() => {
  pageDead = true;
  const STEP = 1 / 60;
  Save.profile.gfxSeen = GFX_VER;
  if (typeof RUSH_PEAK !== 'undefined') Save.profile.rushBest = RUSH_PEAK;   // THE VAGRANT unlocked
  Save.profile.stitches = true;                                              // and STITCHES freed
  const SAVE0 = JSON.stringify(Save.profile), FX0 = JSON.stringify(FXO);
  const restore = () => { const o = JSON.parse(SAVE0); for (const k of Object.keys(Save.profile)) delete Save.profile[k]; Object.assign(Save.profile, o); Codex.load(); };   // the codex too: runs write sightings into it
  const r = v => typeof v === 'number' ? (Number.isFinite(v) ? +v.toPrecision(12) : String(v)) : (v === undefined ? null : v);
  const pk = (o, ks) => ks.map(k => r(o[k]));
  // what the game is, at a moment: everything a desync would show up in
  function fingerprint() {
    return JSON.stringify([simRngState, simTick, wave, r(elapsed), r(credits), state,
      pk(P, ['x', 'y', 'vx', 'vy', 'hp', 'maxHp', 'level', 'xp', 'dmg', 'fireRate', 'dashCh', 'ang', 'suT', 'roninT', 'ventT', 'roninBroken', 'imT', 'imGraze']),
      // IMAGO's Z: its bombs, where they are and how long they have
      (P.imSpots || []).map(b => pk(b, ['x', 'y', 't'])),
      // and its C: the gun worn, the armory open, and its shots in the air
      [P.imArm || '', P.imArmMenu ? 1 : 0, (P.imArmShots || []).map(s => [s.id, ...pk(s, ['x', 'y', 't'])])],
      // and its V: what it has grown, its PROGRESS, and its growths' shots
      [P.imEvo ? [P.imEvo.n, P.imEvo.lvl, r(P.imEvo.p), r(P.imEvo.molt)] : null, (P.imEvoShots || []).map(s => [s.i, ...pk(s, ['x', 'y', 't'])])],
      // RONIN's V: the vow's clock, its grave, SKY CLEAR
      [P.roninVow ? r(P.roninVow.t) : null, P.roninGrave ? r(P.roninGrave.hp) : null, P.roninSkyClear ? P.roninSkyClear.stage + P.roninSkyClear.i : null],
      // KHEPRI: THE FUSION: its heat, the chain, the sun, the moves' clocks, the brood, the swallow
      P.kh ? [r(P.kh.heat), r(P.kh.len), P.kh.sun.held ? 1 : 0, pk(P.kh.sun, ['x', 'y', 'vx', 'vy', 'm', 'gone', 'free']),
        pk(P.kh, ['z', 'x', 'c', 'fuseT', 'reborn', 'swallowed', 'burnt']), P.kh.brood.map(b => pk(b, ['x', 'y', 't'])),
        P.kh.sw ? [r(P.kh.sw.t), P.kh.sw.killed, P.kh.sw.spared] : null] : null,
      enemies.filter(e => !e.dead).map(e => [e.type, e.boss || '', ...pk(e, ['x', 'y', 'hp', 'atk', 'atkT', 'cd', 'state', 'ang', 'id'])]),
      bullets.map(b => pk(b, ['x', 'y', 'vx', 'vy'])), ebullets.map(b => pk(b, ['x', 'y', 'vx', 'vy'])),
      gems.map(g => pk(g, ['x', 'y', 'v'])), drops.map(d => [d.kind, ...pk(d, ['x', 'y'])]),
      hazards.map(h => [h.kind, ...pk(h, ['x', 'y', 'r'])]), Object.entries(P.up || {}).sort(),
      RUN_FLAGS.map(k => r(RUN[k])),
      assist ? (assist.saved ? 2 : 1) : 0,   // FIRST FLIGHT: helped, its save spent, or on its own
      // an outside pilot's own state, on the pilot and the run's share (OUTSIDE PILOTS)
      P.ox || null, outsideWorld,
      // ONE POINT OH: the fight's record, phase and front, and the old door
      typeof opo !== 'undefined' && opo ? [opo.stage, opo.ph, r(opo.pos), opo.cells.map(c => c < 0.5 ? 0 : 1).join(''),
        opo.panes.length, opo.sweeps.length, opo.restores.length, Object.keys(P.up).length] : null,
      typeof opoDoor !== 'undefined' && opoDoor ? pk(opoDoor, ['x', 'y', 'in']) : null,
      // and what is coming for the run (FROM ABOVE): its stream, its clock, its marks
      [aboveRng, r(aboveNext), aboveMarks.map(m => pk(m, ['x', 'y', 't', 'after', 'k', 'took']))],
      // and the way up (THE WAY UP): open, which room, the light, the lift, the module's share of the run
      typeof upIdx !== 'undefined' ? [upOpen, upIdx, upBeen, upRng, r(upLiftT), upLight ? pk(upLight, ['x', 'y', 't', 'hold', 'out', 'next']) : null, upWorld] : null,
      // and the rooms apart: which, and the boss owed
      typeof upAt !== 'undefined' ? [upAt, r(upBossT), hitStop > 0 ? r(hitStop) : 0] : null]);
  }
  const fnv = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const near = (list, f) => { let b = null, bd = Infinity; for (const o of list) { if (f && !f(o)) continue; const d = (o.x - P.x) ** 2 + (o.y - P.y) ** 2; if (d < bd) { bd = d; b = o; } } return [b, bd]; };
  let run = null;
  /* An outside pilot's hooks, each counted as it is called: kept here, out of
     the run, so counting cannot change it. */
  let oxCalls = {};
  function oxWrap(id) {
    const h = OUTSIDE.by.get(id);
    if (!h || h.__counted) return;
    for (const name of Object.keys(h)) { const f = h[name]; h[name] = (...a) => { oxCalls[name] = (oxCalls[name] || 0) + 1; return f(...a); }; }
    Object.defineProperty(h, '__counted', { value: true });
  }
  // a player, written straight into the input record
  function bot(rec) {
    const k = run.k;
    let ix = 0, iy = 0;
    const [g, gd] = near(gems.concat(drops));
    if (g && gd < 900 * 900) { ix = g.x > P.x + 6 ? 1 : g.x < P.x - 6 ? -1 : 0; iy = g.y > P.y + 6 ? 1 : g.y < P.y - 6 ? -1 : 0; }
    else { const d = Math.floor(k / 80) % 4; ix = [0, 1, 0, -1][d]; iy = [-1, 0, 1, 0][d]; }
    // a portal room (o.gates): on through the ordinary gate, never anything else standing in the room
    if (run.o.gates && awaitingPortal && portals.length) {
      const p = portals.find(q => q.kind === 'normal') || portals[0];
      ix = p.x > P.x + 6 ? 1 : p.x < P.x - 6 ? -1 : 0; iy = p.y > P.y + 6 ? 1 : p.y < P.y - 6 ? -1 : 0;
    }
    // the way up (o.climb): into the light, whenever one stands
    if (run.o.climb && typeof upLight !== 'undefined' && upLight && upLight.out < 0) {
      ix = upLight.x > P.x + 6 ? 1 : upLight.x < P.x - 6 ? -1 : 0; iy = upLight.y > P.y + 6 ? 1 : upLight.y < P.y - 6 ? -1 : 0;
    }
    rec.mx = ix; rec.my = iy;
    const [e] = near(enemies, o => !o.dead && !o.hacked);
    if (e) { rec.ax = e.x; rec.ay = e.y; } else { const a = k * 0.03; rec.ax = P.x + Math.cos(a) * 200; rec.ay = P.y + Math.sin(a) * 150; }
    rec.trig = true; rec.lmb = true; rec.auto = k % 600 > 300; rec.dash = k % 97 === 0 && !(run.o.climb && typeof upLight !== 'undefined' && upLight);   // the light is stood in, not dashed through
    rec.touch = false; rec.taim = null; rec.local = false;
    const press = [];
    if (run.o.kit) {
      if (k % 900 === 60) {
        if (P.charId === 'hacker') { P.suRoot = SU_MAX; press.push('f'); }
        else if (P.charId === 'ember') { P.vent = VENT_MAX; press.push('f'); }
        else if (P.charId === 'melee' && !(P.roninT > 0)) roninFire(false);
        else if (P.charId === 'runner') { P.imGraze = IM_MAX; press.push('f'); }   // IMAGO
      }
      // STITCHES: a new shape every two and a half seconds, and now and then one back
      if (P.charId === 'stitches' && k % 150 === 70) press.push(k % 1050 === 70 ? 'r' : 'e');
      // RONIN's V: low enough for it to light (the cycle of presses below then takes it), and now and
      // then a grave one blow from breaking
      if (P.charId === 'melee' && P.roninT > 0 && k % 900 === 300) P.hp = Math.min(P.hp, P.maxHp * 0.25);
      if (P.charId === 'melee' && P.roninGrave && k % 1800 === 700) P.roninGrave.hp = 1;
      if (P.kh && k % 75 === 40) P.kh.heat = KH.HEAT_MAX;   // KHEPRI: hot enough for whichever move comes round
      if (k % 75 === 40) press.push(['z', 'x', 'c', 'v'][Math.floor(k / 75) % 4]);
      if (P.charId === 'melee' && k % 23 === 0) press.push('f');
      if (P.charId === 'melee' && k % 61 === 0) press.push('parry');
      // IMAGO's armory, open: wear what the aim is on and get on, as a player would (not five seconds of ARM_SLOW in ten)
      if (P.imArmMenu && P.imArmMenu.t > 0.25 && k % 30 === 0 && !press.includes('c')) press.push('c');
    }
    if (k % 400 === 200) press.push('q');
    /* An outside pilot (OUTSIDE PILOTS): every key its kit is played, pressed
       in a cycle that gets round them all, and one held now and then for a
       while, pressed as it goes down, the cursor moving as it is held. */
    rec.held = '';
    if (P.kh && k % 300 < 70) rec.held = 'R';   // KHEPRI: the chain reeled in now and then
    if (P.outside) {
      const K = OUTSIDE_KEYS, hk = K[Math.floor(k / 240) % K.length];
      if (k % 37 === 5) press.push(K[Math.floor(k / 37) % K.length]);
      if (k % 151 === 9) press.push('parry');
      if (k % 240 === 0) press.push(hk);
      if (k % 240 < 70) { rec.held = hk; const a = k * 0.09; rec.ax = P.x + Math.cos(a) * 180; rec.ay = P.y + Math.sin(a * 1.7) * 140; }
    }
    rec.press = press;
  }
  // run B's noise: everything the game must not hear
  globalThis.FLAGS_JUNK_LIST = ['hardened', 'keeperDone', 'rootDone', 'altPath', 'deepFracture', 'malware', 'planetarium', 'amalgamDone', 'tribunalDone', 'metFounder', 'keyEver', 'devTalkDue', 'trueEnd', 'otherKills', 'unwrittenDeaths', 'clears', 'campVisits'];
  const FLAGS_JUNK = ['hardened', 'keeperDone', 'rootDone', 'altPath', 'deepFracture', 'malware', 'planetarium', 'amalgamDone', 'tribunalDone', 'metFounder', 'keyEver', 'devTalkDue', 'trueEnd'];
  function junk(b) {
    if (b.devices) {
      for (const key of ['w', 'a', 's', 'd', ' ', 'shift', 'j', 'z', 'x', 'c', 'v', 'f', 'q', 'e', '1', '2', '3', '4']) keys[key] = rnd() < 0.5;
      mouse.down = rnd() < 0.5; mouse.x = rnd(W); mouse.y = rnd(H); autoFire = rnd() < 0.5;
      // and the cursor's world point, which only the drawing may read (CLEAR SKY aimed at it once)
      mouse.wx = rnd(4000) - 2000; mouse.wy = rnd(4000) - 2000;
    }
    if (!b.save) return;
    const only = globalThis.__junkOnly;
    for (const f of FLAGS_JUNK) if (!only || only === f) Save.profile[f] = rnd() < 0.5;
    for (const [f, n] of [['otherKills', 9], ['unwrittenDeaths', 9], ['clears', 9], ['campVisits', 5]]) if (!only || only === f) Save.profile[f] = rndi(n);
  }
  function start(o) {
    oxCalls = {};                 // from the very start: a new pilot's init counts
    restore();
    const fx = JSON.parse(FX0);
    for (const k of Object.keys(fx)) fx[k] = o.b && o.b.fx ? 1 : 0;
    Object.assign(FXO, fx);
    for (const k of Object.keys(keys)) keys[k] = false;
    mouse.down = false; autoFire = false;
    applyChar(CHARS.findIndex(c => c.id === o.char));
    runSeedNext = o.seed; runViewNext = o.view; resetGame(); state = 'play';
    if (o.starter) { runSeedNext = o.seed; runViewNext = o.view; o.starter(); if (state !== 'play' && state !== 'dead') state = 'play'; }
    if (o.kit) P.awake = 1;
    P.maxHp = P.hp = 60000; P.dmg *= 3;
    inputSource = bot;
    if (o.from) snapRead(JSON.parse(o.from));     // run C: the run so far is another copy's, taken over here
    run = { o, k: o.fromK || 0, prints: [], bosses: new Set(), maxWave: 0, drawErrors: 0, firstDrawError: null,
            vow: { vows: 0, skyClears: 0, broken: 0 }, was: [false, false, 0],
            opo: { lines: [], door: false, phases: [], done: false }, opoLast: null, up: { max: -1, was: -1, down: false },
            apart: { seen: [], was: -1, down: 0 }, specs: new Set() };
  }
  function play(o) {
    start(o);
    for (; run.k < o.steps; run.k++) {
      if (o.snapAt === run.k) { const s = snapWrite(); run.snap = JSON.stringify(s); run.snapBad = s.badAt; }
      if (state === 'pause') state = 'play';
      if (state === 'levelup') { uiArm = 0; handleKey('1'); }
      else if (state === 'shop' && o.shops) { uiArm = 0; ui('shopOut'); }   // o.shops: out of the shop the way a player leaves, so the portal room comes
      // o.zodiac: THE PLANETARIUM read the way a player reads it, retrograde one time in three, then left
      else if (state === 'planet' && o.zodiac) {
        uiArm = 0;
        const r = P.zRead;
        if (r && !r.done && r.offers.length) { if (run.k % 3 === 0 && !r.retro) ui('retro'); else ui('read', run.k % r.offers.length); }
        else ui('planetOut');
      }
      else if (state !== 'play' && state !== 'dead') state = 'play';
      if (o.b && o.b.junk) junk(o.b);
      /* the rooms apart (o.apart): into one at the start of every sector, in turn (the sector's
         place in the run says which, so a copy that takes the run over goes on the same) */
      if (o.apart && typeof upAt !== 'undefined' && upAt < 0 && !bossAlive && upLiftT < 0 && state === 'play' && wave >= 1 && wave % 5 !== 0 && UP_AWAY.length) {
        const r = UP_AWAY[Math.floor((wave - 1) / 5) % UP_AWAY.length];
        upAway(r.mod, r.apart);
      }
      update(STEP);
      if (o.b && o.b.draw && run.k % 5 === 0) { try { render(); } catch (err) { run.drawErrors++; if (!run.firstDrawError) run.firstDrawError = String(err && err.stack || err).split('\\n').slice(0, 3).join(' | '); } }
      run.maxWave = Math.max(run.maxWave, wave);
      // RONIN's V, counted as it happens: the vow taken, SKY CLEAR played, a grave broken
      if (typeof vowOn === 'function') {
        const w = run.was, v = !!P.roninVow, s = !!P.roninSkyClear, br = P.roninBroken || 0;
        if (v && !w[0]) run.vow.vows++;
        if (s && !w[1]) run.vow.skyClears++;
        if (br > w[2]) run.vow.broken++;
        run.was = [v, s, br];
      }
      for (const e of enemies) if (e.boss) run.bosses.add(e.boss);
      for (const e of enemies) if (e.spec) run.specs.add(e.id);   // LONG RUNS: every specialist met
      // ONE POINT OH, counted as it happens: his lines, the door, the fight's phases, and out
      if (typeof opo !== 'undefined') {
        if (opoLine && opoLine !== run.opoLast) { run.opo.lines.push(opoLine.kind); run.opoLast = opoLine; }
        if (opoDoor) run.opo.door = true;
        if (opo && opo.stage === 'fight' && !run.opo.phases.includes(opo.ph)) run.opo.phases.push(opo.ph);
        if (RUN.opoDone) run.opo.done = true;
      }
      if (typeof upIdx !== 'undefined') { run.up.max = Math.max(run.up.max, upIdx); if (run.up.was >= 0 && upIdx < 0) run.up.down = true; run.up.was = upIdx; }
      if (typeof upAt !== 'undefined') {
        if (upAt >= 0 && !run.apart.seen.includes(upAt)) run.apart.seen.push(upAt);
        if (run.apart.was >= 0 && upAt < 0) run.apart.down++;
        run.apart.was = upAt;
      }
      if ((run.k + 1) % 60 === 0) run.prints.push(globalThis.__raw ? fingerprint() : fnv(fingerprint()));
    }
    inputSource = inputSample;
    return { prints: run.prints, bosses: [...run.bosses], specs: run.specs.size, maxWave: run.maxWave, level: P.level, drawErrors: run.drawErrors, firstDrawError: run.firstDrawError,
             snap: run.snap, snapBad: run.snapBad, vow: run.vow, opo: run.opo, up: run.up, apart: run.apart, upErrs: typeof UP !== 'undefined' ? Object.keys(UP.errs).join(',') : '', outsideErrs: Object.keys(OUTSIDE.errs).join(','),
             oxCalls: JSON.stringify(oxCalls), oxHooks: P.outside ? Object.keys(OUTSIDE.by.get(P.charId) || {}).join(',') : '',
             zMags: P.zs ? Object.values(P.zs).reduce((a, b) => a + b, 0) : 0 };
  }
  globalThis.__det = { play, oxWrap };
})();`;
vm.runInContext(HARNESS, ctx, { filename: 'determinism-harness' });
/* An outside pilot (OUTSIDE PILOTS): the tests' stand-in, or the module named
   by --outside, run the way the loader runs a module from the vault, in every
   copy of the game, with its hooks counted. */
const OUTSIDE_ID = 'x0';
const OUTSIDE_TEXT = fs.readFileSync(OUTSIDE_FILE, 'utf8');
const outsideIn = c => {
  vm.runInContext('Outside.run(' + JSON.stringify(OUTSIDE_ID) + ', ' + JSON.stringify(OUTSIDE_TEXT) + ')', c, { filename: 'outside-pilot' });
  vm.runInContext('__det.oxWrap(' + JSON.stringify(OUTSIDE_ID) + ')', c);
};
outsideIn(ctx);
const UP_TEXT = fs.readFileSync(UP_FILE, 'utf8');
const upIn = c => vm.runInContext('Outside.run("u0", ' + JSON.stringify(UP_TEXT) + ')', c, { filename: 'up-rooms' });
upIn(ctx);
const AWAY_TEXT = fs.readFileSync(AWAY_FILE, 'utf8');
const awayIn = c => vm.runInContext('Outside.run("a0", ' + JSON.stringify(AWAY_TEXT) + ')', c, { filename: 'up-apart' });
awayIn(ctx);
const AWAY_N = vm.runInContext('UP_AWAY.length', ctx) || 2;
// the climb takes about three minutes a room for the bot: the up scenario is as long as its module has rooms
const UP_ROOMS_N = vm.runInContext('UP_ROOMS.length', ctx) || 2;
/* Run C's copy of the game: loaded on its own, at another size, it takes over
   run A's snapshot partway through and has to play the rest the same. */
let C = null;
const copyC = () => {
  if (!C) { C = loadGame(IDX, { w: 800, h: 600 }); vm.runInContext(HARNESS, C.ctx, { filename: 'determinism-harness-c' }); outsideIn(C.ctx); upIn(C.ctx); awayIn(C.ctx); }
  return C;
};

/* ------------------------------ the scenarios ------------------------------ */
const L = QUICK ? 0.4 : 1;                       // --quick plays each for 40% as long
const VIEW = { w: 1366, h: 768 };
const S = [
  { name: 'runner',     char: 'runner', seed: 101, steps: 18000 },
  { name: 'imago',      char: 'runner', seed: 123, steps: 18000, kit: true },   // IMAGO in a run: GRAZE, [F], Z's bombs, X, C's guns, V's growths
  { name: 'ember',      char: 'ember',  seed: 102, steps: 18000, kit: true },
  { name: 'hacker',     char: 'hacker', seed: 103, steps: 18000, kit: true },
  // STITCHES: every shape known from the start and taken in turn, the ones that run their own script and the kits
  { name: 'stitches',   char: 'stitches', seed: 134, steps: 18000, kit: true,
    starter: "P.stForms = [...Object.keys(ETYPE).filter(k => k !== 'boss'), ...Object.keys(BOSSES).map(b => 'b:' + b)]" },
  { name: 'vagrant',    char: 'melee',  seed: 104, steps: 18000, kit: true },
  // KHEPRI: THE FUSION, from the first step: the sun thrown on every dash, steered, reeled, Z X C V (the swallow too)
  { name: 'khepri',     char: 'ember',  seed: 140, steps: 18000, kit: true, starter: 'P.awake = 1; khFuse()' },
  { name: 'rush',       char: 'ember',  seed: 105, steps: 36000, kit: true, starter: 'startRush()' },
  // THE FIRST SNOW: THE HAUL, the ordinary run with the horde in it, the line of presents, the chimney
  // (forced on: the event has dates)
  { name: 'snow',       char: 'runner', seed: 135, steps: 14400, starter: 'FS.force = true; startHaul()' },
  // and THE TWELVE DAYS, WOLF IN STITCHES' alone: a boss a day, from the first, and from days five, nine and twelve
  { name: 'wolf',       char: 'stitches', seed: 136, steps: 10800, starter: "FS.force = true; fsP().mode = 'event'; startSnow()" },
  { name: 'twelve5',    char: 'stitches', seed: 137, steps: 7200, starter: "FS.force = true; fsP().mode = 'event'; startSnow(); FsRun.day = 4" },
  { name: 'twelve9',    char: 'stitches', seed: 138, steps: 7200, starter: "FS.force = true; fsP().mode = 'event'; startSnow(); FsRun.day = 8" },
  { name: 'twelve12',   char: 'stitches', seed: 139, steps: 7200, starter: "FS.force = true; fsP().mode = 'event'; startSnow(); FsRun.day = 11" },
  { name: 'keeper',     char: 'runner', seed: 106, steps: 7200,  starter: 'startKeeperFight()' },
  // THE UNWRITTEN from IT CLOSES, so every beat is on the page (the ink, the seam, the tears, the draft,
  // the rush), and from the start again each time it rewinds
  { name: 'unwritten',  char: 'runner', seed: 107, steps: 7200,  starter: 'resetGame(); startUnwritten(); unwJump(3)' },
  { name: 'amalgam',    char: 'ember',  seed: 108, steps: 7200,  kit: true, starter: 'resetGame(); startAmalgam()' },
  /* VOIDRUNNER 2.0 (the beta): a run on its rules, the shops and the rooms
     between sectors as the bot meets them; THE AMALGAM on them (mortal, sized
     to the run, one piece at a time); and the end room at wave 25, THE WAY
     OUT and THE FRACTURE side by side, with a fusion's cards already maxed */
  { name: 'v2',         char: 'runner', seed: 134, steps: 18000, shops: true, gates: true, starter: 'RUN.v2 = true' },
  { name: 'v2-amalgam', char: 'runner', seed: 135, steps: 7200,  kit: true,
    starter: 'RUN.v2 = true; wave = 25; P.maxHp = P.hp = 4000; P.dmg *= 60; startAmalgam()' },
  { name: 'v2-end',     char: 'runner', seed: 136, steps: 10800, shops: true, gates: true,
    starter: "RUN.v2 = true; RUN.altPath = true; P.up.rate = 6; P.up.multi = 4; P.dmg *= 40; normalIdx = stageIdx = STAGES.length - 1; enterStage(STAGES[stageIdx]); wave = 24" },
  /* and its covens (AFFLICTIONS): the fourth sector, where the casters come, with three covens already
     on the floor (a SHROUD and a MARK, a TETHER, an EXECUTION's halves) and more on their way */
  { name: 'v2-covens',  char: 'runner', seed: 137, steps: 10800, shops: true, gates: true,
    starter: "RUN.v2 = true; P.maxHp = P.hp = 3000; P.dmg *= 25; normalIdx = stageIdx = 3; enterStage(STAGES[3]); wave = 15; " +
             "for (const k of ['hunt', 'drown', 'quiet']) covenSpawn(COVENS.find(c => c.k === k))" },
  { name: 'root',       char: 'hacker', seed: 109, steps: 7200,  kit: true, starter: 'resetGame(); startRoot()' },
  { name: 'tribunal',   char: 'melee',  seed: 110, steps: 7200,  kit: true, starter: 'resetGame(); startTribunal()' },
  { name: 'rite-ember', char: 'ember',  seed: 111, steps: 7200,  kit: true, starter: "enterRite('ember')" },
  { name: 'rite-hacker',char: 'hacker', seed: 112, steps: 7200,  kit: true, starter: "enterRite('hacker')" },
  { name: 'rite-melee', char: 'melee',  seed: 113, steps: 7200,  kit: true, starter: "enterRite('melee')" },
  // VOIDRUNNER's: ONE POINT OH, the hull growing back under him (its own test, npm run test:opo-rite, plays it to the card)
  { name: 'rite-runner',char: 'runner', seed: 122, steps: 7200,  starter: "enterRite('runner')" },
  { name: 'patch',      char: 'runner', seed: 114, steps: 7200,  starter: "hlAreaStart('patch')" },
  // ALL HALLOWS chapter II: THE HOUSE's waves (THE QUIET, sheets, lurkers, poltergeists), and DEAD GAME's
  // fight flown by THE HACKER, so what is under a sheet, and the house's bodies, also fight for you
  { name: 'house',      char: 'runner', seed: 116, steps: 7200,  starter: "hlAreaStart('house')" },
  { name: 'deadgame',   char: 'hacker', seed: 117, steps: 7200,  kit: true,
    starter: "hlP().q.q3 = 2; hlAreaStart('house'); hlArea.n = 4; wave = HL_AREAS.house.waveFrom + 3; betweenWaves = 0.5" },
  // ALL HALLOWS chapter III: THE YARD's waves (RISING, the risen, the gravediggers' pits, the bells), and
  // THE RAGE QUIT's fight. Asked for THE HACKER, as deadgame is; a test save has not earned it, so both fly
  // VOIDRUNNER (handing it in by runCharNext flies it, and parts SUPERUSER's screen canvases, SUI, from the
  // snapshot: not this scenario's to fix). The yard's own test holds a bell and risen of yours to their rules.
  { name: 'yard',       char: 'runner', seed: 124, steps: 7200,  starter: "hlAreaStart('yard')" },
  { name: 'ragequit',   char: 'hacker', seed: 125, steps: 7200,  kit: true,
    starter: "hlP().q.q5 = 2; hlAreaStart('yard'); hlArea.n = 4; wave = HL_AREAS.yard.waveFrom + 3; betweenWaves = 0.5" },
  // and the yard's medals and the epilogue's in an ordinary run: THE LANTERN's rounds and the hit it
  // takes, SHALLOW GRAVE's one in ten, LAG's one in six (three worn, for the test: the stand allows two)
  { name: 'medals',     char: 'runner', seed: 126, steps: 7200,  starter: "RUN.hlLive = true; RUN.medals = ['lantern', 'grave', 'lag']" },
  // FIRST FLIGHT: an assisted run, through THE WARDEN and out the other side of the help
  { name: 'assist',     char: 'runner', seed: 118, steps: 18000, starter: 'runAssistNext = true; resetGame()' },
  // THE PLANETARIUM: every sign held at II and a shadow carried, and the planetariums open, so
  // half the reward rooms are readings the bot takes (to III, retrograde one time in three)
  { name: 'zodiac',     char: 'runner', seed: 132, steps: 18000, shops: true, zodiac: true,
    starter: "RUN.planetarium = true; for (const s of SIGNS) zGive(s.id, 2); zShadowOn('gemini')" },
  // a pilot from outside the file (OUTSIDE PILOTS): the tests' stand-in, every hook in use
  { name: 'outside',    char: 'x0',     seed: 115, steps: 18000, kit: true },
  // ONE POINT OH: the portal rooms past THE FRACTURE, his voice in them and the old door walked past,
  // and his fight, from the shatter to today (the route's own test, npm run test:opo, takes the door)
  { name: 'opo-route',  char: 'runner', seed: 119, steps: 21600, shops: true, gates: true, starter: 'RUN.altPath = true; RUN.opoCoax = 4' },
  // (every CHANGELOG date is another hit in his fight, so it grows with each update: 360 s from 2.1, 19 Nov; 480 s from 2.4, 9 Dec)
  { name: 'onepointoh', char: 'runner', seed: 120, steps: 28800, starter: 'resetGame(); opoOpen({ up: { rate: 2, dmg: 1, multi: 1, pierce: 1 } })' },
  /* A run that is hunted (FROM ABOVE): from its first sector and every few
     seconds here, aimed at where the hull is, so that many are aimed and
     land in five minutes and the bot, which never stands still for long,
     mostly lives through them. (The numbers stay changed in this copy of
     the game; no other scenario's run is hunted, so none reads them.) */
  { name: 'above',      char: 'runner', seed: 121, steps: 18000,
    starter: 'RUN.above = true; ABOVE.from = 1; ABOVE.gap = [4, 9]; ABOVE.lead = 0; aboveBegin()' },
  /* The way up (THE WAY UP): THE VOID's boss as good as down, so the next
     sector has its light; up it, through every room of the module (the tests'
     stand-in, or --up's), their bosses and shops, and let down at the end. */
  { name: 'up',         char: 'runner', seed: 127, steps: 7200 + 10800 * UP_ROOMS_N, shops: true, climb: true,
    starter: 'stage = STAGES[4]; upFelled({ boss: "nullcore" }); wave = 5; stageAbs = 1; enterStage(STAGES[0]); P.dmg *= 20' },
  /* The rooms apart (THE WAY UP): into each of the module's (the tests'
     stand-in, or --away's) at the start of a sector, in turn: the lift, its
     boss, the shop, and let down into the rotation after each (four and a
     half minutes a room: the bot's pace against a real module's bosses). */
  { name: 'apart',      char: 'runner', seed: 131, steps: 3600 + 16200 * AWAY_N, shops: true, apart: true,
    starter: 'P.dmg *= 1000' },  // a module's bosses go deeper with every room (and HP gates and cut-ins hold every phase): the bot hits hard enough to see each one out
  /* A long run (LONG RUNS: THE SPECIALISTS): from the second loop, where a big wave
     sends faster and every ordinary wave sends a specialist. All four from the start
     (a LEGION's cells, a BASTION's charge, a LONGWATCH's sight), then the waves' own. */
  { name: 'long',       char: 'runner', seed: 133, steps: 18000,
    starter: 'wave = 25; P.dmg *= 400; for (const k of SPEC_KEYS) specSpawn(k)' },
];
const ALL = { draw: true, fx: true, devices: true, save: true, window: true };
const play = (sc, b, more, G) => {
  const { win, ctx } = G || g;
  if (b === true) b = ALL;
  if (b) b = Object.assign({ junk: b.devices || b.save }, b);
  win.innerWidth = b && b.window ? 800 : 1280; win.innerHeight = b && b.window ? 600 : 720;
  vm.runInContext('resize()', ctx);
  const o = Object.assign({}, sc, { steps: Math.round(sc.steps * L), view: VIEW, b,
    starter: sc.starter ? vm.runInContext('() => { ' + sc.starter + '; }', ctx) : null }, more);
  return ctx.__det.play(o);
};
// where run A is snapshotted for run C: a third of the way in, on a second
const snapAt = sc => Math.max(60, Math.round(sc.steps * L / 3 / 60) * 60);

/* --restore name: where run C (the snapshot taken over by another copy) first
   parts from run A, field by field */
const RDIAG = (() => { const i = args.indexOf('--restore'); return i >= 0 ? args[i + 1] : null; })();
if (RDIAG) {
  const sc = S.find(x => x.name === RDIAG), at = snapAt(sc);
  ctx.__raw = true; copyC().ctx.__raw = true;
  const a = play(sc, false, { snapAt: at }), c = play(sc, true, { from: a.snap, fromK: at }, copyC());
  const from = at / 60, j = c.prints.findIndex((h, k) => h !== a.prints[from + k]);
  if (j < 0) { console.log('restore ' + RDIAG + ': same from ' + from + 's on'); process.exit(0); }
  const A = JSON.parse(a.prints[from + j]), Cc = JSON.parse(c.prints[j]);
  const names = ['rng', 'simTick', 'wave', 'elapsed', 'credits', 'state', 'P', 'enemies', 'bullets', 'ebullets', 'gems', 'drops', 'hazards', 'up', 'RUN'];
  console.log('restore ' + RDIAG + ': snapshot at ' + from + 's, first parts at ' + (from + j) + 's');
  A.forEach((x, k) => { const y = Cc[k], sx = JSON.stringify(x), sy = JSON.stringify(y); if (sx !== sy) {
    let i = 0; while (i < sx.length && sx[i] === sy[i]) i++;
    console.log('  ' + (names[k] || k) + '\n    A …' + sx.slice(Math.max(0, i - 160), i + 160) + '\n    C …' + sy.slice(Math.max(0, i - 160), i + 160)); } });
  process.exit(1);
}
const DIAG = (() => { const i = args.indexOf('--diagnose'); return i >= 0 ? args[i + 1] : null; })();
if (DIAG) {
  const sc = S.find(x => x.name === DIAG);
  const a = play(sc, false);
  console.log('diagnose ' + DIAG + ': which of run B\'s differences parts it from run A');
  for (const k of Object.keys(ALL)) {
    const b = play(sc, { [k]: true });
    const i = a.prints.findIndex((h, j) => h !== b.prints[j]);
    console.log('  ' + k.padEnd(8) + (i < 0 ? 'same' : 'DIFFER at ' + i + 's') + (b.drawErrors ? '  · draw errors ' + b.drawErrors : ''));
  }
  if (args.includes('--fields')) {
    const fields = vm.runInContext("FLAGS_JUNK_LIST", ctx);
    for (const f of fields) {
      ctx.__junkOnly = f;
      const b = play(sc, { save: true });
      const i = a.prints.findIndex((h, j) => h !== b.prints[j]);
      if (i >= 0) console.log('    save.' + f + ' DIFFER at ' + i + 's');
    }
    ctx.__junkOnly = null;
  }
  process.exit(0);
}
/* The snapshot finds the run's variables by reading the game's own text
   (snapScan). Hold that reading to a real parse of the same text: Node keeps
   a parser inside (acorn), which a script can reach when Node is started with
   --expose-internals (npm test does). Without it, this check is skipped. */
function namesCheck() {
  let acorn;
  try { acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn'); } catch (e) { return null; }
  const ast = acorn.parse(gameScript(IDX).code, { ecmaVersion: 'latest', sourceType: 'script' });
  const want = { lets: [], consts: [], fns: [] };
  const names = (p, out) => {
    if (!p) return;
    if (p.type === 'Identifier') out.push(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach(q => names(q.value || q.argument, out));
    else if (p.type === 'ArrayPattern') p.elements.forEach(e => names(e, out));
    else if (p.type === 'AssignmentPattern') names(p.left, out);
    else if (p.type === 'RestElement') names(p.argument, out);
  };
  for (const st of ast.body) {
    if (st.type === 'VariableDeclaration') st.declarations.forEach(d => names(d.id, st.kind === 'const' ? want.consts : want.lets));
    else if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) want.fns.push(st.id.name);
  }
  const got = vm.runInContext('(() => { const n = snapScan(); return JSON.stringify({ lets: n.lets, consts: n.consts, fns: n.fns }); })()', ctx);
  const g2 = JSON.parse(got), miss = [];
  for (const k of Object.keys(want)) { const have = new Set(g2[k]); for (const n of want[k]) if (!have.has(n)) miss.push(k.slice(0, -1) + ' ' + n); }
  return { miss, counts: Object.fromEntries(Object.keys(want).map(k => [k, want[k].length])) };
}
console.log(`VOIDRUNNER determinism · ${path.relative(process.cwd(), IDX) || IDX} · loaded in ${loadMs} ms${QUICK ? ' · quick' : ''}\n`);
let failed = 0;
const pad = (s, n) => String(s).padEnd(n);
{
  const nc = namesCheck();
  if (!nc) console.log(`${pad('names', 12)} skipped  (start Node with --expose-internals to hold the snapshot's scan to a real parse)`);
  else {
    if (nc.miss.length) failed++;
    console.log(`${pad('names', 12)} ${nc.miss.length ? 'MISSED ' + nc.miss.length + ': ' + nc.miss.slice(0, 12).join(', ') : 'all found'}` +
      `  the snapshot's scan against a parse: ${nc.counts.lets} lets, ${nc.counts.consts} consts, ${nc.counts.fns} functions and classes`);
  }
}
for (const sc of S) {
  if (ONLY && !ONLY.has(sc.name)) continue;
  const t = Date.now();
  let a, b, c, err = null;
  let drawn = 0;
  const at = snapAt(sc);
  try {
    a = play(sc, false, { snapAt: at }); const c0 = canvasCalls(); b = play(sc, true); drawn = canvasCalls() - c0;
    c = play(sc, true, { from: a.snap, fromK: at }, copyC());          // run C: run A's snapshot, taken over by another copy
  } catch (e) { err = e; }
  if (err) { failed++; console.log(`${pad(sc.name, 12)} ERROR  ${String(err && err.stack || err).split('\n').slice(0, 4).join(' | ')}`); continue; }
  const i = a.prints.findIndex((h, j) => h !== b.prints[j]);
  const ok = i < 0 && a.prints.length === b.prints.length && a.prints.length > 0;
  // run C against run A, from the snapshot on
  const from = at / 60, ci = c.prints.findIndex((h, j) => h !== a.prints[from + j]);
  const okC = ci < 0 && c.prints.length === a.prints.length - from && !(a.snapBad && a.snapBad.length);
  // the vagrant run has to have taken RONIN's V, both of the ways it ends included, or it proved nothing about it
  const vowCover = sc.name !== 'vagrant' || (a.vow.vows > 0 && a.vow.skyClears > 0 && a.vow.broken > 0);
  // and ONE POINT OH's: the route has to have heard him and passed his door; the fight has to reach today
  const opoCover = sc.name === 'opo-route' ? a.opo.lines.includes('coax') && a.opo.door
                 : sc.name === 'onepointoh' ? a.opo.phases.length === 5 && a.opo.done : true;
  /* The outside pilot's run has to have played its kit (its step and its keys
     at the least), and none of its hooks may have thrown: they are skipped if
     they do, so a broken one would otherwise pass unseen. */
  let ox = null, outsideOk = true;
  if (sc.name === 'outside') {
    const calls = {};
    for (const r of [a, b, c]) for (const [k, n] of Object.entries(JSON.parse(r.oxCalls || '{}'))) calls[k] = (calls[k] || 0) + n;
    const hooks = (a.oxHooks || '').split(',').filter(Boolean);
    ox = { calls, hooks, unused: hooks.filter(h => !calls[h]), errs: [a.outsideErrs, b.outsideErrs, c.outsideErrs].filter(Boolean).join(' / ') };
    outsideOk = calls.step > 0 && calls.key > 0 && !ox.errs;
  }
  // the way up's run has to have been up every room of the module and let down, with no hook thrown
  const upCover = sc.name !== 'up' || (a.up.max >= UP_ROOMS_N - 1 && a.up.down && !a.upErrs && !b.upErrs && !c.upErrs);
  // and the rooms apart's, into every one and let down after each
  const apartCover = sc.name !== 'apart' || (a.apart.seen.length >= AWAY_N && a.apart.down >= AWAY_N && !a.upErrs && !b.upErrs && !c.upErrs);
  // THE PLANETARIUM's run has to have read at least one sign past the 24 magnitudes it started with
  const zCover = sc.name !== 'zodiac' || a.zMags > 24;
  // the long run has to have met the starter's four and at least one a wave sent itself
  const longCover = sc.name !== 'long' || (a.specs > 4 && a.maxWave > 26);
  if (!ok || !okC || !vowCover || !outsideOk || !opoCover || !upCover || !apartCover || !zCover || !longCover) failed++;
  const opoNote = sc.name === 'opo-route' ? `  · his lines ${a.opo.lines.join(',') || 'none'}, door ${a.opo.door ? 'passed' : 'NOT SEEN'}`
                : sc.name === 'onepointoh' ? `  · phases ${a.opo.phases.join('') || '-'}, ${a.opo.done ? 'out' : 'NOT ENDED'}` : '';
  const vowNote = sc.char === 'melee' && sc.kit ? `  · vow ${a.vow.vows}, sky clear ${a.vow.skyClears}, broken ${a.vow.broken}${vowCover ? '' : ' (NOT ALL SEEN)'}` : '';
  const oxNote = ox ? `  · outside: ${path.basename(OUTSIDE_FILE)}, ${ox.hooks.length - ox.unused.length}/${ox.hooks.length} hooks used` +
    (ox.unused.length ? ` (not: ${ox.unused.join(' ')})` : '') +
    (outsideOk ? '' : ` (HOOKS FAILED: ${ox.errs || 'step or key never played'})`) : '';
  const longNote = sc.name === 'long' ? `  · specialists met ${a.specs}${longCover ? '' : ' (NOT ENOUGH: the waves sent none, or the run never left wave 26)'}` : '';
  const zNote = sc.name === 'zodiac' ? `  · magnitudes ${a.zMags} (24 at the start)${zCover ? '' : ' NOTHING READ'}` : '';
  const upNote = sc.name === 'up' ? `  · up: ${path.basename(UP_FILE)}, rooms to ${a.up.max + 1}, ${a.up.down ? 'let down' : 'NOT LET DOWN'}${a.upErrs || b.upErrs || c.upErrs ? ' (HOOKS THREW: ' + [a.upErrs, b.upErrs, c.upErrs].filter(Boolean).join(' / ') + ')' : ''}` : '';
  const apartNote = sc.name === 'apart' ? `  · apart: ${path.basename(AWAY_FILE)}, rooms ${a.apart.seen.length}/${AWAY_N}, let down ${a.apart.down}${a.upErrs || b.upErrs || c.upErrs ? ' (HOOKS THREW: ' + [a.upErrs, b.upErrs, c.upErrs].filter(Boolean).join(' / ') + ')' : ''}` : '';
  const draw = `  · drawn: ${(drawn / 1e6).toFixed(1)}M canvas calls` + (b.drawErrors ? `, ${b.drawErrors} draw errors (${b.firstDrawError})` : '');
  const restored = okC ? `  · restored at ${from}s: same (${(a.snap.length / 1024).toFixed(0)} KB)`
    : `  · RESTORED at ${from}s: ${ci >= 0 ? 'DIFFER at ' + (from + ci) + 's' : 'cut short'}` +
      (a.snapBad && a.snapBad.length ? ', cannot travel: ' + a.snapBad.slice(0, 6).join('; ') : '');
  console.log(`${pad(sc.name, 12)} ${ok ? 'same' : 'DIFFER at ' + i + 's'}  ${pad(a.prints.length + 's', 6)} wave ${pad(a.maxWave, 3)} lvl ${pad(a.level, 3)} ${pad(a.bosses.join(',') || '-', 40)} ${((Date.now() - t) / 1000).toFixed(1)}s${draw}${restored}${vowNote}${oxNote}${opoNote}${upNote}${apartNote}${zNote}${longNote}`);
}
if (!ONLY) {
  // a seed must matter
  const one = play(S[0], false), two = play(Object.assign({}, S[0], { seed: S[0].seed + 1 }), false);
  const shared = one.prints.filter((h, i) => h === two.prints[i]).length;
  const okSeed = shared < one.prints.length / 10;
  if (!okSeed) failed++;
  console.log(`${pad('seed', 12)} ${okSeed ? 'matters' : 'DOES NOT MATTER'}  another seed shares ${shared}/${one.prints.length} checkpoints`);
  /* and the test must be able to see a desync: plant one gameplay roll on
     Math.random (which enemy a spawn becomes, one time in ten) and it has to
     catch it. If this ever passes, the test has gone blind.

     A roll that rare, in a minute of spawns half of which are grunts already,
     changes one or two of them a run, and a few pairs in a hundred none in
     either: two runs that really are the same, and nothing in them to see. So
     what the roll changed is kept (out here, out of the run, so keeping it
     cannot change it), and a pair it changed alike says nothing and is flown
     again. Only a pair it changed differently is a verdict; and a roll that
     never lands, or that no spawn asks, is as much a failure as one unseen. */
  vm.runInContext("globalThis.__pet = pickEnemyType; pickEnemyType = (...a) => { const t = __pet(...a), k = __plant.n++, hit = rnd() < 0.1; " +
                  "if (hit && t !== 'grunt') __plant.hit.push(k + t); return hit ? 'grunt' : t; };", ctx);
  const sc = Object.assign({}, S[0], { steps: 3600 / L });
  const flown = b => {
    vm.runInContext('globalThis.__plant = { n: 0, hit: [] }', ctx);
    return Object.assign(play(sc, b), { spawns: ctx.__plant.n, hits: ctx.__plant.hit.length, hit: ctx.__plant.hit.join() });
  };
  const PAIRS = 8;
  let ca, cb, pairs = 0;
  do { ca = flown(false); cb = flown(true); pairs++; } while (ca.hit === cb.hit && ca.spawns + cb.spawns > 0 && pairs < PAIRS);
  vm.runInContext('pickEnemyType = __pet;', ctx);
  const landed = ca.hit !== cb.hit;
  const at = ca.prints.findIndex((h, j) => h !== cb.prints[j]);
  const okCanary = landed && at >= 0;
  if (!okCanary) failed++;
  const again = pairs > 1 ? `  · flown ${pairs} times: it changed the two runs alike before that` : '';
  console.log(`${pad('canary', 12)} ` + (okCanary ? `caught  a planted unseeded roll parted the runs at ${at}s${again}`
    : landed ? `MISSED  a planted unseeded roll went unseen: it changed ${ca.hits} spawns of ${ca.spawns} in one run, ${cb.hits} of ${cb.spawns} in the other`
    : ca.spawns + cb.spawns === 0 ? 'MISSED  the planted roll was never asked: no spawn went through pickEnemyType'
    : `MISSED  the planted roll never landed differently in ${pairs} pairs of runs (${ca.spawns} and ${cb.spawns} spawns asked it in the last)`));
}
console.log(failed ? `\n${failed} FAILED` : '\nall deterministic');
process.exit(failed ? 1 : 0);
