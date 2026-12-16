#!/usr/bin/env node
/* ===========================================================================
   KHEPRI: THE FUSION — its test: `npm run test:fusion` (index.html, KHEPRI:
   THE FUSION)

   The game, booted in Node, on a canvas as strict as a browser's (what throws
   in Chrome throws here, and a blend, an alpha or a save left over after a
   frame is a failure). Every frame is drawn.
     the way in    FUSION CORE's stars feed it; fed enough, as it ends, the
                   fusion holds for a profile holding KHEPRI and for nobody
                   else; OVERDRIVE and the lance go; FREEPLAY's row for devs
     the chain     one rope, two weights: it never runs past its length; the
                   sun comes home and is caught; a throw at speed drags the
                   hull after it, and a heavy sun harder than a light one;
                   a fast catch carries the hull; reeled in, the chain
                   shortens and a swing goes round faster; the trigger steers
     the sun       it hurts by its speed and comes off a boss; it eats
                   rounds; heat is bought by impacts and bleeds
     momentum      what it hits moves by weight: a small body flies faster
                   than the sun and barely slows it, a big one slows it more;
                   a flying body hurts and sends on what it meets; a wall and
                   a boss crush it; it lands and is down a moment; the taut
                   chain strikes what it sweeps and throws it off, and a slack
                   one only hangs
     the moves     Z bends it and rides walls, X sheds a brood that bites,
                   C lets it carry the hull further, a dash into it bats it on
     REBIRTH       a killing blow with the sun held breaks the sun instead;
                   without one, the blow lands
     the swallow   every body and every boss goes but ROOT, THE FOUNDER and
                   THE AMALGAM; THE OTHER is put on its ending; THE UNWRITTEN
                   is written out; the room is held and the hull untouched;
                   the sun is gone until it grows back
     the wire      'R' held travels in an input record (LOCKSTEP CO-OP)
     the art       the art (khepri-art/) is lifted, every hook of it drew and
                   none threw; with it taken out, every stand-in drew; a hook
                   that throws falls back to its stand-in and nothing notices
     in step       two copies of a scripted run are the same run
   ========================================================================= */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './lib/game-vm.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const IDX = path.join(here, '..', 'index.html');
