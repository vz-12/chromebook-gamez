#!/usr/bin/env node
/* ===========================================================================
   VOIDRUNNER — the balance simulator (VOIDRUNNER 2.0, 8 Dec 2026)

   The rework of the main loop is measured, not guessed. This flies standard
   runs of the real game, headless (scripts/lib/game-vm.mjs), with a bot that
   plays about as well as a person of a given skill, and records every wave:
   when it started and ended, the pilot's health, level and damage, the
   enemies' health scale, what the wave took off the pilot, the score.

     node scripts/balance.mjs [--pilots runner,ember,hacker] [--seeds 4]
                              [--skill 0.7] [--mins 60] [--god] [--csv out.csv]
                              [--json out.json]

   --skill   0..1: how soon the bot sees a shot and how often it misses one
             (0.5 a newcomer, 0.75 a regular, 0.9 a very good player)
   --god     the pilot cannot die: what the pace and the power do over a long
             run, the way a build that never dies plays (the run that closed
             the boards)
   --mins    how long a run may go, in game minutes

   It prints, per pilot, where runs ended (wave, minutes, score), and the
   minutes each stretch of five waves took; --csv writes every wave of every
   run. Same seed, same skill, same game: the same result.
   ========================================================================= */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './lib/game-vm.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const PILOTS = opt('--pilots', 'runner,ember,hacker').split(',');
const SEEDS = +opt('--seeds', 4);
const SKILL = +opt('--skill', 0.7);
const MINS = +opt('--mins', 60);
const GOD = args.includes('--god');
const ROUTE = opt('--route', 'exit');   // at a room's gates: 'exit' (take the win), 'deep' (into the fracture and down)
const OPEN = args.includes('--open');   // the save has THE FRACTURE (and its deep floor) open
const INF = args.includes('--infinite');   // VOIDRUNNER INFINITE
/* --amalgam [wave]: fly (cannot die) to that wave (default 25), then meet THE
   AMALGAM there with the build the run made, mortal, and report the fight:
   how long it took, what it took off the hull, whether the pilot lived */
const AMAL = args.includes('--amalgam') ? (+opt('--amalgam', 25) || 25) : 0;
// --set key=value[,key=value]: change a VOIDRUNNER 2.0 figure (V2 in index.html) for this run, e.g. --set killStops=false
const SETS = (opt('--set', '') || '').split(',').filter(Boolean).map(kv => kv.split('='));
const CSV = opt('--csv', null), JSON_OUT = opt('--json', null);
const IDX = path.join(here, '..', 'index.html');

