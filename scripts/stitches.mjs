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
     the way it   is freed, flown with stand-in rooms (fixtures/up-stitches.js):
                  the climb's five pieces, once each and never in a sandbox;
                  THE MENU's slot and going round past it (C asked for ever);
                  the call, and each reason it is refused in its own words
                  (never "sign in" to one signed in); the fight lost, left from the pause screen (at
                  once, in the lift, having scored), won, and its room gone;
                  never kept, never counted; two dashes; the wolf's slot; and
                  STITCHES REHEARSAL, a dev's, the whole way with the save
                  never knowing
   ========================================================================= */
import fs from 'node:fs';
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

// the strict canvas: what throws in Chrome throws here, and __left() says what a frame left set
const STRICT = `globalThis.__depth = 0; globalThis.__stk = [];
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
  };`;
const g = loadGame(IDX, { w: 1280, h: 720, search: '?beta=1' });
g.win.console = Object.assign(Object.create(console), { error: () => {}, warn: () => {}, log: () => {} });
const run = c => g.run(c);
// and a stepper that draws every frame and reports what is left over
run(STRICT);
run(`globalThis.__step = function (n) {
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

/* --------------------------- the way it is freed -------------------------- */
/* The whole of it, flown: the climb's rooms give the pieces, THE MENU shows
   them, the call asks who goes up, the run is taken into its room, and the
   fight is lost, left or won. Every frame is drawn on the strict canvas. A
   fresh game each, with the stand-in rooms (fixtures/up-stitches.js) run as
   the vault runs a module. */
console.log('the way it is freed');
const ROOMS = fs.readFileSync(path.join(here, 'fixtures', 'up-stitches.js'), 'utf8');
function fresh(admin, rooms = true) {
  const h = loadGame(IDX, { w: 1280, h: 720 });
  h.win.console = Object.assign(Object.create(console), { error: () => {}, warn: () => {}, log: () => {}, info: () => {} });
  h.run(STRICT);
  h.run(`pageDead = true; Save.profile.gfxSeen = GFX_VER; Save.profile.name = 'ST'; Save.profile.runs = 10; Save.profile.v2beta = 'out';
    tutSet('off'); logAutoDone = true; state = 'menu'; Account.admin = ${!!admin};   // (WHAT CHANGED is not opened over the menu)
    globalThis.__submitted = 0; Board.submit = () => { __submitted++; };
    Save.profile.stitches = false; Save.profile.stPieces = [];
    // steps of the game as the frame plays them, every one drawn; a card or the shop answered as a player would
    globalThis.__go = function (n) {
      for (let i = 0; i < n; i++) {
        if (state === 'levelup') { uiArm = 0; chooseOffer(0); }
        if (state === 'shop') { uiArm = 0; ui('shopOut'); }
        if (!['play', 'menu', 'dead', 'pause'].includes(state)) state = 'play';
        try { update(1 / 60); } catch (e) { __errs.push('update: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
        try { render(); } catch (e) { __errs.push('render: ' + String(e && e.stack || e).split('\\n').slice(0, 3).join(' | ')); }
        const l = __left();
        if (l) __errs.push('left over after a frame: ' + l);
      }
    };`);
  if (rooms) h.run('Outside.run("st9", ' + JSON.stringify(ROOMS) + ')');
  return h;
}
const J = (h, s) => JSON.parse(h.run('JSON.stringify(' + s + ')') ?? 'null');
const ST_I = 4;
// everything that is not a boss put down, and the waves' budgets spent
const clear = h => h.run(`for (const e of enemies.slice()) if (!e.dead && !e.hacked && e.type !== 'boss') killEnemy(e); spawnBudget = 0;`);
function until(h, cond, sec = 60) {
  for (let i = 0; i < sec * 4; i++) { if (h.run(cond)) return true; clear(h); h.run('__go(15)'); }
  return !!h.run(cond);
}
const felled = h => h.run('for (const e of enemies.slice()) if (e.type === "boss" && !e.dead) killEnemy(e)');
const errs = h => J(h, '__errs.slice(0, 3)');
// the save as STITCHES' four pilots open: VOIDRUNNER and EMBER (the others shut), every piece back, EMBER chosen
const ready = h => h.run(`Save.profile.stPieces = [0, 1, 2, 3, 4]; Save.profile.stitches = false; applyChar(1); Save.profile.charIdx = 1; state = 'menu';`);
// up the call: from the menu, pilot n of the card
const callUp = (h, n = 1) => h.run(`menuPickPilot(${ST_I}); __go(2); handleKey('${n}'); P.maxHp = P.hp = 1e7; P.dmg *= 40;`);

// the climb: each room's boss gives its piece, once, to the save
{
  const h = fresh();
  ok(J(h, 'UP_ROOMS.map(r => r.piece).join() + "|" + stRoom()') === '0,1,2,3,4|1', 'the stand-in climb gives the five pieces, and its second room apart frees it');
  h.run(`applyChar(0); runSeedNext = 3; resetGame(); state = 'play'; P.maxHp = P.hp = 1e7; P.dmg *= 40;`);
  until(h, 'wave >= 1');
  h.run('stage = STAGES[4]; upFelled({ boss: "nullcore" }); wave = 26; stageAbs = 5; enterStage(STAGES[0]); betweenWaves = 0; spawnBudget = 20;');
  const got = [];
  for (let room = 0; room < 5; room++) {
    for (let i = 0; i < 60 && h.run('upIdx') !== room; i++) { h.run('if (upLight) { P.x = upLight.x; P.y = upLight.y; }'); clear(h); h.run('__go(12)'); }
    until(h, 'enemies.some(e => e.type === "boss" && !e.dead)', 120);
    felled(h);
    got.push(J(h, '{ room: upIdx, have: Save.profile.stPieces.join(""), sub: bannerSub }'));
    if (room === 0) {   // the same room's boss again: nothing more
      h.run('const b = spawnEnemy("boss", P.x + 300, P.y, { boss: "xsb" }); bossAlive = true; killEnemy(b)');
      ok(J(h, 'Save.profile.stPieces.join("")') === '0', 'a piece is given once', J(h, 'Save.profile.stPieces'));
    }
    until(h, 'upDue === false && state === "play"', 30);
  }
  ok(got.map(r => r.room + ':' + r.have).join(' ') === '0:0 1:01 2:012 3:0123 4:01234', 'each room of the climb gives its piece, to the save', got);
  ok(/1 \/ 5$/.test(got[0].sub) && /WAITING ON THE MENU$/.test(got[4].sub), 'a piece says how many; the fifth, that it is waiting', [got[0].sub, got[4].sub]);
  ok(J(h, 'stReady(Save.profile) && !charOpen(CHARS[' + ST_I + '])'), 'every piece back: ready, and still not a pilot');
  ok(!errs(h).length, 'the climb: nothing throws or is left set', errs(h));
  // a sandbox gives nothing; nor does a room once it is free
  const s = fresh();
  s.run(`Save.profile.freeplay = true; applyChar(0); startFreeplay(); P.maxHp = P.hp = 1e7; upIdx = 0; stage = UP_ROOMS[0]; stFelled({ boss: 'xsb', x: 0, y: 0 });`);
  ok(J(s, 'Save.profile.stPieces.length') === 0, 'a sandbox gives no piece');
  s.run(`freeRun = false; Save.profile.stitches = true; stFelled({ boss: 'xsb', x: 0, y: 0 });`);
  ok(J(s, 'Save.profile.stPieces.length') === 0, 'nor a room, once it is free');
}

// THE MENU: what it shows, and going round the pilots
{
  const h = fresh();
  h.run('Save.profile.stPieces = [1, 3]; applyChar(1); state = "menu"');
  ok(J(h, 'NM.pilots()[' + ST_I + ']').lock === '2/5 PIECES' && !J(h, 'NM.pilots()[' + ST_I + ']').open, 'pieces missing: shut, and how many are back');
  ready(h);
  const p = J(h, 'NM.pilots()[' + ST_I + ']');
  ok(p.open && p.call, 'every piece back: THE MENU shows it to be chosen', p);
  h.run('handleKey("c")');
  ok(J(h, '[CHAR().id, stCallUp()]').join() === 'ember,true', 'C from the pilot before it: the call');
  h.run('__go(3); handleKey("escape")');
  ok(J(h, '[CHAR().id, stCallUp()]').join() === 'ember,false', 'ESC: turned down, nothing chosen');
  h.run('handleKey("c")');
  ok(J(h, '[CHAR().id, stCallUp()]').join() === 'runner,false', 'C again: on past it (it used to ask for ever)');
  h.run('handleKey("c")');
  ok(J(h, '[CHAR().id, stCallUp()]').join() === 'ember,false', 'and round again');
  h.run('handleKey("c")');
  ok(J(h, 'stCallUp()'), 'and asked again, the next time round');
  h.run('handleKey("escape")');
  // THE MENU's left arrow, from the first pilot, goes back round through it the same way
  h.run('applyChar(0); St.passed = -1;');
  h.run('NM.act("prev", "")');
  const prev1 = J(h, '[CHAR().id, stCallUp()]').join();
  h.run('handleKey("escape"); NM.act("prev", "")');
  ok(prev1 === 'runner,true' && J(h, '[CHAR().id, stCallUp()]').join() === 'ember,false', 'THE MENU\'s left arrow: asks, then on past it', [prev1, J(h, '[CHAR().id, stCallUp()]')]);
  ok(!errs(h).length, 'the menu: nothing throws or is left set', errs(h));
}

// the call, and the fight lost
{
  const h = fresh();
  ready(h);
  h.run(`menuPickPilot(${ST_I}); __go(3)`);
  ok(J(h, 'stCallUp() && !!St.btns && St.btns.pilots.length === 2'), 'the card: one button for each pilot that can go up', J(h, 'St.btns && St.btns.pilots.length'));
  callUp(h, 2);
  ok(J(h, '[state, CHAR().id, RUN.stFree, St.prev].join()') === 'play,ember,1,1', 'chosen: a run, flown by that pilot, the one that goes up', J(h, '[state, CHAR().id, RUN.stFree, St.prev]'));
  h.run('__go(10)');
  ok(J(h, 'runSaveable()') === false, 'never kept to go on (CONTINUE), even before it is taken up');
  ok(until(h, 'upAt >= 0', 30) && J(h, 'stage.name') === 'ITS ROOM', 'taken into its room at the first wave', J(h, 'stage.name'));
  ok(J(h, '[P.level, P.xp, credits, Object.keys(P.up).length].join()') === '1,0,0,0', 'fresh, no cards', J(h, '[P.level, P.xp, credits, P.up]'));
  ok(J(h, 'P.dashMax === 2 && P.dashCh === 2'), 'two dashes, as the card says', J(h, '[P.dashMax, P.dashCh]'));
  ok(until(h, 'enemies.some(e => e.type === "boss" && e.boss === "xfb" && !e.dead)', 20), 'its boss comes');
  h.run('__go(60 * 65)');   // long enough that a run would be asked about
  const surv = J(h, 'Survey.state().all | 0');
  h.run('P.maxHp = 10; P.hp = 0; P.iframe = 0; P.invT = 0; hurtPlayer(1e9); __go(2)');
  ok(J(h, 'state === "dead" && !!lastStats.stFree'), 'a death: no run report', J(h, '[state, lastStats]'));
  h.run('handleKey("enter"); handleKey(" "); handleClick()');
  ok(J(h, 'state') === 'dead', 'the keys and clicks of a run report do nothing');
  h.run('__go(60 * 3)');
  ok(J(h, '[state, CHAR().id, Save.profile.charIdx, RUN.stFree].join()') === 'menu,ember,1,0', 'a beat, and the menu, with the pilot it had', J(h, '[state, CHAR().id, Save.profile.charIdx, RUN.stFree]'));
  ok(J(h, '!Save.profile.stitches && Save.profile.stPieces.length === 5'), 'still not free; the pieces kept');
  ok(J(h, '__submitted') === 0 && J(h, 'Survey.state().all | 0') === surv, 'nothing recorded: no board, and no survey counts it', [J(h, '__submitted'), surv, J(h, 'Survey.state().all | 0')]);
  ok(J(h, 'globalThis.__stEvs || ""').endsWith('d'), 'its room\'s module hears the death', J(h, 'globalThis.__stEvs'));
  ok(!errs(h).length, 'the fight lost: nothing throws or is left set', errs(h));
}

// left from the pause screen: at once, in the lift, and having scored
for (const when of ['at once', 'in the lift', 'having scored']) {
  const h = fresh();
  ready(h);
  callUp(h, 1);
  h.run('__go(5)');
  if (when !== 'at once') until(h, 'upAt >= 0', 30);
  if (when === 'having scored') h.run('__go(240); score = 500;');
  h.run('state = "pause"; handleKey("m"); __go(10)');
  ok(J(h, '[state, CHAR().id, RUN.stFree, St.prev].join()') === 'menu,ember,0,-1', 'left ' + when + ': the menu, with the pilot it had, and the fight over', J(h, '[state, CHAR().id, RUN.stFree, St.prev]'));
  ok(J(h, '__submitted') === 0 && J(h, '!Save.profile.stitches && !QOL.run'), 'left ' + when + ': nothing recorded, nothing kept');
  ok(!errs(h).length, 'left ' + when + ': nothing throws or is left set', errs(h));
}

// the fight won
{
  const h = fresh();
  ready(h);
  callUp(h, 1);
  until(h, 'enemies.some(e => e.type === "boss" && e.boss === "xfb" && !e.dead)', 40);
  felled(h);
  ok(J(h, 'Save.profile.stitches === true && RUN.stDone === 1'), 'its room\'s boss felled: free, to the save');
  ok(J(h, 'bannerSub') === 'FREE  ·  A PILOT, OF A KIND' && J(h, 'Tales.has("p:stitches", 0) && Tales.has("p:stitches", 2)'), 'said so, and its pages open now', J(h, '[bannerSub, Tales.has("p:stitches", 0)]'));
  h.run('__go(60 * 7)');
  ok(J(h, '[state, CHAR().id, Save.profile.charIdx].join()') === 'menu,stitches,' + ST_I, 'the menu, with STITCHES chosen and kept', J(h, '[state, CHAR().id, Save.profile.charIdx]'));
  ok(J(h, '__submitted') === 0 && J(h, 'charOpen(CHARS[' + ST_I + ']) && !stReady(Save.profile)'), 'nothing recorded; a pilot now, and no call');
  ok(!errs(h).length, 'the fight won: nothing throws or is left set', errs(h));
}

// its rooms gone between the call and the first wave
{
  const h = fresh();
  ready(h);
  callUp(h, 1);
  h.run('UP_AWAY.length = 0; __go(60 * 5)');
  ok(J(h, '[state, CHAR().id, RUN.stFree, stCallUp(), St.msg].join()') === 'menu,ember,0,true,THE WAY UP IS NOT OPEN HERE', 'its room gone: back, with the pilot it had, and the card says why', J(h, '[state, CHAR().id, RUN.stFree, stCallUp(), St.msg]'));
}

/* The call refused: each cause in its own words. A signed-in player was told
   to sign in whatever kept the run from going up (most often: no module here
   has a room apart that says `frees: 'stitches'`). */
{
  const why = h => J(h, 'stWhyNot()');
  const card = (h, n = 1) => { h.run(`St.msgT = 0; menuPickPilot(${ST_I}); __go(2); handleKey('${n}'); __go(2)`); return J(h, '[state, stCallUp(), St.msgT > 0 ? St.msg : ""]'); };
  const me = 'Account.me = { name: "st" }; Account.turnstile = null; Account.status = "";';
  // signed in, nothing here frees it
  const p = fresh(false, false);
  p.run(me); ready(p);
  const got = card(p);
  ok(got[0] === 'menu' && got[1] === true && got[2] === 'ITS ROOM IS NOT HERE YET', 'signed in, no room that frees it: the card stays up and says so, not "sign in"', got);
  ok(!errs(p).length, 'refused: nothing throws or is left set', errs(p));
  const d = fresh(true, false);
  d.run(me); ready(d);
  ok(why(d) === 'NO ROOMS APART ARE LOADED HERE (0 MODULES NAMED)', 'a dev is told no rooms apart are loaded', why(d));
  d.run(`OUTSIDE.named = ['st9', 'zz']; Outside.run('zz', 'VR.apart({ bosses: { xzb: { name: "Z", r: 30, sides: 6, hpMul: 1, spd: 50, ai() {} } }, rooms: [{ name: "ELSEWHERE", pool: [["grunt", 1]], boss: "xzb" }] })')`);
  ok(why(d) === "NO ROOM APART HERE SAYS frees: 'stitches'", 'rooms apart, none of them its: a dev is told what is missing', why(d));
  // the account's answer not back yet; signed out; on the way
  const s = fresh(false, false);
  ready(s);
  ok(why(s) === 'STILL SIGNING IN  ·  A MOMENT', 'the account not answered yet: a moment', why(s));
  s.run('Account.turnstile = null');
  ok(why(s) === 'THE WAY UP IS NOT OPEN HERE: SIGN IN FIRST', 'signed out: sign in', why(s));
  s.run('Account.status = "offline"');
  ok(why(s) === 'THE ACCOUNT IS OUT OF REACH  ·  TRY AGAIN SOON', 'the account out of reach: said so', why(s));
  s.run(me + ' OUTSIDE.loading.add("st9")');
  ok(why(s) === 'ITS ROOM IS STILL ON ITS WAY  ·  A MOMENT', 'its module on its way: a moment', why(s));
  s.run('OUTSIDE.loading.clear()');
  // a module that did not load; one that threw halfway (the way up shut while it is half here)
  s.run(`try { Outside.run('broke', 'throw new Error("nope")') } catch (e) {}`);
  ok(why(s) === 'A MODULE DID NOT LOAD: BROKE' && J(s, 'OUTSIDE.bad.broke') === 'nope', 'a module that threw: named', why(s));
  const half = ROOMS + '\nthrow new Error("after the rooms");';
  const f = fresh(false, false);
  f.run(me); ready(f);
  f.run(`try { Outside.run('st9', ${JSON.stringify(half)}) } catch (e) {}`);
  ok(J(f, 'stRoom() >= 0 && upTake() === ""') && why(f) === 'A MODULE DID NOT FINISH LOADING: ST9', 'its room here, its module stopped halfway: named, not "sign in"', why(f));
  f.run(`Outside.run('st9', ${JSON.stringify(ROOMS)})`);
  ok(why(f) === '' && J(f, '!("st9" in OUTSIDE.bad)'), 'run again whole: it may go', why(f));
  // another machine on the line, without the same rooms
  f.run('MP.on = true; MP.heard = { outs: [] }');
  ok(why(f) === 'NOT WITH ANOTHER MACHINE ON THE LINE', 'co-op without the same rooms: said so', why(f));
  f.run('MP.on = false; MP.heard = null');
  // and signed in with its room: up it goes
  const u = fresh(false);
  u.run(me); ready(u);
  callUp(u, 1);
  ok(J(u, '[state, RUN.stFree, stCallUp()].join()') === 'play,1,false', 'signed in with its room: the call goes up', J(u, '[state, RUN.stFree, stCallUp()]'));
  // the rehearsal's page says where it would go up to, or why not
  const r = fresh(true);
  r.run(me);
  r.run('Save.profile.freeplay = true; applyChar(0); startFreeplay(); freeOpen = true; freeSub = "st"; freeSel = freeRows().findIndex(x => x.n === "ITS ROOM")');
  ok(J(r, 'freeRows()[freeSel].val()') === ' ITS ROOM', 'the page: its room, by name', J(r, 'freeRows()[freeSel].val()'));
  r.run('UP_AWAY.length = 0; handleKey("enter"); __go(2)');
  ok(J(r, 'freeRows()[freeSel].val()') === '  NONE  ·  ENTER: WHY' && J(r, '[bannerText, bannerSub]').join('|') === "IT CANNOT GO UP|NO ROOMS APART ARE LOADED HERE (0 MODULES NAMED)", 'and with none: why', J(r, '[freeRows()[freeSel].val(), bannerText, bannerSub]'));
  ok(!errs(r).length, 'the page: nothing throws or is left set', errs(r));
}

// THE FIRST SNOW's wolf, kept in the slot while STITCHES is not free
{
  const h = fresh();
  ready(h);
  h.run('Save.profile.fs = { y1: { wolf: true } }');
  ok(J(h, 'fsWolfShown() && charOpen(CHARS[' + ST_I + '])'), 'the wolf is in the slot');
  h.run(`menuPickPilot(${ST_I})`);
  ok(J(h, '[CHAR().id, stCallUp()].join()') === 'stitches,false', 'the slot picks the wolf, as it is drawn (it used to ask instead)');
  h.run(`menuPickPilot(${ST_I})`);
  ok(J(h, 'stCallUp()'), 'picked again: the call');
  h.run('handleKey("escape"); applyChar(1); handleKey("c")');
  ok(J(h, '[CHAR().id, stCallUp()].join()') === 'stitches,false', 'C: to the wolf');
  h.run('handleKey("c")');
  ok(J(h, 'stCallUp()'), 'C from the wolf: the call');
  h.run('handleKey("escape"); handleKey("c")');
  ok(J(h, '[CHAR().id, stCallUp()].join()') === 'runner,false', 'turned down: on to the next pilot');
}

// STITCHES REHEARSAL: a dev's, from FREEPLAY's console, the whole way by hand, the save never knowing
{
  const pl = fresh(false);
  pl.run('Save.profile.freeplay = true; applyChar(0); startFreeplay()');
  ok(!J(pl, 'freeRows().some(r => r.st)'), 'a player\'s console has no rehearsal');
  const h = fresh(true);
  h.run(`Save.profile.stitches = true; Save.profile.stPieces = [0, 1, 2, 3, 4]; Save.profile.freeplay = true; applyChar(${ST_I}); Save.profile.charIdx = ${ST_I};`);
  const save0 = h.run('JSON.stringify(Save.profile)');
  h.run('startFreeplay(); P.maxHp = P.hp = 1e7; P.dmg *= 40; freeOpen = true; freeSel = freeRows().findIndex(r => r.st); handleKey("enter"); __go(2)');
  ok(J(h, 'freeSub') === 'st' && J(h, 'freeRows().map(r => r.n).join()') === 'REHEARSAL,A PIECE BACK,EVERY PIECE BACK,BEGIN AGAIN,ITS ROOM,‹  BACK', 'a dev\'s console: its page', J(h, 'freeRows().map(r => r.n)'));
  h.run('freeSel = 0; handleKey("enter"); __go(2)');
  ok(J(h, 'stDev() && !stFreed(Save.profile) && stPieceN(Save.profile) === 0 && !charOpen(CHARS[' + ST_I + '])'), 'begun: no pieces, not free, whatever the save says');
  // a room of the climb, in the sandbox: its piece is the rehearsal's
  h.run('freeOpen = false; freeSub = ""');
  until(h, 'wave >= 1');
  h.run('FREE_ROWS.find(r => r.n === "THE WAY UP").f()');
  for (let i = 0; i < 60 && h.run('upIdx') !== 0; i++) { h.run('if (upLight) { P.x = upLight.x; P.y = upLight.y; }'); clear(h); h.run('__go(12)'); }
  until(h, 'enemies.some(e => e.type === "boss" && !e.dead)', 120);
  felled(h);
  ok(J(h, 'StDev.pieces.join("")') === '0' && /REHEARSAL$/.test(J(h, 'bannerSub')), 'a room\'s boss in the sandbox: its piece, to the rehearsal', J(h, '[StDev.pieces, bannerSub]'));
  // the rest by hand
  h.run('freeOpen = true; freeSub = "st"; freeSel = 1; handleKey("enter")');
  ok(J(h, 'StDev.pieces.join("")') === '01', 'A PIECE BACK: the next one');
  h.run('freeSel = 2; handleKey("enter"); __go(2); handleKey("escape")');
  ok(J(h, 'StDev.pieces.join("") === "01234" && stReady(Save.profile)'), 'EVERY PIECE BACK: ready');
  ok(J(h, 'freeSub === "" && freeRows()[freeSel].st'), 'and back to its row');
  h.run('FREE_ROWS.find(r => r.n === "END THE RUN").f(); __go(3)');
  ok(J(h, '[state, CHAR().id].join()') === 'menu,runner', 'the menu: off STITCHES, which the rehearsal has not freed', J(h, '[state, CHAR().id]'));
  ok(J(h, 'NM.pilots()[' + ST_I + '].call && CHARS[' + ST_I + '].lock(Save.profile).endsWith("REHEARSAL")'), 'THE MENU shows the rehearsal\'s STITCHES');
  callUp(h, 1);
  until(h, 'enemies.some(e => e.type === "boss" && e.boss === "xfb" && !e.dead)', 40);
  felled(h);
  ok(J(h, 'StDev.freed') === true && /REHEARSAL$/.test(J(h, 'bannerSub')), 'its room\'s boss felled: the rehearsal\'s STITCHES is free', J(h, 'bannerSub'));
  h.run('__go(60 * 7)');
  ok(J(h, '[state, CHAR().id].join()') === 'menu,stitches', 'the menu, with it chosen');
  // (the fight is a run in every other way: its felled boss is written down, as a room apart's is)
  { const was = JSON.parse(save0), now = J(h, 'Save.profile'), moved = ['stitches', 'stPieces', 'charIdx'].filter(k => JSON.stringify(was[k]) !== JSON.stringify(now[k]));
    ok(!moved.length, 'and the save never knew: not a piece, not its pilot', moved.map(k => k + ': ' + JSON.stringify(was[k]) + ' -> ' + JSON.stringify(now[k]))); }
  ok(J(h, '__submitted') === 0, 'nothing recorded');
  h.run('stDevSet(true); __go(2)');
  ok(J(h, '[CHAR().id, StDev.pieces.length, StDev.freed].join()') === 'runner,0,false', 'BEGIN AGAIN: from nothing, and off STITCHES');
  h.run('stDevSet(false); __go(2)');
  ok(J(h, 'stDev() === null && stFreed(Save.profile) && charOpen(CHARS[' + ST_I + '])'), 'over: STITCHES as the save has it');
  ok(!errs(h).length, 'the rehearsal: nothing throws or is left set', errs(h));
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