let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; console.log('  ✓ ' + what); return; }
  fails++;
  console.log('  ✗ ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}

// the strict canvas (as scripts/stitches.mjs): what throws in Chrome throws here, and __left() says what a frame left set
const STRICT = `globalThis.__depth = 0; globalThis.__stk = [];
  const __K = ['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','filter','lineCap','lineJoin','shadowBlur','shadowColor'];
  ctx.save = function () { __depth++; const o = {}; for (const k of __K) o[k] = ctx[k]; __stk.push(o); };
  ctx.restore = function () { if (__depth > 0) { __depth--; Object.assign(ctx, __stk.pop()); } };
  globalThis.__errs = [];
  const __fin = (...a) => a.every(Number.isFinite);
  const __no = m => { throw new Error('CANVAS ' + m); };
  const __grad = { addColorStop(o, c) { if (!Number.isFinite(o) || o < 0 || o > 1) __no('colour stop at ' + o); if (typeof c !== 'string' || /NaN|undefined/.test(c)) __no('colour stop ' + c); } };
  ctx.arc = function (x, y, r) { if (!__fin(x, y, r)) __no('arc not finite'); if (r < 0) __no('arc radius ' + r); };
  ctx.ellipse = function (x, y, rx, ry) { if (rx < 0 || ry < 0) __no('ellipse radius ' + rx + ',' + ry); };
  ctx.arcTo = function (a, b, c, d, r) { if (r < 0) __no('arcTo radius ' + r); };
  ctx.roundRect = function (x, y, w, h, r) { for (const v of [].concat(r == null ? 0 : r)) if (typeof v === 'number' && v < 0) __no('roundRect radius ' + v); };
  ctx.createRadialGradient = function (x0, y0, r0, x1, y1, r1) { if (!__fin(x0, y0, r0, x1, y1, r1)) __no('radial gradient, not finite'); if (r0 < 0 || r1 < 0) __no('radial gradient radius'); return __grad; };
  ctx.createLinearGradient = function (x0, y0, x1, y1) { if (!__fin(x0, y0, x1, y1)) __no('linear gradient, not finite'); return __grad; };
  ctx.drawImage = function (img) { if (img && img.getContext && (!img.width || !img.height)) __no('drawImage of a 0-size canvas'); };
  globalThis.__left = function () {
    const s = [];
    if (ctx.globalCompositeOperation !== 'source-over') s.push('blend ' + ctx.globalCompositeOperation);
    if (ctx.globalAlpha !== 1) s.push('alpha ' + ctx.globalAlpha);
    if (__depth) s.push('saves ' + __depth);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; __depth = 0; __stk.length = 0;
    return s.join(', ');
  };`;

// the input, by hand: what the "player" is doing, read by the game once a step
const HANDS = `globalThis.__in = { mx: 0, my: 0, trig: false, dash: false, held: '', ax: 0, ay: 0, press: [] };
  inputSource = rec => { const h = __in; rec.mx = h.mx; rec.my = h.my; rec.trig = h.trig; rec.lmb = h.trig; rec.auto = false;
    rec.dash = h.dash; h.dash = false; rec.touch = false; rec.taim = null; rec.local = false;
    rec.press = h.press.concat(inputQueue.splice(0)); h.press = []; rec.held = h.held;
    rec.ax = h.ax || P.x + 300; rec.ay = h.ay || P.y; };
  globalThis.__step = function (n, draw = true) {
    for (let i = 0; i < n; i++) {
      if (state === 'levelup') { uiArm = 0; chooseOffer(0); }
      if (state !== 'play' && state !== 'dead') state = 'play';
      try { update(1 / 60); } catch (e) { __errs.push('update: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
      if (draw) {
        try { render(); } catch (e) { __errs.push('render: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
        const l = __left();
        if (l) __errs.push('left over after a frame: ' + l);
      }
    }
  };`;

function boot(holds = true, seed = 11) {
  const g = loadGame(IDX, { w: 1280, h: 720, search: '?beta=1' });
  g.win.console = Object.assign(Object.create(console), { error: () => {}, warn: () => {}, log: () => {} });
  // each piece of code in a block of its own: a const in one never meets the next one's
  const raw = g.run;
  g.run = c => raw('{\n' + c + '\n}');
  g.run(STRICT);
  g.run(HANDS);
  g.run(`pageDead = true; Save.profile.name = 'PILOT'; Save.profile.gfxSeen = GFX_VER;
    ${holds ? `Save.profile.awards = (Save.profile.awards || []).concat([{ skin: 'ember-gift', via: 'test' }]);` : ''}
    applyChar(CHARS.findIndex(c => c.id === 'ember')); runSeedNext = ${seed}; resetGame(); state = 'play'; P.awake = 1;
    P.maxHp = P.hp = 1e7; betweenWaves = 1e9; spawnBudget = 0; spawnT = 1e9; enemies.length = 0; ebullets.length = 0;
    P.x = (arena.x0 + arena.x1) / 2; P.y = (arena.y0 + arena.y1) / 2;`);
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
// a body standing still where it is put, with this much health
const dummy = (g, x, y, hp = 1e6, type = 'brute') => g.run(`(() => { const e = spawnEnemy('${type}', ${x}, ${y}, { elite: false });
  e.hp = e.maxHp = ${hp}; e.spd = 0; e.dmg = 0; e.cd = 1e9; e.atkT = 1e9; return e.id; })()`);
// fused, in the middle of the room, nothing about, the sun held and the beat over
const fused = g => g.run(`enemies.length = 0; ebullets.length = 0; P.x = (arena.x0 + arena.x1) / 2; P.y = (arena.y0 + arena.y1) / 2;
  P.vx = P.vy = 0; P.ang = 0; khFuse(); P.kh.fuseT = 0; P.kh.heat = 0; __in.mx = __in.my = 0; __in.trig = false; __in.held = ''; __in.ax = 0; __in.ay = 0;`);
const errs = g => J(g, `__errs.splice(0)`);

console.log('KHEPRI · THE FUSION');

/* ------------------------------- the way in -------------------------------- */
console.log('· the way in');
{
  const g = boot(true);
  // OVERDRIVE, then FUSION CORE, its stars fed bodies: the count rises
  g.run(`P.vent = VENT_MAX; ventFire();`);
  g.run('__step(330)');
  g.run(`P.vent = VENT_MAX; odAbility(3);`);
  g.run('__step(90)');
  for (let i = 0; i < 6; i++) dummy(g, `P.x + ${160 + i * 30}`, `P.y + ${(i % 2) * 20 - 10}`, 30, 'grunt');
  g.run(`__in.trig = true; __in.ax = P.x + 400; __in.ay = P.y;`);
  g.run('__step(120)');
  const fed = J(g, `P.odFusion ? P.odFusion.took || 0 : -1`);
  ok(fed > 0, 'FUSION CORE\'s stars feed the fusion as they take bodies in', fed);
  ok(J(g, `!P.kh`), 'and nothing holds while it burns');
  // short of enough: it ends as it always has
  g.run(`P.odFusion.took = KH.FUSE_TAKE - 1; P.odFusion.t = P.odFusion.life;`);
  g.run('__step(2)');
  ok(J(g, `!P.kh && !P.odFusion`), 'one short, FUSION CORE ends as it always has');
  // enough: it holds
  g.run(`P.vent = VENT_MAX; ventFire();`); g.run('__step(330)');
  g.run(`P.vent = VENT_MAX; odAbility(3);`); g.run('__step(10)');
  g.run(`P.odFusion.took = KH.FUSE_TAKE; P.odFusion.t = P.odFusion.life;`);
  g.run('__step(2)');
  const s = J(g, `({ kh: !!P.kh, ventT: P.ventT, vent: P.vent, laser: P.laserT, beat: P.kh && P.kh.fuseT, held: P.kh && P.kh.sun.held, slow: slowmo })`);
  ok(s.kh && s.ventT === 0 && s.vent === 0 && s.laser === 0, 'fed enough, the fusion holds: OVERDRIVE closes and the lance goes', s);
  ok(s.beat > 0 && s.held && s.slow <= 0.05, 'its beat has the screen: the room held, the sun in his jaws', s);
  g.run(`__step(Math.ceil(KH.FUSE_T * 60) + 2)`);
  ok(J(g, `P.kh.fuseT === 0 && slowmo === 1`), 'and the beat ends: the room moves again');
  g.run(`P.vent = VENT_MAX; ventFire();`);
  ok(J(g, `P.ventT === 0`), 'F opens no vent: it has gone into him');
  g.run(`__in.trig = true;`); g.run('__step(30)');
  ok(J(g, `P.laserT === 0 && P.laserSegs.length === 0`), 'and the trigger fires no lance');
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas');

  // a profile that does not hold KHEPRI never fuses
  const h = boot(false);
  h.run(`P.vent = VENT_MAX; ventFire();`); h.run('__step(330)');
  h.run(`P.vent = VENT_MAX; odAbility(3);`); h.run('__step(10)');
  h.run(`P.odFusion.took = 99; P.odFusion.t = P.odFusion.life;`); h.run('__step(2)');
  ok(J(h, `!P.kh`), 'a profile that does not hold KHEPRI never fuses, however it was fed');
  ok(J(h, `khMay() === false`) && J(g, `khMay() === true`), 'held by the profile that holds the skin, and only by it');
  // a dev account (the 'dev' perk) fuses without the skin
  h.run(`Account.admin = true;`);
  ok(J(h, `khMay() === true`), 'a dev account may fuse without holding the skin');
  h.run(`P.vent = VENT_MAX; ventFire();`); h.run('__step(330)');
  h.run(`P.vent = VENT_MAX; odAbility(3);`); h.run('__step(10)');
  h.run(`P.odFusion.took = KH.FUSE_TAKE; P.odFusion.t = P.odFusion.life;`); h.run('__step(2)');
  ok(J(h, `!!P.kh`), 'and a dev account fed enough fuses');
  h.run(`Account.admin = false;`);
  ok(J(h, `khMay() === false`), 'signed out of it, it may not again');
  // not in a duel or co-op, and EMBER only
  ok(J(g, `(() => { const was = PILOTS.length; PILOTS.push({}, {}); const w = khWhyNot(); PILOTS.length = was; return w; })()`) === 'NOT IN CO-OP', 'never in co-op');
  const r = boot(true);
  r.run(`applyChar(CHARS.findIndex(c => c.id === 'runner')); resetGame(); state = 'play'; khDevFuse();`);
  ok(J(r, `!P.kh`), 'FUSE NOW on another hull does nothing');
  ok(J(g, `FREE_ROWS.some(x => x.n === 'KHEPRI: FUSE NOW' && x.dev)`), 'FREEPLAY has KHEPRI: FUSE NOW, for dev accounts only');
}

/* -------------------------------- the chain -------------------------------- */
console.log('· the chain');
{
  const g = boot(true);
  fused(g);
  g.run('__step(5)');
  ok(J(g, `P.kh.sun.held && Math.hypot(P.kh.sun.x - P.x, P.kh.sun.y - P.y) < P.r + P.kh.sun.r + 2`), 'held, the sun rides in his jaws');
  // thrown along the dash, and never further out than the chain
  g.run(`globalThis.__over = 0; globalThis.__d0 = P.x; globalThis.__far = 0; P.dashCh = P.dashMax; __in.dash = true;`);
  g.run(`for (let i = 0; i < 90; i++) { __step(1); const s = P.kh.sun; if (!s.held) __over = Math.max(__over, Math.hypot(s.x - P.x, s.y - P.y) - P.kh.len); __far = Math.max(__far, P.x - __d0); }`);
  const t = J(g, `({ over: __over, far: __far, len: P.kh.len })`);
  ok(t.over < 1.5, 'out on the chain, the sun is never further than its length', t);
  ok(t.far > 200, 'a throw at speed drags him after it, the length of a chain and more (throwing is travelling)', t);
  // it comes home by itself and is caught
  g.run(`__step(360)`);
  ok(J(g, `P.kh.sun.held`), 'left alone, the sun comes home and he catches it');

  // two weights: a heavy sun yanks harder than a light one
  const yank = m => {
    const k = boot(true);
    fused(k);
    k.run(`P.kh.sun.m = ${m}; P.kh.sun.r = KH.R * Math.sqrt(${m} / KH.M); globalThis.__x0 = P.x; P.dashCh = P.dashMax; __in.dash = true;`);
    k.run('__step(40, false)');
    return J(k, `P.x - __x0`);
  };
  const light = yank(J(g, `KH.M`)), heavy = yank(J(g, `KH.M_MAX`));
  ok(heavy > light + 30, 'a heavier sun pulls him further after it than a light one', { light, heavy });
  // flying against it, he holds a light sun back
  {
    const k = boot(true);
    fused(k);
    k.run(`globalThis.__x0 = P.x; P.dashCh = P.dashMax; __in.dash = true;`);
    k.run('__step(12, false)');
    k.run(`__in.mx = -1;`); k.run('__step(28, false)');
    const held = J(k, `P.x - __x0`);
    ok(held < light, 'flying against the throw, he is dragged less', { light, held });
  }
  // a fast catch carries him
  {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 1; s.x = P.x - 200; s.y = P.y; s.vx = 1500; s.vy = 0; P.vx = P.vy = 0;`);
    k.run('__step(12, false)');
    const c = J(k, `({ held: P.kh.sun.held, vx: P.vx })`);
    ok(c.held && c.vx > 300, 'a fast catch: the sun\'s momentum carries him on', c);
  }
  // reeled in: the chain shortens, and a swing goes round faster
  {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 1; P.kh.len = KH.LEN; s.x = P.x + KH.LEN; s.y = P.y; s.vx = 0; s.vy = 900;`);
    k.run('__step(10, false)');
    const v0 = J(k, `Math.hypot(P.kh.sun.vx - P.vx, P.kh.sun.vy - P.vy)`);
    k.run(`__in.held = 'R';`); k.run('__step(18, false)');
    const r = J(k, `({ len: P.kh.len, v: Math.hypot(P.kh.sun.vx - P.vx, P.kh.sun.vy - P.vy), held: P.kh.sun.held })`);
    ok(r.len < J(k, `KH.LEN`) * 0.75, 'the right button held reels the chain in', r);
    ok(r.held || r.v > v0 * 1.1, 'and a swing reeled in goes round faster (or comes home)', { v0, r });
    ok(J(k, `P.kh.len >= P.r + P.kh.sun.r + KH.LEN_MIN - 0.01`), 'reeled all the way, the chain stops short of the sun touching his hull', J(k, `({ len: P.kh.len, r: P.kh.sun.r })`));
    k.run(`__in.held = '';`); k.run('__step(60, false)');
    ok(J(k, `P.kh.len > KH.LEN * 0.95`), 'let go, the chain runs back out');
  }
  // the trigger steers it toward the cursor
  {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = P.x + 120; s.y = P.y; s.vx = 0; s.vy = 0;
      __in.trig = true; __in.ax = P.x + 120; __in.ay = P.y + 400;`);
    k.run('__step(15, false)');
    ok(J(k, `P.kh.sun.y - P.y`) > 40, 'the trigger steers the sun toward the cursor');
  }
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas');
}

/* --------------------------------- the sun --------------------------------- */
console.log('· the sun');
{
  const g = boot(true);
  fused(g);
  const id = dummy(g, 'P.x + 150', 'P.y');
  g.run(`globalThis.__e = enemies.find(e => e.id === ${id}); P.dashCh = P.dashMax; __in.dash = true;`);
  g.run('__step(20)');
  const hit = J(g, `({ took: 1e6 - __e.hp, heat: P.kh.heat })`);
  ok(hit.took > 20, 'thrown, it hurts what it meets', hit);
  ok(hit.heat > 0, 'and the impact buys heat', hit);
  // resting on a body, it only burns
  g.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = __e.x - __e.r - s.r + 2; s.y = __e.y; s.vx = s.vy = 0; __e.vx = __e.vy = 0; __e.kbx = __e.kby = 0;
    globalThis.__h0 = __e.hp; P.x = s.x - 100; P.y = s.y; P.vx = P.vy = 0;`);
  g.run('__step(1, false)');
  ok(J(g, `__h0 - __e.hp`) < 5, 'resting on a body it only burns it', J(g, `__h0 - __e.hp`));
  // a boss: it comes off it
  g.run(`enemies.length = 0; const b = spawnEnemy('boss', P.x + 260, P.y, { boss: 'warden' }); b.spd = 0; b.atkT = 1e9; b.cd = 1e9; globalThis.__b = b;
    const s = P.kh.sun; s.held = false; s.free = 0; s.x = b.x - b.r - s.r - 30; s.y = b.y; s.vx = 1200; s.vy = 0; P.x = s.x - 60;`);
  g.run('__step(4, false)');
  ok(J(g, `P.kh.sun.vx < 0 && __b.hp < __b.maxHp`), 'it comes off a boss, and hurts it doing so');
  // rounds: eaten
  g.run(`enemies.length = 0; P.x = (arena.x0 + arena.x1) / 2; P.y = (arena.y0 + arena.y1) / 2; P.vx = P.vy = 0;
    P.kh.heat = 0; const s = P.kh.sun; s.held = true; khHoldSun();
    ebullets.push({ x: s.x + 30, y: s.y, vx: -400, vy: 0, r: 5, dmg: 10, life: 3, col: '#f00' });`);
  g.run('__step(6, false)');
  ok(J(g, `ebullets.length === 0 && P.kh.heat > 0`), 'a round meeting the sun goes into it, and that buys heat too', J(g, `({ n: ebullets.length, heat: P.kh.heat })`));
  // heat bleeds once the grace is out
  g.run(`P.kh.heat = 50; P.kh.hold = 0;`); g.run('__step(60, false)');
  ok(J(g, `P.kh.heat < 50 && P.kh.heat > 40`), 'heat bleeds, slowly, once nothing has bought any for a while', J(g, `({ heat: P.kh.heat, held: P.kh.sun.held })`));
  // a body it kills makes it heavier
  g.run(`const s = P.kh.sun; s.m = KH.M; s.held = true; enemies.length = 0;`);
  dummy(g, 'P.x + 150', 'P.y', 5, 'grunt');
  g.run(`P.dashCh = P.dashMax; __in.dash = true;`); g.run('__step(20, false)');
  ok(J(g, `P.kh.sun.m > KH.M && P.kh.sun.r > KH.R`), 'a body it kills makes it heavier, and bigger');
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas');
}

/* -------------------------------- momentum --------------------------------- */
console.log('· momentum');
{
  // the sun, flying at a body standing still: what it passes on, by weight
  const knock = type => {
    const k = boot(true);
    fused(k);
    const id = dummy(k, 'P.x + 400', 'P.y', 1e6, type);
    k.run(`globalThis.__e = enemies.find(e => e.id === ${id}); const s = P.kh.sun; s.held = false; s.free = 0;
      s.x = __e.x - __e.r - s.r - 20; s.y = __e.y; s.vx = 1300; s.vy = 0; P.x = s.x - 60; P.y = s.y; P.vx = P.vy = 0;`);
    // the sun's speed just before and just after the step it met the body
    k.run(`globalThis.__fly = 0; globalThis.__sv = null; for (let i = 0; i < 4; i++) { const v0 = P.kh.sun.vx; __step(1, false);
      if (__e.khFly) { __fly = Math.max(__fly, Math.hypot(__e.khFly.vx, __e.khFly.vy)); if (__sv === null) __sv = [v0, P.kh.sun.vx]; } }`);
    return J(k, `({ fly: Math.round(__fly), sun: __sv && Math.round(__sv[1] / __sv[0] * 1300), hurt: Math.round(1e6 - __e.hp) })`);
  };
  const g1 = knock('grunt'), b1 = knock('brute');
  ok(g1.fly > 1300, 'a small body it hits flies, faster than the sun came in', g1);
  ok(g1.sun > 1100, 'and the sun ploughs on through it, barely slowed', g1);
  ok(b1.sun < g1.sun && b1.fly < g1.fly, 'a big body takes more out of it, and flies slower', { grunt: g1, brute: b1 });

  const g = boot(true);
  fused(g);
  // a flying body is a missile: what it meets is hurt and sent on
  const a = dummy(g, 'P.x + 200', 'P.y + 300', 1e6, 'grunt'), b = dummy(g, 'P.x + 360', 'P.y + 300', 1e6, 'grunt');
  g.run(`globalThis.__a = enemies.find(e => e.id === ${a}); globalThis.__b = enemies.find(e => e.id === ${b}); P.kh.sun.held = true;
    khLaunch(__a, 1500, 0);`);
  g.run(`globalThis.__bf = 0; for (let i = 0; i < 12; i++) { __step(1, false); if (__b.khFly) __bf = 1; }`);
  const m = J(g, `({ a: 1e6 - __a.hp, b: 1e6 - __b.hp, bFlew: __bf })`);
  ok(m.b > 0 && m.bFlew, 'a flying body hurts what it meets and sends it on (a cradle through a crowd)', m);
  ok(m.a > 0, 'and takes a blow back itself', m);
  // a wall crushes it
  g.run(`enemies.length = 0; P.x = (arena.x0 + arena.x1) / 2; P.y = (arena.y0 + arena.y1) / 2;`);
  const w = dummy(g, 'arena.x1 - 200', 'P.y + 300', 1e6, 'grunt');
  g.run(`globalThis.__w = enemies.find(e => e.id === ${w}); khLaunch(__w, 1800, 0);`);
  g.run('__step(12, false)');
  const crush = J(g, `({ hurt: 1e6 - __w.hp, vx: __w.khFly ? __w.khFly.vx : null, daze: __w.suDaze })`);
  ok(crush.hurt > J(g, `KH.HIT * 1.5`), 'a wall crushes a flying body: a blow as hard as the sun\'s at that speed', crush);
  ok(crush.vx === null || crush.vx < 0, 'and it comes back off the wall', crush);
  // where it lands it is down a moment
  g.run(`__step(90, false)`);
  ok(J(g, `!__w.khFly`), 'a flying body slows and lands');
  g.run(`khLaunch(__w, 600, 0);`); g.run(`for (let i = 0; i < 120 && __w.khFly; i++) __step(1, false);`);
  ok(J(g, `!__w.khFly && __w.suDaze > 0`), 'and is down a moment where it lands', J(g, `({ fly: !!__w.khFly, daze: __w.suDaze })`));
  // too heavy to move: a boss crushes it too, and is hurt by it
  g.run(`enemies.length = 0; const b = spawnEnemy('boss', P.x + 400, P.y, { boss: 'warden' }); b.spd = 0; b.atkT = 1e9; b.cd = 1e9; globalThis.__boss = b;`);
  const c = dummy(g, 'P.x + 150', 'P.y', 1e6, 'grunt');
  g.run(`globalThis.__c = enemies.find(e => e.id === ${c}); globalThis.__bh = __boss.hp; khLaunch(__c, 1800, 0);`);
  g.run('__step(12, false)');
  const bc = J(g, `({ boss: __bh - __boss.hp, body: 1e6 - __c.hp, bossFlew: !!__boss.khFly })`);
  ok(bc.boss > 0 && bc.body > bc.boss && !bc.bossFlew, 'thrown at a boss: the boss is hurt and stays, the body is crushed against it', bc);

  // the chain, taut and sweeping, strikes what it passes and throws it off
  {
    const k = boot(true);
    fused(k);
    const id = dummy(k, `P.x + 150`, `P.y + 60`, 1e6, 'grunt');
    k.run(`globalThis.__e = enemies.find(e => e.id === ${id}); const s = P.kh.sun; s.held = false; s.free = 0; P.kh.len = KH.LEN;
      s.x = P.x + KH.LEN; s.y = P.y; s.vx = 0; s.vy = 1300; P.vx = P.vy = 0;`);
    k.run('__step(6, false)');
    const ch = J(k, `({ hurt: 1e6 - __e.hp, flew: !!__e.khFly || __e.suDaze > 0 })`);
    ok(ch.hurt > 0 && ch.flew, 'the chain, taut and swinging, strikes what it sweeps through and throws it off', ch);
  }
  {
    const k = boot(true);
    fused(k);
    const id = dummy(k, `P.x + 60`, `P.y + 15`, 1e6, 'grunt');
    k.run(`globalThis.__e = enemies.find(e => e.id === ${id}); const s = P.kh.sun; s.held = false; s.free = 0; P.kh.len = KH.LEN;
      s.x = P.x + 200; s.y = P.y; s.vx = 0; s.vy = 1300; P.vx = P.vy = 0;`);
    k.run('__step(3, false)');
    ok(J(k, `1e6 - __e.hp`) === 0, 'a slack chain only hangs', J(k, `({ hurt: 1e6 - __e.hp, d: Math.hypot(P.kh.sun.x - P.x, P.kh.sun.y - P.y) })`));
  }
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas', J(g, `__errs`));
}

/* -------------------------------- physics ---------------------------------- */
console.log('· physics');
{
  // inertia: his engine adds, and turns him, and never takes away what goes his way
  {
    const k = boot(true);
    fused(k);
    k.run(`P.vx = 900; P.vy = 0; __in.mx = 1;`); k.run('__step(10, false)');
    ok(J(k, `P.vx`) > 700, 'held his way, his engine never brakes the speed he has (the excess only bleeds off)', J(k, `P.vx`));
    k.run(`P.vx = 600; P.vy = 0; __in.mx = 0;`); k.run('__step(30, false)');
    ok(J(k, `P.vx`) > 150, 'let go, he glides', J(k, `P.vx`));
    k.run(`P.vx = 600; P.vy = 0; __in.mx = -1;`); k.run('__step(30, false)');
    ok(J(k, `P.vx`) < 0, 'held against it, his engine turns him round', J(k, `P.vx`));
  }
  // the chain draws both ends; his engine braces him against what it can match
  const pull = c => {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = P.x + 250; s.y = P.y; s.vx = s.vy = 0; P.kh.c = ${c ? 'KH.C_T' : 0};
      P.vx = P.vy = 0; globalThis.__p0 = P.x; globalThis.__s0 = s.x;`);
    k.run('__step(15, false)');
    return J(k, `({ him: P.x - __p0, sun: __s0 - P.kh.sun.x })`);
  };
  const g = boot(true);
  const still = pull(false), hauled = pull(true);
  ok(still.sun > 5, 'the chain draws the sun to him', still);
  ok(Math.abs(still.him) < 1, 'and his engine holds him against a pull it can match (a steady pivot)', still);
  ok(hauled.him > 5, 'a pull past his engine drags him (C open: a third of his engine, almost weightless)', hauled);
  // energy: a spin left alone runs down; the faster, the more of it the air takes; the trigger leading it keeps it up
  const spin = (v, lead) => {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 0; P.kh.len = KH.LEN; s.x = P.x + KH.LEN; s.y = P.y; s.vx = 0; s.vy = ${v}; P.vx = P.vy = 0;`);
    k.run(`for (let i = 0; i < 120; i++) { const s = P.kh.sun; if (${lead}) { __in.trig = true; __in.ax = s.x + s.vx * 0.3; __in.ay = s.y + s.vy * 0.3; } __step(1, false); }`);
    return J(k, `Math.hypot(P.kh.sun.vx - P.vx, P.kh.sun.vy - P.vy)`) / v;
  };
  const slow = spin(700, false), mid = spin(1300, false), fast = spin(1800, false), led = spin(1300, true);
  ok(mid < 0.97 && mid > 0.2, 'left alone, a spin runs down by itself (the air, the chain\'s give)', { kept: mid });
  ok(fast < mid && mid < slow, 'and the faster it goes, the more of its speed it loses (the square of it)', { slow, mid, fast });
  ok(led > mid, 'the trigger leading it keeps a spin going faster for longer', { alone: mid, led });
  // the trigger held, his jaws are shut
  const pass = trig => {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 1; s.x = P.x + 200; s.y = P.y; s.vx = -1300; s.vy = 0; P.vx = P.vy = 0;
      __in.trig = ${trig}; __in.ax = P.x - 600; __in.ay = P.y; globalThis.__min = 1e9; globalThis.__held = false;`);
    k.run(`for (let i = 0; i < 20; i++) { __step(1, false); const s = P.kh.sun; __held = __held || s.held; __min = Math.min(__min, Math.hypot(s.x - P.x, s.y - P.y)); }`);
    return J(k, `({ held: __held, min: Math.round(__min), reach: Math.round(P.r + P.kh.sun.r + 2) })`);
  };
  const shut = pass(true), open = pass(false);
  ok(!shut.held && shut.min < shut.reach, 'the trigger held, his jaws are shut: the sun passes under him with its energy', shut);
  ok(open.held, 'let go, it reaches him and he picks it up', open);
  // a throw is on top of what he has; a bat keeps what it has
  {
    const k = boot(true);
    fused(k);
    k.run(`P.vx = 500; P.vy = 0; P.ang = 0; P.dashCh = P.dashMax; __in.dash = true; __in.mx = 1;`); k.run('__step(1, false)');
    ok(J(k, `P.kh.sun.vx`) > J(k, `KH.THROW`) + 300, 'a throw is on top of the speed he already has', J(k, `P.kh.sun.vx`));
  }
  {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 1; s.x = P.x + 60; s.y = P.y; s.vx = -2000; s.vy = 0; P.vx = P.vy = 0;
      P.dashCh = P.dashMax; __in.dash = true; __in.mx = 0; __in.my = -1;`);
    k.run('__step(2, false)');
    const b = J(k, `({ vx: Math.round(P.kh.sun.vx), vy: Math.round(P.kh.sun.vy) })`);
    ok(-b.vy > 1700 && Math.abs(b.vx) < 400, 'a bat sends it along the dash with all the speed it had', b);
  }
  // a blow is the energy it lands with
  {
    const k = boot(true);
    fused(k);
    const id = dummy(k, 'P.x + 600', 'P.y');
    const r = J(k, `(() => { const e = enemies.find(e => e.id === ${id}); let h = e.hp; khBlow(e, 600, KH.M, e.x, e.y); const a = h - e.hp; h = e.hp; khBlow(e, 1200, KH.M, e.x, e.y); return [a, h - e.hp]; })()`);
    ok(Math.abs(r[1] / r[0] - 4) < 0.05, 'a blow is its energy: twice as fast lands four times as hard', r);
  }
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas');
}

