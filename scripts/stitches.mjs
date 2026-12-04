#!/usr/bin/env node
/* ===========================================================================
   STITCHES — the test: `npm run test:stitches` (index.html, STITCHES)
   The game, booted in Node, on a canvas as strict as a browser's: save and
   restore keep real state, and what throws in Chrome throws here (a negative
   radius, a non-finite gradient, a bad colour stop, drawing a 0-size canvas).
   Every frame is drawn, and a blend, an alpha or a save left over after a
   frame is a failure: that is what turned the screen white until a reload.
     every shape  each kind of body and each boss, taken and held on the
                  trigger at a body standing off: it does something to it
                  (LAST SEEN's decoy, and THE CURATOR's slow open, aside),
                  nothing throws, nothing is left set, and the hull is never
                  flung away from what it fights
     the aim      a shape that runs its own script, aimed at the hull with
                  nothing near: no white screen, the score stays a number,
                  and nothing that never died is learned
     the kits     the set pieces fight (THE UNWRITTEN, THE AMALGAM, ROOT,
                  THE FOUNDER, ONE POINT OH, THE BACKLOG); a WRAITH between
                  steps is not hit; a LAST SEEN decoy draws the room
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
  console.log('  FAIL', what, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '');
}

const g = loadGame(IDX, { w: 1280, h: 720, search: '?beta=1' });
g.win.console = Object.assign(Object.create(console), { error: () => {}, warn: () => {}, log: () => {} });
const run = c => g.run(c);
// the strict canvas, and a stepper that draws every frame and reports what is left over
run(`globalThis.__depth = 0; globalThis.__stk = [];
  const __K = ['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','filter','lineCap','lineJoin','shadowBlur','shadowColor'];
  ctx.save = function () { __depth++; const o = {}; for (const k of __K) o[k] = ctx[k]; __stk.push(o); };
  ctx.restore = function () { if (__depth > 0) { __depth--; Object.assign(ctx, __stk.pop()); } };
  globalThis.__errs = [];
  const __fin = (...a) => a.every(Number.isFinite);
  const __no = m => { throw new Error('CANVAS ' + m); };
  const __grad = { addColorStop(o, c) { if (!Number.isFinite(o) || o < 0 || o > 1) __no('colour stop at ' + o); if (typeof c !== 'string' || /NaN|undefined/.test(c)) __no('colour stop ' + c); } };
  ctx.arc = function (x, y, r) { if (r < 0) __no('arc radius ' + r); };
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
  };
  globalThis.__step = function (n) {
    for (let i = 0; i < n; i++) {
      if (state === 'levelup') { uiArm = 0; chooseOffer(0); }
      if (state !== 'play') state = 'play';
      try { update(1 / 60); } catch (e) { __errs.push('update: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
      try { render(); } catch (e) { __errs.push('render: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
      const l = __left();
      if (l) __errs.push('left over after a frame: ' + l);
    }
  };
  Save.profile.gfxSeen = GFX_VER; Save.profile.stitches = true;
  applyChar(CHARS.findIndex(c => c.id === 'stitches')); runSeedNext = 11; resetGame(); state = 'play';
  P.maxHp = P.hp = 1e7; betweenWaves = 1e9; spawnBudget = 0;`);
run('__step(20)');

/* ------------------------------ every shape ------------------------------ */
console.log('every shape');
const forms = JSON.parse(run(`JSON.stringify([...Object.keys(ETYPE).filter(k => k !== 'boss'), ...Object.keys(BOSSES).map(b => 'b:' + b)])`));
run(`P.stForms = ${JSON.stringify(forms)};`);
const quiet = new Set(['lastseen', 'b:curator']);   // a decoy; a boss whose first move is slow to come round
for (let i = 0; i < forms.length; i++) {
  const k = forms[i];
  /* Each shape on a stream of its own, seeded from its name: a shape's result
     never depends on how many shapes came before it (adding THE FIRST SNOW's
     six once shifted two bosses' rolls over the line). */
  const seed = [...k].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
  run(`simRngState = ${seed}; __errs.length = 0; state = 'play'; wave = 3; betweenWaves = 1e9; spawnBudget = 0;
       enemies = enemies.filter(e => e.stitch && !e.dead); ebullets.length = 0; bullets.length = 0; hazards.length = 0; mortars.length = 0;
       P.x = WORLD.w / 2; P.y = WORLD.h / 2; P.hp = P.maxHp; stWear(${i});
       { const t = spawnEnemy('brute', P.x + 240, P.y); t.hp = t.maxHp = 1e6; t.spd = 0; t.dmg = 0; t.cd = 1e9; globalThis.__t = t;
         const u = spawnEnemy('brute', P.x + 240, P.y + 70); u.hp = u.maxHp = 1e6; u.spd = 0; u.dmg = 0; u.cd = 1e9; globalThis.__u = u; }
       globalThis.__x0 = P.x; globalThis.__y0 = P.y; globalThis.__far = 0;
       inputSource = rec => { rec.trig = true; rec.ax = __t.x; rec.ay = __t.y; rec.mx = 0; rec.my = 0; rec.press = []; __far = Math.max(__far, Math.hypot(P.x - __x0, P.y - __y0) - Math.hypot(__t.x - __x0 - 240, __t.y - __y0)); };`);
  run('__step(180)');
  const r = JSON.parse(run(`JSON.stringify({ hit: 2e6 - __t.hp - __u.hp, far: Math.round(__far), errs: __errs.slice(0, 2), n: __errs.length,
    play: state === 'play', boss: !!bossAlive, music: !!Music.bossOn(1) })`));
  ok(!r.n, k + ': nothing throws or is left set', r.errs);
  ok(quiet.has(k) || r.hit > 0, k + ': it does something to what it is aimed at', r.hit);
  // how much further the hull went than what it is fighting was driven (a ram or a lunge may drive the body along, and the hull goes with it)
  ok(r.far < 260, k + ': the hull is never flung away from what it fights', r.far);
  ok(r.play && !r.boss && !r.music, k + ': no boss fight starts (state, bossAlive, the boss music)', r);
}
run('inputSource = inputSample; stWear(-1);');

