#!/usr/bin/env node
/* ===========================================================================
   THE TWELVE DAYS and THE HAUL — the test: `npm run test:twelve`
   (index.html, THE FIRST SNOW)

   The game, booted in Node on a canvas as strict as a browser's (as
   test:stitches does), every frame drawn, with a pilot written straight into
   the input record: it goes for the boss, aims at it, holds the trigger,
   changes shape, and dashes when the floor is about to go off under it.
     each day     WOLF IN STITCHES flies it from that day: the boss comes,
                  sets its tells on the floor, and falls within a fight's
                  length; nothing throws, nothing is left set after a frame;
                  the day is held, and its shape is learned
     the story    from day one, the days follow on, no reward room between
                  them, and the score and the tally grow
     THE HAUL     an ordinary run with the horde in it: presents are picked
                  up into a line behind the hull, the chimney takes them, and
                  something knocks some loose
   Health is put out of reach (the pilot never dies): this proves the fights
   run and can be won, not how hard they are. Their numbers are the user's.
   ========================================================================= */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './lib/game-vm.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const IDX = path.join(here, '..', 'index.html');
let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL', what, extra !== undefined ? JSON.stringify(extra).slice(0, 500) : '');
}
const g = loadGame(IDX, { w: 1280, h: 720, search: '?beta=1' });
g.win.console = Object.assign(Object.create(console), { error: () => {}, warn: () => {}, log: () => {} });
const run = c => g.run(c);
run(`globalThis.__depth = 0; globalThis.__stk = [];
  const __K = ['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','filter','lineCap','lineJoin','shadowBlur','shadowColor'];
  ctx.save = function () { __depth++; const o = {}; for (const k of __K) o[k] = ctx[k]; __stk.push(o); };
  ctx.restore = function () { if (__depth > 0) { __depth--; Object.assign(ctx, __stk.pop()); } };
  globalThis.__errs = [];
  const __fin = (...a) => a.every(Number.isFinite);
  const __no = m => { throw new Error('CANVAS ' + m); };
  const __grad = { addColorStop(o, c) { if (!Number.isFinite(o) || o < 0 || o > 1) __no('colour stop at ' + o); if (typeof c !== 'string' || /NaN|undefined/.test(c)) __no('colour stop ' + c); } };
  ctx.arc = function (x, y, r) { if (!(r >= 0)) __no('arc radius ' + r); };
  ctx.ellipse = function (x, y, rx, ry) { if (!(rx >= 0) || !(ry >= 0)) __no('ellipse radius ' + rx + ',' + ry); };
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
  };
  // what was seen: the kinds of tell on the floor, the kinds of round, the most at once
  globalThis.__seen = { haz: {}, shots: {}, maxHaz: 0 };
  globalThis.__k = 0;
  // the pilot: at the boss (or what is nearest), aim on it, trigger held; a dash when a tell is about to go off under it
  globalThis.__bot = function (rec) {
    __k++;
    const bodies = enemies.filter(o => !o.dead && !o.hacked && !o.stitch && !o.phased);
    const boss = bodies.find(o => o.type === 'boss') || bodies.sort((a, b) => len(a.x - P.x, a.y - P.y) - len(b.x - P.x, b.y - P.y))[0];
    let tx = boss ? boss.x : P.x, ty = boss ? boss.y : P.y;
    if (haulOn()) {                      // THE HAUL: presents first, then the chimney when the line is long enough
      const gift = drops.filter(d => d.kind === 'gift').sort((a, b) => len(a.x - P.x, a.y - P.y) - len(b.x - P.x, b.y - P.y))[0];
      if (Haul.chim && (Haul.line.length >= 6 || (!gift && Haul.line.length))) { tx = Haul.chim.x; ty = Haul.chim.y; }
      else if (gift) { tx = gift.x; ty = gift.y; }
    }
    const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy) || 1;
    rec.mx = d > 30 ? dx / d : 0; rec.my = d > 30 ? dy / d : 0;
    rec.ax = boss ? boss.x : P.x + 100; rec.ay = boss ? boss.y : P.y;
    rec.trig = true; rec.lmb = true; rec.auto = false;
    let danger = false;
    for (const h of FsRun.haz) { if (h.t < h.tell && h.tell - h.t < 0.12 && fsHazOn(h)) danger = true; }
    rec.dash = danger || __k % 120 === 0;
    rec.touch = false; rec.taim = null; rec.local = false; rec.held = '';
    rec.press = __k % 150 === 70 ? ['e'] : [];
  };
  globalThis.__step = function (n) {
    for (let i = 0; i < n; i++) {
      if (state === 'levelup') { uiArm = 0; chooseOffer(0); }
      if (state === 'shop' || state === 'reward' || state === 'planet') { __errs.push('a reward room opened: ' + state); state = 'play'; }
      if (state !== 'play') return;
      try { update(1 / 60); } catch (e) { __errs.push('update: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
      try { render(); } catch (e) { __errs.push('render: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
      const l = __left();
      if (l) __errs.push('left over after a frame: ' + l);
      for (const h of FsRun.haz) __seen.haz[h.k + ':' + h.art] = 1;
      for (const b of ebullets) if (b.fsKind) __seen.shots[b.fsKind] = 1;
      __seen.maxHaz = Math.max(__seen.maxHaz, FsRun.haz.length);
      if (P.hp < P.maxHp * 0.5) P.hp = P.maxHp;   // out of reach: this is about the fights running, not their numbers
    }
    while (state === 'levelup') { uiArm = 0; chooseOffer(0); }
  };
  Save.profile.gfxSeen = GFX_VER; FS.force = true; fsP().mode = 'event';
  inputSource = __bot;`);