/* ------------------------------- his cards --------------------------------- */
console.log('· his cards');
{
  const take = (k, id, n = 1) => k.run(`for (let i = 0; i < ${n}; i++) applyUpgrade(UPGRADES.find(u => u.id === '${id}'));`);
  {
    const k = boot(true);
    const before = J(k, `offerPool().pool.map(u => u.id)`);
    ok(before.length && !before.some(id => id.startsWith('kh_')), 'EMBER before the fusion is never dealt one of his', before.filter(id => id.startsWith('kh_')));
    fused(k);
    const after = J(k, `offerPool().pool.map(u => u.id)`), hull = J(k, `KH_HULL_IDS`);
    ok(after.every(id => id.startsWith('kh_') || hull.includes(id)) && ['kh_links', 'kh_thrust', 'kh_dynamo'].every(id => after.includes(id)),
       'fused, he is dealt his own cards and the hull\'s, never the lance\'s', after);
    k.run(`P.chip = true;`);
    ok(J(k, `chipPool().every(u => u.khepri || KH_HULL_IDS.includes(u.id))`), 'and the Record Chip deals his too');
    ok(J(k, `!UPGRADES.filter(x => !x.lock && !x.pilot).some(u => u.khepri)`), 'and a full codex never owes them (one pilot\'s own, as STITCHES\')');
  }
  // Extra Links: a longer chain, all the way out
  {
    const k = boot(true);
    fused(k);
    take(k, 'kh_links', 4);
    k.run(`P.dashCh = P.dashMax; __in.dash = true; globalThis.__far = 0;`);
    k.run(`for (let i = 0; i < 40; i++) { const s = P.kh.sun; __step(1, false); __far = Math.max(__far, Math.hypot(s.x - P.x, s.y - P.y)); }`);
    ok(J(k, `__far`) > J(k, `KH.LEN * 1.4`), 'Extra Links: the chain lets the sun out further', J(k, `({ far: Math.round(__far), len: Math.round(khLenMax(P.kh)) })`));
  }
  // Wing Muscle: he turns round sooner
  const turn = n => { const k = boot(true); fused(k); if (n) take(k, 'kh_thrust', n); k.run(`P.vx = 600; P.vy = 0; __in.mx = -1;`); k.run('__step(10, false)'); return J(k, `P.vx`); };
  const t0 = turn(0), t5 = turn(5);
  ok(t5 < t0 - 100, 'Wing Muscle: more thrust, he turns round sooner', { without: Math.round(t0), with: Math.round(t5) });
  // the Dynamo: energy into the sun (a spin round him on the taut chain, no hands on it)
  const spinFor = (cards, steps) => {
    const k = boot(true);
    fused(k);
    for (const [id, n] of cards) take(k, id, n);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 0; P.kh.len = khLenMax(P.kh); s.x = P.x + P.kh.len; s.y = P.y; s.vx = 0; s.vy = 1300; P.vx = P.vy = 0; globalThis.__top = 0;`);
    k.run(`for (let i = 0; i < ${steps}; i++) { const s = P.kh.sun; __step(1, false); __top = Math.max(__top, Math.hypot(s.vx, s.vy)); }`);
    return J(k, `({ now: Math.round(Math.hypot(P.kh.sun.vx, P.kh.sun.vy)), top: Math.round(__top), him: Math.round(Math.hypot(P.vx, P.vy)) })`);
  };
  const plain = spinFor([], 120), dyn = spinFor([['kh_dynamo', 5]], 120);
  ok(dyn.now > 1300 && dyn.now > plain.now * 1.5, 'the Dynamo: the sun drives itself, and a spin left alone keeps up its speed', { plain, dynamo: dyn });
  ok(plain.him < 5 && dyn.him < 5, 'and his engine holds him still as the pivot', { plain: plain.him, dynamo: dyn.him });
  // Rubber Core: walls give back all of it
  {
    const k = boot(true);
    fused(k);
    take(k, 'kh_rubber', 4);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = arena.x1 - s.r - 4; s.y = (arena.y0 + arena.y1) / 2; s.vx = 1000; s.vy = 0; P.x = s.x - 100; P.y = s.y; P.vx = P.vy = 0;`);
    k.run('__step(1, false)');
    ok(J(k, `P.kh.sun.vx`) < -950, 'Rubber Core: off a wall with all its speed', J(k, `P.kh.sun.vx`));
  }
  // after a bunch of upgrades: really fast, and bouncing about
  const BUILD = [['kh_dynamo', 5], ['kh_polish', 4], ['kh_rubber', 4], ['kh_top', 3], ['kh_perpetual', 1], ['kh_thrust', 5], ['kh_shell', 3]];
  const built = spinFor(BUILD, 300);
  ok(built.top > 2300, 'a spin build (the energy, and the engine and weight to hold it) spins past anything a plain sun could reach', built);
  {
    const k = boot(true);
    fused(k);
    for (const [id, n] of BUILD) take(k, id, n);
    // in a corner, the trigger held on him (jaws shut, and a pull toward him that takes nothing from it)
    // counted on whichever draws the moments: the art (khepri-art/), or its stand-in
    k.run(`globalThis.__hits = 0; const T = typeof KH_ART.fx === 'function' ? KH_ART : KH_STAND, f = T.fx; T.fx = (kind, K, o) => { if (kind === 'wall' || kind === 'snap') __hits++; return f(kind, K, o); };
      P.x = arena.x0 + 160; P.y = arena.y0 + 160; P.vx = P.vy = 0;
      const s = P.kh.sun; s.held = false; s.free = 0; s.x = P.x + 150; s.y = P.y; s.vx = 0; s.vy = 1300; __in.trig = true;`);
    k.run(`for (let i = 0; i < 300; i++) { __in.ax = P.x; __in.ay = P.y; __step(1, false); }`);
    ok(J(k, `__hits`) >= 6, 'and it ricochets: off the walls and the chain\'s end, again and again', J(k, `__hits`));
  }
  // Heavy Carapace and Dense Core: the weights
  {
    const k = boot(true);
    fused(k);
    take(k, 'kh_core', 3); take(k, 'kh_shell', 3);
    k.run('__step(5, false)');
    ok(J(k, `Math.abs(P.kh.sun.m - (KH.M + 0.9)) < 1e-6 && P.kh.sun.r > KH.R && khMB(P.kh) === KH.MB + 1.5`),
       'Dense Core and Heavy Carapace: a heavier, bigger sun at rest, and a heavier him', J(k, `({ m: P.kh.sun.m, r: P.kh.sun.r, mb: khMB(P.kh) })`));
  }
}