/* -------------------------------- the aim -------------------------------- */
console.log('the aim on the hull');
for (const k of ['b:archivist', 'b:warden', 'dasher', 'creeper', 'spitter']) {
  const r = JSON.parse(run(`(() => {
    P.stForms = [${JSON.stringify(k)}]; __errs.length = 0; score = 0; P.kills = 0;
    enemies = []; ebullets.length = 0; bullets.length = 0; P.x = WORLD.w / 2; P.y = WORLD.h / 2; stWear(0);
    inputSource = rec => { rec.trig = true; rec.ax = P.x + 2; rec.ay = P.y + 1; rec.mx = 0; rec.my = 0; rec.press = []; };
    __step(240);
    inputSource = inputSample;
    return JSON.stringify({ n: __errs.length, e: __errs.slice(0, 2), score, kills: P.kills, forms: P.stForms.join(',') });
  })()`));
  ok(!r.n, k + ': aimed at the hull, nothing throws or is left set (the white screen)', r.e);
  ok(Number.isFinite(r.score) && r.kills === 0, k + ': the score stays a number, and nothing died', r);
  ok(r.forms === k, k + ': nothing is learned that never died', r.forms);
}
run('stWear(-1)');

/* -------------------------------- the kits ------------------------------- */
console.log('the kits');
for (const k of ['b:unwritten', 'b:amalgam', 'b:root', 'b:founder', 'b:onepointoh', 'b:backlog', 'grunt', 'bomber', 'egg']) {
  const r = JSON.parse(run(`(() => {
    P.stForms = [${JSON.stringify(k)}]; stWear(0);
    return JSON.stringify({ kit: !!stKitOf(${JSON.stringify(k)}), runs: stRuns(${JSON.stringify(k)}) });
  })()`));
  ok(r.kit && !r.runs, k + ': fights with its kit', r);
}
// a WRAITH between steps: nothing lands
{
  const r = JSON.parse(run(`(() => {
    P.stForms = ['wraith']; stWear(0); P.hp = P.maxHp = 1000;
    P.stPhaseT = 1; const before = P.hp; hurtPlayer(50);
    const phased = P.hp;
    P.stPhaseT = 0; P.iframe = 0; P.invT = 0; hurtPlayer(50);
    return JSON.stringify({ before, phased, solid: P.hp });
  })()`));
  ok(r.phased === r.before, 'WRAITH: between steps, nothing lands', r);
}
// a LAST SEEN decoy draws what is near it
{
  const r = JSON.parse(run(`(() => {
    P.stForms = ['lastseen']; enemies = []; P.x = WORLD.w / 2; P.y = WORLD.h / 2; stWear(0);
    const m = hackAs(stStand(P, 'lastseen'), () => spawnEnemy('lastseen', P.x + 300, P.y, { elite: false }));
    m.stDecoyT = 4;
    const g2 = spawnEnemy('grunt', P.x + 420, P.y); g2.hp = g2.maxHp = 1e5;
    stDecoyTick(0);
    const tg = stDecoyAim(g2, P);
    return JSON.stringify({ decoy: !!tg && tg.id === m.id, kin: !!m.hackKin });
  })()`));
  ok(r.decoy && r.kin, 'LAST SEEN: its decoy is one of its own, and draws what is nearer it', r);
}
run('stWear(-1)');

console.log('freed by hand');
// the 'stitches' perk: every piece and the pilot, and nothing else of the save
{
  const r = JSON.parse(run(`(() => {
    const p = Save.profile, keep = Save.profile.awards;
    p.stitches = false; p.stPieces = [1, 1, 7, 'x']; p.planetarium = false; p.trueEnd = false;
    const shut = charOpen(CHARS.find(c => c.id === 'stitches'));
    p.awards = Awards.clean([{ perk: 'stitches', via: 'account' }]);
    const kept = p.awards.map(a => a.perk);
    const first = devPerksApply();
    const open = charOpen(CHARS.find(c => c.id === 'stitches'));
    const out = { shut, kept, first, open, pieces: p.stPieces, again: devPerksApply(),
                  planetarium: p.planetarium, trueEnd: p.trueEnd };
    p.awards = keep;
    return JSON.stringify(out);
  })()`));
  ok(!r.shut && r.kept.includes('stitches'), 'the perk is one the game keeps', r);
  ok(r.first && r.open && JSON.stringify(r.pieces) === '[0,1,2,3,4]', 'STITCHES flies, every piece back', r);
  ok(r.again === false, 'given twice, written once', r);
  ok(r.planetarium === false && r.trueEnd === false, 'nothing else unlock-all would open', r);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