const g = loadGame(IDX, { w: 1366, h: 768, search: '' });
g.run(`(() => {
  /* The bot: keeps off what is close, sidesteps what is coming (if it sees it,
     which skill decides), keeps off the walls, circles rather than backs into
     a corner, aims at the boss or the nearest enemy, dashes through a shot it
     cannot step out of, and takes the card a sensible player would. */
  const BAL = globalThis.BAL = { skill: 0.7, rnd: null };
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  globalThis.balBot = rec => {
    const sk = BAL.skill, R = BAL.rnd;
    let mx = 0, my = 0;
    const push = (x, y, w) => { mx += x * w; my += y * w; };
    let near = null, nd = 1e9;
    for (const e of enemies) {
      if (e.dead || e.ally) continue;
      const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
      const keep = (e.boss ? 280 : 150) + (e.r || 12);
      if (d < keep) push(dx / d, dy / d, 2.6 * Math.pow(1 - d / keep, 1.5) + 0.2);
      const pri = e.boss ? d * 0.4 : d;
      if (pri < nd) { nd = pri; near = e; }
    }
    // shots: seen at a range that grows with skill, and some missed outright
    const see = 70 + sk * 110, miss = 0.45 * (1 - sk);
    let threat = false;
    for (const b of ebullets) {
      const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy);
      if (d > see) continue;
      if ((((b.x * 13 + b.y * 7) | 0) % 100 + 100) % 100 < miss * 100) continue;
      const vs = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / vs, uy = b.vy / vs;
      if (dx * ux + dy * uy < 0) continue;
      const perp = dx * -uy + dy * ux, side = perp >= 0 ? 1 : -1;
      if (Math.abs(perp) < 26 + (b.r || 4)) { push(-uy * side, ux * side, 2.2 * (1 - d / (see + 40))); if (d < 40) threat = true; }
    }
    // data: gone for when nothing is close, the way a player sweeps it up between fights
    const close = enemies.some(e => !e.dead && !e.ally && Math.hypot(P.x - e.x, P.y - e.y) < 130 + (e.r || 12));
    if (!close && !threat) {
      let gb = null, gd = 520;
      for (const q of gems) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < gd) { gd = d; gb = q; } }
      if (gb) push((gb.x - P.x) / (gd || 1), (gb.y - P.y) / (gd || 1), 1.4 * (1 - gd / 560) + 0.3);
    }
    // a room's gates: walk to the one the route wants
    if (awaitingPortal && portals.length) {
      const want = portals.find(q => q.kind === (BAL.route === 'deep' ? 'alt' : 'exit')) || portals.find(q => q.kind === 'normal') || portals[0];
      if (want) { const dx = want.x - P.x, dy = want.y - P.y, d = Math.hypot(dx, dy) || 1; push(dx / d, dy / d, 6); }
    }
    // circle the room rather than back into a wall
    const cx = (arena.x0 + arena.x1) / 2, cy = (arena.y0 + arena.y1) / 2, rx = P.x - cx, ry = P.y - cy, rr = Math.hypot(rx, ry) || 1;
    push(-ry / rr, rx / rr, 0.35);
    const m = 110;
    if (P.x < arena.x0 + m) push(1, 0, 2.5 * (1 - (P.x - arena.x0) / m)); if (P.x > arena.x1 - m) push(-1, 0, 2.5 * (1 - (arena.x1 - P.x) / m));
    if (P.y < arena.y0 + m) push(0, 1, 2.5 * (1 - (P.y - arena.y0) / m)); if (P.y > arena.y1 - m) push(0, -1, 2.5 * (1 - (arena.y1 - P.y) / m));
    push(-rx / 2400, -ry / 2400, 1);
    // EMBER's lance is short and THE VAGRANT's arm shorter: go in when it is safe
    if (near && !threat && (P.weapon === 'laser' || P.weapon === 'blade')) {
      const dx = near.x - P.x, dy = near.y - P.y, d = Math.hypot(dx, dy) || 1;
      if (d > (P.weapon === 'blade' ? (near.r || 12) + 30 : 210)) push(dx / d, dy / d, 0.9);
    }
    const mm = Math.hypot(mx, my);
    rec.mx = mm > 0.12 ? mx / mm : 0; rec.my = mm > 0.12 ? my / mm : 0;
    const lead = near && near.vx !== undefined ? 0.12 : 0;
    rec.ax = near ? near.x + (near.vx || 0) * lead : P.x + 100; rec.ay = near ? near.y + (near.vy || 0) * lead : P.y;
    rec.trig = true; rec.lmb = true; rec.auto = false;
    rec.dash = threat && R() < 0.35 + 0.5 * sk;
    rec.touch = false; rec.taim = null; rec.local = false; rec.held = '';
    rec.press = P.weapon === 'blade' && ebullets.some(b => Math.hypot(b.x - P.x, b.y - P.y) < 40 + sk * 16) ? ['parry'] : [];
  };
  // the card a sensible player takes: damage and rate early, then whatever deepens what it has
  const CARD = { dmg: 10, rate: 10, multi: 9, crit: 7, critm: 7, hp: 6, pierce: 6, para: 8, heavy: 7, drone: 7, chain: 7,
                 home: 6, vamp: 6, armor: 6, regen: 5, shld: 8, wind: 8, frag: 7, vol: 7, exec: 7, okill: 6, zerk: 5,
                 oc: 6, stat: 5, long: 5, pblank: 5, mom: 5, hard: 6, spd: 4, dashcd: 3, dashn: 4, mag: 2, xp: 3, scav: 1, luck: 2 };
  globalThis.balPick = () => {
    if (!offers || !offers.length) return 0;
    let best = 0, bs = -1;
    offers.forEach((o, i) => { const u = o && (o.u || o); const id = u && u.id; const s = (CARD[id] || 4) + (P.up[id] || 0) * 0.6 + BAL.rnd() * 2; if (s > bs) { bs = s; best = i; } });
    return best;
  };
  // a shop: the dearest thing it can afford, while it can, then out
  globalThis.balShop = () => {
    for (let n = 0; n < 4; n++) {
      let bi = -1, bc = -1;
      (shopItems || []).forEach((it, i) => { if (it && !it.sold && it.cost <= credits && it.cost > bc && !/reroll/i.test(it.kind || it.id || '')) { bc = it.cost; bi = i; } });
      if (bi < 0) break;
      try { buyShop(bi); } catch (e) { break; }
    }
    uiArm = 0; ui('shopOut');
  };
  globalThis.balSet = sets => { for (const [k, v] of sets) V2[k] = v === 'true' ? true : v === 'false' ? false : +v; };
  globalThis.balRun = (pilot, seed, skill, mins, god, route, open, inf, amal) => {
    BAL.amal = amal ? { at: amal, t0: 0, on: false, hurt: 0, hits: 0 } : null;
    if (amal) god = true;                // to his wave; mortal from the moment he stands up
    BAL.skill = skill; BAL.rnd = rng(seed * 7919 + 1); BAL.route = route || 'exit'; BAL.trace = [];
    Save.profile.name = 'SIM'; Save.profile.gfxSeen = GFX_VER; Save.profile.logSeen = LOG_VER;
    Save.profile.tutDone = true; Save.profile.firstFlight = 'no';
    Save.profile.v2beta = 'in';           // it measures VOIDRUNNER 2.0 (the beta: VOIDRUNNER 2.0 BETA in index.html)
    Save.profile.altPath = !!open; Save.profile.clears = open ? 2 : 0; Save.profile.deepFracture = !!open;
    infiniteNext = !!inf;
    for (const k of Object.keys(keys)) keys[k] = false;
    // handed in, so a pilot this fresh save has not unlocked still flies (applyChar alone falls back to VOIDRUNNER)
    runCharNext = CHARS.findIndex(c => c.id === pilot);
    runSeedNext = seed; runViewNext = { w: 1366, h: 768 }; resetGame(); state = 'play';
    inputSource = balBot;
    const rows = [], dpsOf = () => Math.round(P.dmg * P.fireRate * Math.max(1, (P.count || 1) + (P.parallel || 0)) * (1 + (P.crit || 0) * ((P.critMult || 2) - 1)));
    let lastWave = wave, wStart = 0, hpStart = P.hp, bossT = 0, t = 0, hurt = 0, hpPrev = P.hp;
    const end = mins * 60;
    try {
      for (; t < end && state !== 'dead'; t += 1 / 60) {
        if (god) { P.hp = P.maxHp; hpPrev = P.hp; P.revive = Math.max(P.revive || 0, 1); }
        if (state === 'levelup') { uiArm = 0; handleKey(String(balPick() + 1)); }
        else if (state === 'shop') balShop();
        else if (state === 'planet') { uiArm = 0; const r = P.zRead; if (r && !r.done && r.offers && r.offers.length) ui('read', 0); else ui('planetOut'); }
        else if (state !== 'play' && state !== 'dead') state = 'play';
        const A = BAL.amal;
        if (A && !A.on && wave >= A.at && state === 'play' && !bossAlive && !awaitingPortal) {
          A.on = true; A.t0 = t; god = false;
          enemies.length = 0; ebullets.length = 0; portals.length = 0;
          arenaReset(true); arenaShrinkTo(WORLD.w / 2, WORLD.h / 2, 1900, 1300);
          P.x = WORLD.w / 2; P.y = WORLD.h / 2 + 300; P.vx = P.vy = 0;
          startAmalgam();
          A.maxHp = Math.round(amalgam.maxHp); A.wave = wave; A.pmax = Math.round(P.maxHp); A.dps = dpsOf();
          hpPrev = P.hp;
        }
        if (A && A.on && !amalgam) { A.won = true; A.secs = +(t - A.t0).toFixed(1); break; }
        update(1 / 60);
        if (A && A.on && amalgam && P.hp < hpPrev) { A.hurt += hpPrev - P.hp; A.hits++; }
        if (A && A.on && amalgam) A.left = +(amalgam.hp / amalgam.maxHp).toFixed(3);
        if (P.hp < hpPrev) hurt += hpPrev - P.hp;   // in god mode: what this step took off a full bar
        hpPrev = P.hp;
        if (bossAlive) bossT += 1 / 60;
        if (BAL.trace && Math.round(t * 60) % 3600 === 0) BAL.trace.push([+(t / 60).toFixed(1), wave, P.level, +P.dmg.toFixed(1), +P.fireRate.toFixed(2), P.count, +(P.crit || 0).toFixed(2), +(P.critMult || 0).toFixed(1), Object.keys(P.up).length]);
        if (wave !== lastWave) {
          rows.push({ stat: [+P.dmg.toFixed(1), +P.fireRate.toFixed(2), P.count, +(P.crit || 0).toFixed(2), +(P.critMult || 0).toFixed(1), Object.keys(P.up).length].join('/'),
                      wave: lastWave, t0: +(wStart / 60).toFixed(2), mins: +((t - wStart) / 60).toFixed(2), hp: Math.round(P.hp), maxHp: Math.round(P.maxHp),
                      hurt: Math.round(hurt), level: P.level, dps: dpsOf(), hpScale: +hpCurve(Math.max(1, lastWave)).toFixed(2), boss: +bossT.toFixed(1),
                      score, kills: P.kills, loop: waveLoop(Math.max(1, lastWave)) });
          lastWave = wave; wStart = t; hurt = 0; bossT = 0;
        }
      }
    } finally { inputSource = inputSample; }
    rows.push({ wave: lastWave, t0: +(wStart / 60).toFixed(2), mins: +((t - wStart) / 60).toFixed(2), hp: Math.round(P.hp), maxHp: Math.round(P.maxHp),
                hurt: Math.round(hurt), level: P.level, dps: dpsOf(), hpScale: +hpCurve(Math.max(1, lastWave)).toFixed(2), boss: +bossT.toFixed(1),
                score, kills: P.kills, loop: waveLoop(Math.max(1, lastWave)), last: true });
    if (BAL.amal && BAL.amal.on && !BAL.amal.won) BAL.amal.secs = +(t - BAL.amal.t0).toFixed(1);
    return { amal: BAL.amal, trace: BAL.trace, pilot, seed, skill, god: !!god, died: state === 'dead' && !runWon, won: runWon, wave, sector: stage.name, mins: +(t / 60).toFixed(1), score, kills: P.kills, level: P.level, dps: dpsOf(), rows };
  };
})()`, 'balance-kit');