/* -------------------------------- the moves -------------------------------- */
console.log('· the moves');
{
  const g = boot(true);
  fused(g);
  g.run(`P.kh.heat = 100;`);
  g.run(`__in.press = ['z'];`); g.run('__step(2)');
  ok(J(g, `P.kh.z > 0 && P.kh.heat === 100 - KH.Z_COST`), 'Z: THE ROLLED SUN spins it, for its heat');
  // in flight it bends toward the cursor
  g.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = P.x + 60; s.y = P.y; s.vx = 900; s.vy = 0; __in.ax = P.x + 60; __in.ay = P.y + 900;`);
  g.run('__step(10, false)');
  ok(J(g, `P.kh.sun.vy > 300`), 'spinning, it bends toward the cursor in flight');
  // and rides a wall
  g.run(`const s = P.kh.sun; s.x = arena.x1 - s.r - 2; s.y = (arena.y0 + arena.y1) / 2; s.vx = 800; s.vy = 600; P.x = s.x - 100; P.y = s.y; __in.ax = s.x; __in.ay = s.y + 600; globalThis.__sp0 = Math.hypot(s.vx, s.vy);`);
  g.run('__step(1, false)');
  ok(J(g, `Math.hypot(P.kh.sun.vx, P.kh.sun.vy) > __sp0 * 0.85 && P.kh.sun.vx <= 0.01`), 'and rides a wall, its push into it turned along it');
  // X: impacts shed a brood that bites
  g.run(`P.kh.heat = 100; P.kh.z = 0; __in.press = ['x']; enemies.length = 0;`); g.run('__step(2)');
  ok(J(g, `P.kh.x > 0`), 'X: THE BROOD, lit');
  g.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = arena.x0 + 200; s.y = (arena.y0 + arena.y1) / 2; s.vx = -1400; s.vy = 0; P.x = s.x + 60; P.y = s.y;`);
  // the brood fans out either side of the sun's heading: a body on each side of it
  const bid = dummy(g, 'arena.x0 + 380', '(arena.y0 + arena.y1) / 2 + 140'), bid2 = dummy(g, 'arena.x0 + 380', '(arena.y0 + arena.y1) / 2 - 140');
  g.run(`globalThis.__most = 0; for (let i = 0; i < 14; i++) { __step(1, false); __most = Math.max(__most, P.kh.brood.length); }`);
  ok(J(g, `__most > 0`), 'every impact sheds small suns', J(g, `__most`));
  g.run('__step(100)');
  ok(J(g, `enemies.find(e => e.id === ${bid}).hp < 1e6 || enemies.find(e => e.id === ${bid2}).hp < 1e6`), 'and they bite what they reach');
  // C: lighter, it carries him further
  const drag = c => {
    const k = boot(true);
    fused(k);
    k.run(`P.kh.heat = 100; ${c ? `__in.press = ['c'];` : ''}`); k.run('__step(2, false)');
    k.run(`globalThis.__x0 = P.x; P.dashCh = P.dashMax; __in.dash = true;`); k.run('__step(60, false)');
    return J(k, `P.x - __x0`);
  };
  const plain = drag(false), wings = drag(true);
  ok(wings > plain + 40, 'C: THE ELYTRA, almost weightless, the sun carries him further', { plain, wings });
  // a dash into it in flight bats it on
  {
    const k = boot(true);
    fused(k);
    k.run(`const s = P.kh.sun; s.held = false; s.free = 1; s.x = P.x + 40; s.y = P.y; s.vx = 0; s.vy = 0; __in.mx = 1; P.dashCh = P.dashMax; __in.dash = true;`);
    k.run('__step(6, false)');
    const b = J(k, `({ held: P.kh.sun.held, vx: P.kh.sun.vx })`);
    ok(!b.held && b.vx > 600, 'a dash into the sun in flight bats it on', b);
  }
  // not hot enough: nothing
  g.run(`P.kh.heat = 10; P.kh.c = 0; __in.press = ['c'];`); g.run('__step(2)');
  ok(J(g, `P.kh.c === 0 && P.kh.heat <= 10`), 'not hot enough, a move does nothing and costs nothing');
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas');
}