const days = JSON.parse(run('JSON.stringify(FS_DAYS.map(D => D.boss))'));
ok(days.length === 12, 'twelve days');

/* -------------------------------- each day -------------------------------- */
console.log('each day');
for (let i = 0; i < days.length; i++) {
  const key = days[i];
  run(`__errs.length = 0; __seen = { haz: {}, shots: {}, maxHaz: 0 }; __k = 0;
       runSeedNext = ${200 + i}; startSnow(); FsRun.day = ${i}; P.maxHp = P.hp = 4000;`);
  const r = JSON.parse(run(`JSON.stringify({ state, wolf: P.fsWolf, ch: CHAR().id })`));
  if (i === 0) ok(r.wolf === 1 && r.ch === 'stitches', "THE TWELVE DAYS is the wolf's", r);
  // until the day is held (or three minutes of it)
  let t = 0, came = false, felled = false, heldAt = -1;
  while (t < 180 * 60) {
    run('__step(60)'); t += 60;
    const s = JSON.parse(run(`JSON.stringify({ day: FsRun.day, alive: bossAlive, n: enemies.filter(o => o.type === 'boss' && !o.dead && !o.stitch).length, won: Chal.won, st: state })`));
    if (s.n > 0) came = true;
    if (came && !s.alive && s.n === 0) { felled = true; heldAt = t; break; }
    if (s.st === 'dead' || s.st === 'menu') break;
  }
  const out = JSON.parse(run(`JSON.stringify({ errs: __errs.slice(0, 4), seen: __seen, felled: FsRun.tally.felled, learned: P.stForms.includes('b:${key}'), score })`));
  const name = run(`BOSSES['${key}'].name`);
  ok(came, `day ${i + 1} (${name}): its boss comes`);
  ok(felled, `day ${i + 1} (${name}): falls within three minutes`, { t: t / 60 });
  ok(out.errs.length === 0, `day ${i + 1} (${name}): nothing throws, nothing left set`, out.errs);
  ok(Object.keys(out.seen.haz).length > 0 || Object.keys(out.seen.shots).length > 0, `day ${i + 1} (${name}): it shows what it will do`, out.seen);
  if (felled) {
    ok(out.felled[key] === 1, `day ${i + 1} (${name}): counted for the quests`, out.felled);
    ok(!out.learned, `day ${i + 1} (${name}): the wolf takes no shape of it (a pilot of its own)`);
  }
  console.log(`    day ${String(i + 1).padStart(2)}  ${name.padEnd(18)} ${felled ? 'felled in ' + (heldAt / 60).toFixed(0) + ' s' : 'NOT FELLED'}   tells: ${Object.keys(out.seen.haz).join(' ')}   rounds: ${Object.keys(out.seen.shots).join(' ')}`);
  run('chalQuit(); state = "menu";');
}