if (SETS.length) { g.run(`balSet(${JSON.stringify(SETS)})`); console.log('V2: ' + SETS.map(kv => kv.join('=')).join(', ')); }
const runs = [];
const t0 = Date.now();
for (const pilot of PILOTS) for (let s = 1; s <= SEEDS; s++) {
  const r = JSON.parse(g.run(`JSON.stringify(balRun(${JSON.stringify(pilot)}, ${s * 101}, ${SKILL}, ${MINS}, ${GOD}, ${JSON.stringify(ROUTE)}, ${OPEN}, ${INF}, ${AMAL}))`));
  runs.push(r);
  if (r.amal) {
    const A = r.amal;
    console.log(A.on ? `  ${pilot.padEnd(7)} seed ${String(s).padStart(2)}  THE AMALGAM at wave ${A.wave}: ${A.won ? 'BEATEN' : r.died ? 'DIED' : 'unfinished'} in ${A.secs} s` +
      `  his hp ${A.maxHp.toLocaleString()}  pilot max hp ${A.pmax}  dps ${A.dps.toLocaleString()}  took ${Math.round(A.hurt)} (${Math.round(A.hurt / A.pmax * 100)}% of the hull) in ${A.hits} hits  he had ${Math.round((A.won ? 0 : A.left) * 100)}% left`
      : `  ${pilot.padEnd(7)} seed ${String(s).padStart(2)}  never reached wave ${AMAL}`);
    continue;
  }
  console.log(`  ${pilot.padEnd(7)} seed ${String(s).padStart(2)}  ${r.won ? 'WON (' + r.won + ')' : r.died ? 'died' : 'alive'} at wave ${String(r.wave).padStart(3)} ${String(r.sector).padEnd(14)}  ${String(r.mins).padStart(5)} min  score ${r.score.toLocaleString().padStart(12)}  level ${r.level}  dps ${r.dps.toLocaleString()}`);
}
console.log(`\n${runs.length} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s (skill ${SKILL}${GOD ? ', cannot die' : ''})`);
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
for (const pilot of PILOTS) {
  const R = runs.filter(r => r.pilot === pilot);
  console.log(`\n${pilot}: median wave ${med(R.map(r => r.wave))}, ${med(R.map(r => r.mins))} min, score ${med(R.map(r => r.score)).toLocaleString()}`);
  // minutes and damage taken per stretch of five waves (a sector), median across runs
  const by = {};
  for (const r of R) for (const w of r.rows) { const k = Math.floor((w.wave - 1) / 5); (by[k] = by[k] || []).push(w); }
  for (const k of Object.keys(by).map(Number).sort((a, b) => a - b)) {
    const W = by[k];
    const lethal = med(W.map(w => w.hurt / Math.max(0.05, w.mins) / Math.max(1, w.maxHp)));
    const spm = med(W.map((w, i) => w.mins > 0 ? (w.score - (i ? W[i - 1].score : 0)) / w.mins : 0));
    console.log(`  waves ${String(k * 5 + 1).padStart(3)}-${String(k * 5 + 5).padEnd(3)}  ${med(W.map(w => w.mins)).toFixed(2)} min/wave  ` +
      `takes ${(lethal * 100).toFixed(0).padStart(4)}% of max hp/min  dps ${med(W.map(w => w.dps)).toLocaleString().padStart(10)}  ` +
      `max hp ${String(med(W.map(w => w.maxHp))).padStart(5)}  lvl ${String(med(W.map(w => w.level))).padStart(3)}  enemy hp x${med(W.map(w => w.hpScale))}  ` +
      `boss ${med(W.filter(w => w.boss > 0).map(w => w.boss))} s  score ${med(W.map(w => w.score)).toLocaleString()}  (${W.length})`);
  }
}
if (CSV) {
  const cols = ['pilot', 'seed', 'wave', 't0', 'mins', 'hp', 'maxHp', 'hurt', 'level', 'dps', 'hpScale', 'boss', 'score', 'kills', 'loop'];
  fs.writeFileSync(CSV, cols.join(',') + '\n' + runs.flatMap(r => r.rows.map(w => cols.map(c => (c === 'pilot' ? r.pilot : c === 'seed' ? r.seed : w[c])).join(','))).join('\n') + '\n');
  console.log('\nwrote ' + CSV);
}
if (JSON_OUT) { fs.writeFileSync(JSON_OUT, JSON.stringify(runs)); console.log('wrote ' + JSON_OUT); }