/* --------------------------------- REBIRTH --------------------------------- */
console.log('· REBIRTH');
{
  const g = boot(true);
  fused(g);
  g.run(`P.maxHp = 100; P.hp = 10; P.iframe = 0; P.shield = 0; P.revive = 0; P.kh.sun.held = true; hurtPlayer(50);`);
  const r = J(g, `({ hp: P.hp, gone: P.kh.sun.gone, held: P.kh.sun.held, reborn: P.kh.reborn, iframe: P.iframe })`);
  ok(r.hp === 10 && r.gone > 0 && !r.held && r.reborn === 1, 'a killing blow with the sun held breaks the sun instead', r);
  ok(r.iframe > 1, 'and leaves him a moment untouchable', r);
  g.run(`P.iframe = 0; hurtPlayer(5);`);
  ok(J(g, `P.hp`) === 5, 'a blow that does not kill lands as ever', J(g, `P.hp`));
  g.run(`P.iframe = 0; hurtPlayer(50);`);
  ok(J(g, `P.hp <= 0 || state === 'dead' || P.kh.reborn === 1`) && J(g, `P.kh.reborn`) === 1, 'without a sun, the killing blow lands');
  // and the sun grows back
  const g2 = boot(true);
  fused(g2);
  g2.run(`P.maxHp = 100; P.hp = 10; P.iframe = 0; P.shield = 0; hurtPlayer(50);`);
  g2.run(`__step(Math.ceil(KH.REGROW * 60) + 4, false)`);
  ok(J(g2, `P.kh.sun.gone === 0 && P.kh.sun.held`), 'and in time the sun grows back, in his jaws');
  ok(!errs(g).length && !errs(g2).length, 'nothing threw, and nothing was left set on the canvas');
}