/* -------------------------------- the story ------------------------------- */
console.log('the story');
{
  run(`__errs.length = 0; __k = 0; runSeedNext = 300; startSnow(); P.maxHp = P.hp = 4000; P.dmg *= 4;`);
  let t = 0;
  while (t < 300 * 60) {
    run('__step(120)'); t += 120;
    const s = JSON.parse(run('JSON.stringify({ day: FsRun.day, st: state })'));
    if (s.day >= 3 || s.st === 'dead' || s.st === 'menu') break;
  }
  const s = JSON.parse(run(`JSON.stringify({ day: FsRun.day, errs: __errs.slice(0, 4), felled: Object.keys(FsRun.tally.felled), score: Math.round(score) })`));
  ok(s.day >= 3, 'from day one, the days follow on', s);
  ok(s.felled.includes('fs_partridge') && s.felled.includes('fs_doves'), 'each boss felled is counted', s.felled);
  ok(s.errs.length === 0, 'no reward room between days, nothing throws', s.errs);
  ok(s.score > 2400, 'the score grows', s.score);
  run('chalQuit(); state = "menu";');
}

/* -------------------------------- THE HAUL -------------------------------- */
console.log('THE HAUL');
{
  run(`__errs.length = 0; __k = 0; applyChar(CHARS.findIndex(c => c.id === 'runner')); runSeedNext = 400; startHaul(); P.maxHp = P.hp = 4000;
       globalThis.__haul = { most: 0, horde: 0 };`);
  const r0 = JSON.parse(run('JSON.stringify({ on: haulOn(), cargo: Haul.cargo })'));
  ok(r0.on, 'THE HAUL starts');
  let t = 0;
  while (t < 240 * 60) {
    run(`__step(60); __haul.most = Math.max(__haul.most, Haul.line.length); __haul.horde = Math.max(__haul.horde, enemies.filter(o => FS_ETYPES[o.type] && !o.dead).length);`); t += 60;
    if (JSON.parse(run('JSON.stringify(state)')) !== 'play') break;
  }
  const s = JSON.parse(run(`JSON.stringify({ errs: __errs.filter(x => !/reward room/.test(x)).slice(0, 4), h: __haul, banked: Haul.banked, deliveries: Haul.deliveries,
                                             cut: Haul.cut + Haul.eaten, wave, chim: !!Haul.chim })`));
  ok(s.h.most >= 3, 'presents go into a line behind the hull', s.h);
  ok(s.deliveries >= 1 && s.banked > 0, 'the chimney takes the line', { deliveries: s.deliveries, banked: s.banked });
  ok(s.h.horde > 0, 'THE FROST LEGION is among the waves', s.h);
  ok(s.cut > 0, 'something knocks presents loose (or eats them)', s.cut);
  ok(s.errs.length === 0, 'nothing throws, nothing left set', s.errs);
  console.log(`    ${Math.round(t / 60)} s, wave ${s.wave}: longest line ${s.h.most}, ${s.deliveries} deliveries, ${s.banked} banked, ${s.cut} knocked loose or eaten`);
}

/* ------------------------- a dev account's way in ------------------------- */
console.log('a dev account');
{
  // 'unlock-event' opens every event early, ALL HALLOWS included, all year: its
  // hatch, once the knock is seen, must not hide THE FIRST SNOW's switch past its dates
  const r = JSON.parse(run(`state = 'menu'; Awards.served = ['unlock-event']; hlSee('prologue'); HL.day = null;
    Daily.use('2026-12-07', 'server');
    const out = { hl: hlLive(), fs: fsLive(), hatch: hlHatchUp(), sw: fsToggleUp() };
    Daily.use('2026-10-20', 'server');
    Object.assign(out, { octHatch: hlHatchUp(), octSw: fsToggleUp() });
    JSON.stringify(out)`));
  ok(r.hl && r.fs, 'a dev account has both events', r);
  ok(r.sw && !r.hatch, "in December the switch is up and ALL HALLOWS' hatch gives way", r);
  ok(r.octHatch && !r.octSw, "in ALL HALLOWS' own weeks its hatch keeps the spot", r);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