/* ------------------------------- the swallow ------------------------------- */
console.log('· the swallow');
{
  const g = boot(true);
  fused(g);
  // a crowd, a splitter, a revenant, two ordinary bosses, THE OTHER, and stand-ins for the three spared
  g.run(`globalThis.__ids = {};
    const at = (k, a, d) => [P.x + Math.cos(a) * d, P.y + Math.sin(a) * d];
    for (let i = 0; i < 10; i++) { const [x, y] = at(0, i * 0.6, 220 + i * 25); spawnEnemy('grunt', x, y, { elite: false }); }
    { const [x, y] = at(0, 2, 300); spawnEnemy('splitter', x, y, { elite: false }); }
    { const [x, y] = at(0, 3, 320); spawnEnemy('revenant', x, y, { elite: false }); }
    { const [x, y] = at(0, 4, 420); __ids.warden = spawnEnemy('boss', x, y, { boss: 'warden' }).id; }
    { const [x, y] = at(0, 5, 420); __ids.forge = spawnEnemy('boss', x, y, { boss: 'forgeheart' }).id; }
    { const [x, y] = at(0, 1, 420); __ids.other = spawnEnemy('boss', x, y, { boss: 'theother' }).id; }
    for (const k of ['root', 'founder', 'amalgam']) {
      const e = spawnEnemy('grunt', P.x + 500, P.y + 200, { elite: false }); e.spd = 0; e.dmg = 0; e.cd = 1e9; e.atkT = 1e9;
      if (k === 'amalgam') e.amalPart = 'core'; else e.boss = k;
      __ids[k] = e.id;
    }
    for (let i = 0; i < 6; i++) ebullets.push({ x: P.x + 300, y: P.y + i * 20, vx: -10, vy: 0, r: 5, dmg: 10, life: 30, col: '#f00', khOld: 1 });
    bossAlive = true; P.kh.heat = 100; __in.press = ['v'];`);
  g.run('__step(2)');
  ok(J(g, `!!P.kh.sw && P.kh.heat === 0`), 'V: THE SWALLOW takes all the heat');
  ok(J(g, `slowmo <= 0.05`), 'and holds the room');
  g.run(`P.iframe = 0; globalThis.__hp0 = P.hp; hurtPlayer(500);`);
  ok(J(g, `P.hp === __hp0`), 'nothing lands on him while it plays');
  ok(J(g, `enemies.filter(e => !e.dead).length`) > 12, 'nothing has gone before the burst');
  g.run(`__step(Math.ceil(KH.V_HOLD * 60) + 2)`);
  const b = J(g, `(() => {
    const by = id => enemies.find(e => e.id === id);
    const alive = id => { const e = by(id); return !!e && !e.dead; };
    return { live: enemies.filter(e => !e.dead && !e.hacked).map(e => e.boss || e.type + (e.amalPart ? ':amal' : '')),
      warden: alive(__ids.warden), forge: alive(__ids.forge), root: alive(__ids.root), founder: alive(__ids.founder), amal: alive(__ids.amalgam),
      other: by(__ids.other) ? { dead: by(__ids.other).dead, hp: by(__ids.other).hp, fin: !!(by(__ids.other).finale || by(__ids.other).virus) } : null,
      rounds: ebullets.filter(b => b.khOld).length, gone: P.kh.sun.gone, burst: P.kh.sw && P.kh.sw.burst, killed: P.kh.sw && P.kh.sw.killed };
  })()`);
  ok(b.burst && !b.warden && !b.forge, 'the burst: every ordinary boss is gone', b);
  ok(b.root && b.founder && b.amal, 'ROOT, THE FOUNDER and THE AMALGAM stand through it', b);
  ok(b.live.every(k => ['root', 'founder', 'grunt:amal', 'theother'].includes(k)), 'and nothing else stands, what the dead left behind included', b.live);
  ok(b.rounds === 0, 'every round in the air goes with them', b.rounds);
  ok(b.gone > 0, 'the sun is gone into him', b.gone);
  g.run('__step(20)');
  ok(J(g, `(() => { const e = enemies.find(e => e.id === __ids.other); return !e || e.dead || !!(e.finale || e.virus); })()`), 'THE OTHER is put on its ending (its finale, or the infection)');
  g.run(`__step(Math.ceil((KH.V_T - KH.V_HOLD) * 60) + 4)`);
  ok(J(g, `!P.kh.sw && slowmo === 1`), 'and the room moves again once it has played');
  ok(J(g, `P.kh.sun.gone > 0`), 'no sun until it grows back');
  g.run(`P.kh.heat = 100; __in.press = ['v'];`); g.run('__step(2)');
  ok(J(g, `!P.kh.sw && P.kh.heat === 100`), 'no swallow without a sun, and nothing spent');
  ok(!errs(g).length, 'nothing threw, and nothing was left set on the canvas', J(g, `__errs`));

  // THE UNWRITTEN: written out, its own way
  const u = boot(true);
  fused(u);
  u.run(`startUnwritten();`);
  u.run('__step(200)');
  const has = J(u, `!!unwritten`);
  ok(has, 'THE UNWRITTEN is up');
  u.run(`P.kh.heat = 100; P.kh.sun.gone = 0; P.kh.sun.held = true; __in.press = ['v'];`);
  u.run(`__step(Math.ceil(KH.V_HOLD * 60) + 4)`);
  ok(J(u, `!unwritten && RUN.trueEnd === true`), 'the burst writes THE UNWRITTEN\'s last line: it ends its own way');
  ok(!errs(u).length, 'nothing threw, and nothing was left set on the canvas', J(u, `__errs`));
}

/* -------------------------------- the wire --------------------------------- */
console.log('· the wire');
{
  const g = boot(true);
  const r = J(g, `(() => { const a = lsCanon(Object.assign(newInput(), { held: 'R', ax: 100, ay: 100 })); const b = lsCanon(Object.assign(newInput(), { held: 'zR', ax: 100, ay: 100 })); return [a.held, b.held]; })()`);
  ok(r[0] === 'R' && r[1] === 'zR', '\'R\' held travels in an input record, beside an outside pilot\'s keys', r);
}

/* --------------------------------- the art --------------------------------- */
console.log('· the art');
// one run that reaches every hook: the fusion's beat, C, X, a throw, a body knocked into a wall, then V
const artRun = g => {
  fused(g);
  g.run(`P.kh.fuseT = KH.FUSE_T;`); g.run('__step(20)');
  g.run(`P.kh.fuseT = 0; P.kh.heat = 100; __in.press = ['c'];`); g.run('__step(2)');
  g.run(`P.kh.heat = 100; __in.press = ['x'];`); g.run('__step(2)');
  g.run(`P.dashCh = P.dashMax; __in.dash = true;`); g.run('__step(40)');
  g.run(`const s = P.kh.sun; s.held = false; s.free = 0; s.x = arena.x0 + 260; s.y = (arena.y0 + arena.y1) / 2; s.vx = -1400; s.vy = 0; P.x = s.x + 150; P.y = s.y; P.kh.x = KH.X_T;`);
  dummy(g, 'arena.x0 + 160', '(arena.y0 + arena.y1) / 2', 1e6, 'grunt');   // knocked into the wall: flung, crushed
  g.run('__step(20)');
  g.run(`P.kh.heat = 100; P.kh.sun.gone = 0; P.kh.sun.held = true; __in.press = ['v'];`); g.run(`__step(Math.ceil(KH.V_T * 60) + 4)`);
};
{
  // the art itself (khepri-art/, lifted): every hook it has drew, and none of them threw
  const g = boot(true);
  const hooks = J(g, `Object.keys(KH_ART).filter(k => typeof KH_ART[k] === 'function')`);
  ok(hooks.length >= 14, 'the art is lifted: ' + hooks.length + ' hooks (' + hooks.join(', ') + ')', hooks);
  g.run(`globalThis.__art = {}; for (const k of Object.keys(KH_ART)) { const f = KH_ART[k]; if (typeof f === 'function') KH_ART[k] = (...a) => { __art[k] = (__art[k] || 0) + 1; return f(...a); }; }`);
  artRun(g);
  const drew = J(g, `__art`), missing = hooks.filter(k => !drew[k]);
  ok(!missing.length, 'every art hook drew (' + Object.keys(drew).join(', ') + ')', missing);
  ok(J(g, `Object.keys(KH_LOOK.bad).length === 0`), 'no art hook threw (none fell back to its stand-in)', J(g, `KH_LOOK.bad`));
  ok(!errs(g).length, 'nothing threw out of the frame, and nothing was left set on the canvas', J(g, `__errs`));
}
{
  // the stand-ins, with the art taken out: each one still draws, so any hook can fall back
  const g = boot(true);
  g.run(`for (const k of Object.keys(KH_ART)) if (typeof KH_ART[k] === 'function') delete KH_ART[k];`);
  g.run(`globalThis.__drew = {}; for (const k of Object.keys(KH_STAND)) { const f = KH_STAND[k]; KH_STAND[k] = (...a) => { __drew[k] = (__drew[k] || 0) + 1; return f(...a); }; }`);
  artRun(g);
  const drew = J(g, `__drew`), missing = Object.keys(J(g, `Object.fromEntries(Object.keys(KH_STAND).map(k => [k, 1]))`)).filter(k => !drew[k]);
  ok(!missing.length, 'every stand-in drew (' + Object.keys(drew).join(', ') + ')', missing);
  // a hook that throws: its stand-in draws from then on, and nothing else notices
  g.run(`KH_ART.sun = () => { throw new Error('a broken sun'); }; P.kh.sun.gone = 0; P.kh.sun.held = true; __drew.sun = 0;`);
  g.run('__step(10)');
  ok(J(g, `KH_LOOK.bad.sun === true && __drew.sun > 0`), 'a hook that throws falls back to its stand-in');
  ok(!errs(g).length, 'nothing threw out of the frame, and nothing was left set on the canvas', J(g, `__errs`));
}

/* -------------------------------- in step ---------------------------------- */
console.log('· in step');
{
  const PRINT = `JSON.stringify([simRngState, simTick, Math.round(score), [P.x, P.y, P.vx, P.vy, P.hp].map(v => Math.round(v * 1000)),
    P.kh ? [Math.round(P.kh.heat * 1000), P.kh.sun.held, Math.round(P.kh.sun.x * 1000), Math.round(P.kh.sun.y * 1000), Math.round(P.kh.len * 1000), P.kh.brood.length, P.kh.sw ? Math.round(P.kh.sw.t * 1000) : -1] : null,
    enemies.filter(e => !e.dead).map(e => [e.type, Math.round(e.x), Math.round(e.y), Math.round(e.hp)])])`;
  const play = () => {
    const g = boot(true, 23);
    g.run(`betweenWaves = 0.5; spawnT = 0; spawnBudget = 5;`);
    fused(g);
    g.run(`betweenWaves = 0.5; spawnBudget = 8;`);
    const out = [];
    for (let k = 0; k < 2400; k++) {
      g.run(`__in.mx = ${[1, 0, -1, 0][Math.floor(k / 90) % 4]}; __in.my = ${[0, 1, 0, -1][Math.floor(k / 90) % 4]};
        __in.trig = ${k % 240 < 120}; __in.held = '${k % 300 < 70 ? 'R' : ''}'; __in.ax = P.x + ${Math.round(Math.cos(k * 0.05) * 300)}; __in.ay = P.y + ${Math.round(Math.sin(k * 0.05) * 300)};
        ${k % 61 === 0 ? 'P.dashCh = P.dashMax; __in.dash = true;' : ''}
        ${k % 150 === 75 ? `P.kh.heat = 100; __in.press = ['${['z', 'x', 'c', 'v'][Math.floor(k / 150) % 4]}'];` : ''}
        P.hp = Math.max(P.hp, 1e6);`);
      g.run('__step(1, ' + (k % 6 === 0) + ')');
      if (k % 60 === 0) out.push(g.run(PRINT));
    }
    return { out, errs: errs(g), swallowed: J(g, `P.kh.swallowed`), kills: J(g, `P.kills`) };
  };
  const a = play(), b = play();
  let first = -1;
  for (let i = 0; i < a.out.length; i++) if (a.out[i] !== b.out[i]) { first = i; break; }
  ok(first < 0 && a.out.length === 40, `two copies of a scripted run (throws, reels, Z X C V) are the same run at all ${a.out.length} checkpoints`,
     first >= 0 ? { at: first, a: a.out[first].slice(0, 300), b: b.out[first].slice(0, 300) } : a.out.length);
  ok(a.swallowed >= 1 && a.kills > 0, 'the run swallowed the sun and killed things', { swallowed: a.swallowed, kills: a.kills });
  ok(!a.errs.length, 'nothing threw, and nothing was left set on the canvas', a.errs.slice(0, 3));
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
