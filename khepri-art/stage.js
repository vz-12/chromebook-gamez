/* ===========================================================================
   KHEPRI: THE FUSION — the board's stages (khepri-art/README.md)
   Each stage is a little world with its own KHEPRI: the game's own fusion
   physics (khSub, khSunHits, khFlyTick ... sliced out of index.html by
   build.mjs) flown by a puppet, and drawn by the art exactly as a run calls
   it. Stand-ins here only for what the game would have: bodies, the
   camera's shake, banners and floating text, the stock bursts.

     KHB.mount(canvas, kind)   kind: 'hero' | 'sun' | 'moments'
=========================================================================== */
let P = null, ctx = null, uiTime = 0, elapsed = 0, drawFlashT = 0, camZoom = 1, W = 0, H = 0;
let enemies = [], ebullets = [];
const cam = { x: 0, y: 0, sx: 0, sy: 0, trauma: 0 };
const arena = { x0: 0, y0: 0, x1: 1600, y1: 1000 };
const Audio_ = { tone() {}, boom() {}, noise() {}, levelup() {} };
let KHB_CUR = null;                                       // the stage being stepped or drawn

/* ------------------------- what the game would have ------------------------- */
function shake(t) { cam.trauma = Math.min(1, cam.trauma + t); }
function banner(t, c, dur = 2.2, sub = '') { if (KHB_CUR) KHB_CUR.banners.push({ t, c, sub, life: dur, max: dur }); }
function floatText(x, y, text, color, size = 14) { if (KHB_CUR) KHB_CUR.floats.push({ x, y, text, color, size, life: 0.9, max: 0.9 }); }
function burst(x, y, n, color, spd = 200, size = 3, life = 0.5, spread = TAU, dir = 0) {
  if (!KHB_CUR) return;
  for (let i = 0; i < n; i++) {
    const a = dir + (spread >= TAU ? Math.random() * TAU : (Math.random() - 0.5) * spread), v = spd * (0.25 + Math.random() * 0.95);
    KHB_CUR.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: size * (0.5 + Math.random()), col: color, life: life * (0.6 + Math.random() * 0.7), max: life });
  }
}
function ringFx(x, y, r0, r1, color, life = 0.35, lw = 3) { if (KHB_CUR) KHB_CUR.rings.push({ x, y, r0, r1, col: color, life, max: life, lw }); }
const isThreat = e => !e.dead;
const suPower = () => 1;
const suCanPin = () => true;
function applyBurn(e) { e.burn = 1.2; }
function damageEnemy(e, d, crit, x, y) {
  if (e.dead) return;
  e.hp -= d; e.flash = 0.12;
  if (e.hp <= 0) {
    e.dead = true; e.khFly = null; e.back = elapsed + 2.2 + Math.random() * 1.5;
    if (KHA.g) { khaCinders(KHA.g, e.x, e.y, 10, 160, 1.4, 1.8); khaSparks(KHA.g, e.x, e.y, 8, Math.random() * TAU, TAU, 300, 0.3); }
  }
}

/* --------------------------------- the bodies -------------------------------- */
const KHB_KINDS = {
  grunt:   { r: 13, hp: 30,  col: '#f472b6', sides: 3 },
  spitter: { r: 15, hp: 45,  col: '#c084fc', sides: 5 },
  dasher:  { r: 15, hp: 45,  col: '#fbbf24', sides: 4 },
  brute:   { r: 24, hp: 160, col: '#fb923c', sides: 6 },
  boss:    { r: 48, hp: 1e9, col: '#f87171', sides: 7, boss: true }
};
function khbBody(kind, x, y) {
  const k = KHB_KINDS[kind];
  return { kind, x, y, vx: 0, vy: 0, r: k.r, hp: k.hp, max: k.hp, col: k.col, sides: k.sides, type: k.boss ? 'boss' : 'mob',
           ang: Math.random() * TAU, spin: (Math.random() - 0.5) * 2, dead: false, flash: 0, burn: 0, home: { x, y } };
}
function khbBodyDraw(e) {
  if (e.dead) return;
  ctx.save();
  ctx.translate(e.x, e.y); ctx.rotate(e.ang);
  ctx.beginPath();
  for (let i = 0; i < e.sides; i++) {
    const a = i * TAU / e.sides;
    i ? ctx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r) : ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
  }
  ctx.closePath();
  ctx.fillStyle = e.flash > 0 ? 'rgba(255,255,255,0.8)' : rgba(e.col, 0.16); ctx.fill();
  ctx.lineWidth = e.type === 'boss' ? 3 : 2; ctx.strokeStyle = e.col; ctx.stroke();
  if (e.burn > 0) {
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(0, 0, e.r * 1.8, '#38bdf8', 0.35 * Math.min(1, e.burn));
  }
  ctx.restore();
}
function khbBodiesStep(st, dt) {
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt); e.burn = Math.max(0, e.burn - dt);
    if (e.dead) {
      if (st.respawn && elapsed > e.back) {
        const a = Math.random() * TAU, d = 260 + Math.random() * 200;
        Object.assign(e, { dead: false, hp: e.max, x: clamp(P.x + Math.cos(a) * d, arena.x0 + 60, arena.x1 - 60),
                           y: clamp(P.y + Math.sin(a) * d, arena.y0 + 60, arena.y1 - 60), vx: 0, vy: 0, suDaze: 0 });
      }
      continue;
    }
    if (e.khFly) { khFlyTick(e, dt); e.ang += 9 * dt * Math.sign(e.spin || 1); }
    else if (e.suDaze > 0) { e.suDaze -= dt; e.vx *= 0.9; e.vy *= 0.9; }
    else if (st.walk && e.type !== 'boss') {
      const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, want = d > 150 ? 55 : -20;
      e.vx = moDecay(e.vx, dx / d * want, 0.3, dt); e.vy = moDecay(e.vy, dy / d * want, 0.3, dt);
      e.ang += e.spin * dt;
    } else { e.vx = 0; e.vy = 0; }
    if (e.dead) continue;
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.x = clamp(e.x, arena.x0 + e.r, arena.x1 - e.r); e.y = clamp(e.y, arena.y0 + e.r, arena.y1 - e.r);
  }
}

/* -------------------------------- a KHEPRI ---------------------------------- */
function khbPilotNew(x, y, ang = 0) {
  const p = { x, y, vx: 0, vy: 0, r: 13, ang, speed: 276, dashT: 0, dashDX: 1, dashDY: 0, iframe: 0, charId: 'ember',
              in: { ax: x + Math.cos(ang) * 200, ay: y + Math.sin(ang) * 200, held: '' } };
  p.kh = {
    t: 0, fuseT: 0, heat: 70, hold: 0, gap: [0, 0, 0, 0], z: 0, x: 0, c: 0, len: KH.LEN, sw: null, brood: [],
    reborn: 0, swallowed: 0, burnt: 0,
    sun: { x: x + Math.cos(ang) * (p.r + KH.R * 0.7), y: y + Math.sin(ang) * (p.r + KH.R * 0.7), vx: 0, vy: 0,
           r: KH.R, m: KH.M, held: true, gone: 0, free: 1, took: 0 }
  };
  return p;
}
// khStep, without what only a run has (ROOT's line, the cages, the rounds)
function khbKhStep(dt, firing) {
  const K = P.kh, s = K.sun;
  K.t += dt;
  if (K.fuseT > 0) {
    K.fuseT = Math.max(0, K.fuseT - dt);
    khHoldSun();
    if (K.fuseT <= 0) khFx('fused');
    return;
  }
  if (K.sw) { khbSwallowTick(K.sw, dt); return; }
  if (K.z > 0) K.z = Math.max(0, K.z - dt);
  if (K.x > 0) K.x = Math.max(0, K.x - dt);
  if (K.c > 0) K.c = Math.max(0, K.c - dt);
  s.m = Math.max(khM0(), s.m - KH.M_SHED * dt);
  s.r = KH.R * Math.sqrt(s.m / KH.M);
  khBroodTick(K, dt);
  if (s.gone > 0) {
    s.gone = Math.max(0, s.gone - dt);
    s.held = s.gone <= 0;
    khHoldSun();
    if (s.gone <= 0) khFx('regrown');
    return;
  }
  const reel = (P.in.held || '').indexOf('R') >= 0, dashing = P.dashT > 0, mB = khMB(K), lenMax = khLenMax(K);
  const x0 = s.x, y0 = s.y, px0 = P.x, py0 = P.y, h = dt / KH.SUBSTEPS;
  for (let i = 0; i < KH.SUBSTEPS; i++) khSub(K, s, h, mB, lenMax, reel, firing, dashing);
  s.free += dt;
  khSunHits(K, s, x0, y0, dt);
  if (!s.held) khChainHits(K, s, px0, py0, x0, y0);
}
function khbSwallowTick(sw, dt) {
  const K = P.kh, s = K.sun;
  sw.t += dt; P.vx = 0; P.vy = 0;
  if (sw.t < KH.V_REEL) {
    const k = sw.t / KH.V_REEL, a0 = Math.atan2(sw.from.y - P.y, sw.from.x - P.x);
    const d = len(sw.from.x - P.x, sw.from.y - P.y) * (1 - k * k), a = a0 + TAU * k * k;
    s.held = false; s.x = P.x + Math.cos(a) * d; s.y = P.y + Math.sin(a) * d; s.vx = 0; s.vy = 0;
  } else if (!sw.inside) {
    if (!s.held) { s.held = true; khFx('jaws', sw); }
    khHoldSun();
    if (sw.t >= KH.V_JAWS) { sw.inside = true; s.held = false; s.gone = 6; }
  }
  if (!sw.burst && sw.t >= KH.V_HOLD) {
    sw.burst = true;
    for (const e of enemies) if (!e.dead && e.type !== 'boss') { damageEnemy(e, 1e9); sw.killed = (sw.killed || 0) + 1; }
    khFx('burst', sw);
  }
  if (sw.t >= KH.V_T) { K.sw = null; khFx('swallowEnd', sw); }
}
// the hull's frame: the grip, the move, the dash's clock, then the fusion's step
function khbFly(dt, tvx, tvy, firing) {
  khMove(tvx, tvy, dt);
  P.x += P.vx * dt; P.y += P.vy * dt;
  khHullIn();
  if (P.dashT > 0) P.dashT = Math.max(0, P.dashT - dt);
  khbKhStep(dt, firing);
}
function khbDashInto(dx, dy) {
  // a dash that is not a throw: the game's 0.17 s at 1080
  const l = Math.hypot(dx, dy) || 1;
  P.dashDX = dx / l; P.dashDY = dy / l; P.dashT = 0.17;
  P.vx = P.dashDX * 1080; P.vy = P.dashDY * 1080;
}

/* ------------------------------- the puppets --------------------------------- */
// the hero: a player who carries, throws, lets it come home, and spins it round
function khbBrainHero(st, dt) {
  const K = P.kh, s = K.sun, B = st.brain;
  B.t += dt;
  let tvx = 0, tvy = 0, firing = false, reel = false, cx = P.in.ax, cy = P.in.ay;
  const live = enemies.filter(e => !e.dead && e.type !== 'boss');
  const tgt = live.length ? live.reduce((b, e) => (Math.hypot(e.x - P.x, e.y - P.y) < Math.hypot(b.x - P.x, b.y - P.y) ? e : b)) : { x: (arena.x0 + arena.x1) / 2, y: (arena.y0 + arena.y1) / 2 };
  const toX = tgt.x - P.x, toY = tgt.y - P.y, toD = Math.hypot(toX, toY) || 1;
  if (B.mode === 'carry') {
    // round the body at a throw's distance, the sun held out toward it
    const want = 300, side = B.side;
    const rx = -toY / toD * side, ry = toX / toD * side, push = (toD - want) / 160;
    tvx = (rx + toX / toD * push) * P.speed; tvy = (ry + toY / toD * push) * P.speed;
    cx = tgt.x; cy = tgt.y;
    if (s.held && B.t > 1.5) {
      khDash(toX / toD, toY / toD); B.mode = 'fly'; B.t = 0; B.n++;
    }
  } else if (B.mode === 'fly') {
    // let it go and come home; drift; help it in late
    tvx = -toY / toD * B.side * P.speed * 0.5; tvy = toX / toD * B.side * P.speed * 0.5;
    cx = s.x; cy = s.y;
    if (B.t > 1.6) reel = true;
    if (s.held) { B.mode = B.n % 2 ? 'spin' : 'carry'; B.t = 0; B.side = -B.side; B.spun = false; }
  } else if (B.mode === 'spin') {
    if (s.held && !B.spun) {
      // out sideways, then lead it round with the trigger, Z on it
      const a = Math.atan2(toY, toX) + Math.PI / 2 * B.side;
      khDash(Math.cos(a), Math.sin(a));
      K.z = KH.Z_T; khFx('spin');
      B.spun = true;
    } else if (!s.held) {
      const dx = s.x - P.x, dy = s.y - P.y, a = Math.atan2(dy, dx) + 0.95 * B.side, d = Math.hypot(dx, dy);
      cx = P.x + Math.cos(a) * d * 1.05; cy = P.y + Math.sin(a) * d * 1.05;
      firing = B.t < 3.4;
      tvx = toX / toD * P.speed * 0.35; tvy = toY / toD * P.speed * 0.35;
      if (B.t > 3.4) { B.mode = 'fly'; B.t = 0; }
    } else { B.mode = 'carry'; B.t = 0; }
  }
  P.in.ax = cx; P.in.ay = cy; P.in.held = reel ? 'R' : '';
  P.ang = moDecayAng(P.ang, Math.atan2(cy - P.y, cx - P.x), 0.06, dt);
  K.heat = 70;
  khbFly(dt, tvx, tvy, firing);
}

/* --------------------------------- a stage ----------------------------------- */
function khbStageNew(cv, kind) {
  const st = { cv, g: cv.getContext('2d'), kind, w: 0, h: 0, dpr: 1, zoom: 1, slow: 1, paused: false,
               uiTime: 0, elapsed: 0, flash: 0, G: null, P: null, enemies: [], arena: { x0: 0, y0: 0, x1: 1600, y1: 1000 },
               cam: { x: 800, y: 500, sx: 0, sy: 0, trauma: 0 }, banners: [], floats: [], parts: [], rings: [],
               respawn: false, walk: false, cells: null, last: 0, visible: true };
  return st;
}
function khbEnter(st) {
  KHB_CUR = st; P = st.P; enemies = st.enemies; Object.assign(arena, st.arena);
  KHA.g = st.G; uiTime = st.uiTime; elapsed = st.elapsed; drawFlashT = st.flash;
  Object.assign(cam, st.cam); camZoom = st.zoom; ctx = st.g;
}
function khbLeave(st) {
  st.G = KHA.g; st.uiTime = uiTime; st.elapsed = elapsed; st.flash = drawFlashT;
  Object.assign(st.cam, cam); st.P = P; st.enemies = enemies;
}
// the shared step: the puppet, the bodies, the stage's own stand-ins
function khbStep(st, dt) {
  uiTime += dt; elapsed += dt;
  if (st.brain) st.brain.fn(st, dt);
  khbBodiesStep(st, dt);
  cam.trauma = Math.max(0, cam.trauma - dt * 1.6);
  drawFlashT = Math.max(0, drawFlashT - dt);
  for (const L of [st.parts, st.rings, st.floats, st.banners]) {
    for (let i = L.length - 1; i >= 0; i--) { L[i].life -= dt; if (L[i].life <= 0) L.splice(i, 1); }
  }
  for (const q of st.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9; }
}

/* the floor: the game's dark grid, the arena's walls */
function khbFloor(st) {
  const g = ctx;
  g.fillStyle = '#05060f'; g.fillRect(arena.x0 - 2000, arena.y0 - 2000, arena.x1 - arena.x0 + 4000, arena.y1 - arena.y0 + 4000);
  g.fillStyle = '#0a0d1f'; g.fillRect(arena.x0, arena.y0, arena.x1 - arena.x0, arena.y1 - arena.y0);
  g.strokeStyle = 'rgba(99,102,241,0.08)'; g.lineWidth = 1;
  g.beginPath();
  for (let x = Math.ceil(arena.x0 / 64) * 64; x <= arena.x1; x += 64) { g.moveTo(x, arena.y0); g.lineTo(x, arena.y1); }
  for (let y = Math.ceil(arena.y0 / 64) * 64; y <= arena.y1; y += 64) { g.moveTo(arena.x0, y); g.lineTo(arena.x1, y); }
  g.stroke();
  g.strokeStyle = 'rgba(129,140,248,0.55)'; g.lineWidth = 3;
  g.strokeRect(arena.x0, arena.y0, arena.x1 - arena.x0, arena.y1 - arena.y0);
}
// a run's world pass for one KHEPRI: the order index.html draws in
function khbWorld(st) {
  const K = P.kh;
  khbFloor(st);
  khArt('floor', K);
  for (const e of enemies) khbBodyDraw(e);
  khDrawWorld();
  if (!khArt('hull', K)) khbStandHull();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  khArt('over', K);
  for (const q of st.rings) {
    const u = 1 - q.life / q.max;
    ctx.strokeStyle = rgba(q.col, (1 - u) * 0.9); ctx.lineWidth = q.lw * (1 - u) + 0.5;
    ctx.beginPath(); ctx.arc(q.x, q.y, lerp(q.r0, q.r1, u), 0, TAU); ctx.stroke();
  }
  for (const q of st.parts) { ctx.fillStyle = rgba(q.col, clamp(q.life / q.max, 0, 1)); ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center'; ctx.font = "700 14px 'Chakra Petch', sans-serif";
  for (const f of st.floats) {
    const u = 1 - f.life / f.max;
    ctx.globalAlpha = clamp(f.life / f.max * 2, 0, 1); ctx.fillStyle = f.color;
    ctx.font = "700 " + f.size + "px 'Chakra Petch', sans-serif";
    ctx.fillText(f.text, f.x, f.y - u * 40);
  }
  ctx.restore();
}
function khbStandHull() {
  ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.ang);
  ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-9, 9); ctx.lineTo(-5, 0); ctx.lineTo(-9, -9); ctx.closePath(); ctx.stroke();
  ctx.restore();
}
function khbScreen(st) {
  const K = P.kh;
  khArt('screen', K, W, H);
  if (drawFlashT > 0) { ctx.fillStyle = 'rgba(240,253,255,' + Math.min(0.6, drawFlashT) + ')'; ctx.fillRect(0, 0, W, H); }
  ctx.save();
  ctx.textAlign = 'center';
  for (const b of st.banners) {
    const a = clamp(Math.min(b.life, b.max - b.life) / 0.25, 0, 1);
    ctx.globalAlpha = a; ctx.fillStyle = b.c;
    ctx.font = "700 34px 'Chakra Petch', sans-serif"; ctx.fillText(b.t, W / 2, H * 0.3);
    if (b.sub) { ctx.font = "600 13px 'JetBrains Mono', monospace"; ctx.fillText(b.sub, W / 2, H * 0.3 + 24); }
  }
  ctx.restore();
}

/* ------------------------------- the stages ---------------------------------- */
function khbHero(st) {
  st.arena = { x0: 0, y0: 0, x1: 1500, y1: 940 };
  khbEnter(st);
  P = khbPilotNew(750, 470, 0);
  enemies = [];
  const kinds = ['grunt', 'grunt', 'grunt', 'spitter', 'dasher', 'grunt', 'brute', 'spitter', 'grunt', 'dasher', 'brute', 'grunt'];
  kinds.forEach((k, i) => { const a = i * TAU / kinds.length, d = 300 + (i % 3) * 90; enemies.push(khbBody(k, 750 + Math.cos(a) * d * 1.3, 470 + Math.sin(a) * d * 0.8)); });
  enemies.push(khbBody('boss', 1280, 200));
  st.respawn = true; st.walk = true;
  st.brain = { fn: khbBrainHero, mode: 'carry', t: 0, side: 1, n: 0 };
  khbLeave(st);
  st.view = 'follow'; st.zoomWant = 0.9;
}

/* THE SUN, plate by plate: each cell its own KHEPRI and camera, tracking its sun */
const KHB_SUN_CELLS = [
  { key: 'held',  label: 'HELD',               sub: 'carried, it burns what it touches' },
  { key: 'roll',  label: 'ROLLING',            sub: '300 a second: coming home' },
  { key: 'throw', label: 'A THROW',            sub: '1300: a blow of 130' },
  { key: 'spin',  label: 'A SPIN BUILD, Z',    sub: '2300: four times a throw' },
  { key: 'fed',   label: 'FED',                sub: 'heavy with what it took' },
  { key: 'gone',  label: 'NO SUN',             sub: 'the next one, growing' }
];
function khbSunStage(st) {
  st.cells = KHB_SUN_CELLS.map((c, i) => {
    const cs = khbStageNew(st.cv, 'cell');
    cs.g = st.g; cs.key = c.key; cs.label = c.label; cs.sub = c.sub; cs.arena = { x0: -1e5, y0: -1e5, x1: 1e5, y1: 1e5 };
    khbEnter(cs);
    P = khbPilotNew(0, 0, 0);
    const K = P.kh, s = K.sun;
    cs.ph = Math.random() * 10;
    if (c.key === 'fed') { s.m = khMMax(); s.r = KH.R * Math.sqrt(s.m / KH.M); }
    if (c.key === 'gone') { s.gone = KH.REGROW * 0.6; s.held = true; }
    if (c.key === 'spin') K.z = KH.Z_T;
    if (c.key !== 'held' && c.key !== 'gone') s.held = false;
    khbLeave(cs);
    return cs;
  });
}
function khbSunCellStep(cs, dt) {
  khbEnter(cs);
  uiTime += dt; elapsed += dt; cs.ph += dt;
  const K = P.kh, s = K.sun, t = cs.ph;
  if (cs.key === 'held' || cs.key === 'gone') {
    // he cruises a slow loop, the sun (or its seed) at his jaws
    const R = 120, w = 0.9;
    P.vx = -Math.sin(t * w) * R * w; P.vy = Math.cos(t * w) * R * w * 0.6;
    P.x = Math.cos(t * w) * R; P.y = Math.sin(t * w) * R * 0.6;
    P.ang = Math.atan2(P.vy, P.vx);
    if (cs.key === 'gone') { s.gone -= dt * 3.2; if (s.gone <= 0.2) s.gone = KH.REGROW; }
    khHoldSun();
  } else {
    const spd = { roll: 300, throw: 1300, spin: 2300, fed: 700 }[cs.key];
    // a wide figure of eight at its speed; the camera rides it
    const Rx = 520, Ry = 300, w = spd / ((Rx + Ry) * 0.9);
    s.x = Math.sin(t * w) * Rx; s.y = Math.sin(t * w * 2) * Ry * 0.5;
    const dvx = Math.cos(t * w) * Rx * w, dvy = Math.cos(t * w * 2) * Ry * w;
    const k = spd / (Math.hypot(dvx, dvy) || 1);
    s.vx = dvx * k; s.vy = dvy * k;
    P.x = s.x - 300; P.y = s.y; P.vx = 0; P.vy = 0;
    if (cs.key === 'spin') { K.z -= dt * 0.2; if (K.z < 1) K.z = KH.Z_T - 0.3; }
  }
  cam.x = s.x; cam.y = s.y;
  khbLeave(cs);
}
function khbSunCellDraw(st, cs, x0, y0, w, h) {
  khbEnter(cs);
  const g = ctx;
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.translate(x0 + w / 2, y0 + h / 2 - 10);
  const z = Math.min(w, h) / 340;
  g.scale(z, z);
  g.translate(-cam.x, -cam.y);
  // the floor under it scrolls by, so its speed reads
  g.fillStyle = '#0a0d1f'; g.fillRect(cam.x - 2000, cam.y - 2000, 4000, 4000);
  g.strokeStyle = 'rgba(99,102,241,0.1)'; g.lineWidth = 1;
  g.beginPath();
  for (let x = Math.floor((cam.x - 600) / 64) * 64; x < cam.x + 600; x += 64) { g.moveTo(x, cam.y - 600); g.lineTo(x, cam.y + 600); }
  for (let y = Math.floor((cam.y - 600) / 64) * 64; y < cam.y + 600; y += 64) { g.moveTo(cam.x - 600, y); g.lineTo(cam.x + 600, y); }
  g.stroke();
  const K = P.kh;
  khArt('floor', K);
  khArt('under', K);
  khArt('sun', K, K.sun);
  if (cs.key === 'held' || cs.key === 'gone') khArt('hull', K);
  g.save(); g.globalCompositeOperation = 'lighter'; khArt('over', K); g.restore();
  g.restore();
  // its label
  g.save();
  g.textAlign = 'left';
  g.font = "700 12px 'JetBrains Mono', monospace"; g.fillStyle = '#67e8f9';
  g.fillText(cs.label, x0 + 14, y0 + h - 30);
  g.font = "500 12px Barlow, sans-serif"; g.fillStyle = 'rgba(203,213,225,0.75)';
  g.fillText(cs.sub, x0 + 14, y0 + h - 13);
  g.strokeStyle = 'rgba(99,102,241,0.22)'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  g.restore();
  khbLeave(cs);
}

/* THE MOMENTS: each cell a small room where one thing happens, again and again */
const KHB_MOMENTS = [
  { key: 'throw', label: 'THROW',  sub: 'the dash, holding it' },
  { key: 'snap',  label: 'SNAP',   sub: 'the chain\'s hard end' },
  { key: 'catch', label: 'CATCH',  sub: 'home, at speed' },
  { key: 'hit',   label: 'HIT',    sub: 'the blow, by speed²' },
  { key: 'wall',  label: 'WALL',   sub: 'and what it leaves' },
  { key: 'bat',   label: 'BAT',    sub: 'a dash into it in flight' },
  { key: 'chain', label: 'CHAIN',  sub: 'taut, it strikes' },
  { key: 'crush', label: 'CRUSH',  sub: 'a body sent into the wall' },
  { key: 'spin',  label: 'Z · THE ROLLED SUN', sub: 'it spins, bends, rides walls' }
];
const KHB_MOVES = [
  { key: 'fuse',    label: 'THE FUSION',      sub: 'FUSION CORE fed twenty: it holds', loop: 5.2, minW: 760 },
  { key: 'swallow', label: 'V · THE SWALLOW', sub: 'everything on the map',           loop: 6.4, minW: 900 },
  { key: 'brood',   label: 'X · THE BROOD',   sub: 'every impact sheds small suns',  loop: 3.2, minW: 640 },
  { key: 'elytra',  label: 'C · THE ELYTRA',  sub: 'weightless: the sun carries him', loop: 3.6, minW: 760 },
  { key: 'rebirth', label: 'REBIRTH',         sub: 'the sun takes the killing blow', loop: 3.0, minW: 520 },
  { key: 'regrown', label: 'THE SUN, BACK',   sub: 'after 25 s without it',          loop: 3.0, minW: 520 }
];
function khbMomentsStage(st, list = KHB_MOMENTS) {
  st.cells = list.map(c => {
    const cs = khbStageNew(st.cv, 'moment');
    cs.g = st.g; cs.key = c.key; cs.label = c.label; cs.sub = c.sub;
    cs.arena = { x0: 0, y0: 0, x1: 900, y1: 560 };
    cs.loop = c.loop || 2.4; cs.at = 99; cs.minW = c.minW || 520;
    return cs;
  });
}
function khbMomentSet(cs) {
  khbEnter(cs);
  KHA.g = null;
  P = khbPilotNew(300, 280, 0);
  enemies = [];
  const K = P.kh, s = K.sun, key = cs.key;
  cs.script = null;
  if (key === 'throw') {
    cs.script = (t) => { if (t > 0.5 && s.held && !cs.done) { khDash(1, 0); cs.done = true; } };
    enemies.push(khbBody('grunt', 640, 280));
  } else if (key === 'snap') {
    P.x = 160; khHoldSun();
    cs.script = (t) => { if (t > 0.3 && s.held && !cs.done) { khDash(1, 0); cs.done = true; } };
  } else if (key === 'catch') {
    P.x = 260; s.held = false; s.x = 640; s.y = 280; s.vx = -950; s.vy = 30; s.free = 1; K.len = 420;
  } else if (key === 'hit') {
    P.x = 150; khHoldSun();
    enemies.push(khbBody('grunt', 470, 270), khbBody('spitter', 560, 300), khbBody('brute', 660, 280));
    cs.script = (t) => { if (t > 0.35 && s.held && !cs.done) { khDash(1, 0); cs.done = true; } };
  } else if (key === 'wall') {
    P.x = 420; P.y = 280; s.held = false; s.x = 560; s.y = 300; s.vx = 1650; s.vy = -260; s.free = 1; K.len = 480;
    cs.arena = { x0: 0, y0: 0, x1: 820, y1: 560 }; Object.assign(arena, cs.arena);
  } else if (key === 'bat') {
    P.x = 360; P.y = 380; s.held = false; s.x = 120; s.y = 180; s.vx = 700; s.vy = 300; s.free = 1; K.len = 420;
    cs.script = (t) => { if (t > 0.22 && !cs.done) { khbDashInto(s.x - P.x, s.y - P.y); cs.done = true; } };
  } else if (key === 'chain') {
    P.x = 450; P.y = 280; s.held = false; s.x = 450 + 250; s.y = 280; s.vx = 0; s.vy = 1350; s.free = 1;
    enemies.push(khbBody('grunt', 450, 280 + 170), khbBody('grunt', 450 - 120, 280 + 140));
    cs.script = (t) => {
      const a = Math.atan2(s.y - P.y, s.x - P.x) + 0.9, d = Math.hypot(s.x - P.x, s.y - P.y);
      P.in.ax = P.x + Math.cos(a) * d; P.in.ay = P.y + Math.sin(a) * d; cs.firing = true;
    };
  } else if (key === 'crush') {
    P.x = 200; P.y = 280; khHoldSun();
    enemies.push(khbBody('brute', 520, 280));
    cs.arena = { x0: 0, y0: 0, x1: 820, y1: 560 }; Object.assign(arena, cs.arena);
    cs.script = (t) => { if (t > 0.35 && s.held && !cs.done) { khDash(1, 0); cs.done = true; } };
  } else if (key === 'spin') {
    P.x = 300; P.y = 280; s.held = false; s.x = 300 + 240; s.y = 280; s.vx = 0; s.vy = 900; s.free = 1;
    cs.script = (t) => {
      if (t > 0.3 && !cs.done) { K.z = KH.Z_T; khFx('spin'); cs.done = true; }
      const a = Math.atan2(s.y - P.y, s.x - P.x) + 0.95, d = Math.hypot(s.x - P.x, s.y - P.y);
      P.in.ax = P.x + Math.cos(a) * d; P.in.ay = P.y + Math.sin(a) * d; cs.firing = true;
    };
  } else if (key === 'fuse') {
    P.x = 450; P.y = 300;
    cs.script = (t) => { if (t > 0.3 && !cs.done) { K.fuseT = KH.FUSE_T; khFx('fuse'); cs.done = true; } };
  } else if (key === 'swallow') {
    P.x = 450; P.y = 280; s.held = false; s.x = 450 + 200; s.y = 200; s.free = 1; s.vx = -300; s.vy = 500;
    const kinds = ['grunt', 'spitter', 'dasher', 'grunt', 'brute', 'grunt', 'spitter', 'grunt', 'dasher', 'grunt'];
    kinds.forEach((k2, i) => { const a = i * TAU / kinds.length, d = 210 + (i % 3) * 70; enemies.push(khbBody(k2, 450 + Math.cos(a) * d * 1.4, 280 + Math.sin(a) * d * 0.8)); });
    cs.script = (t) => { if (t > 0.6 && !cs.done) { K.sw = { t: 0, from: { x: s.x, y: s.y }, inside: false, burst: false, killed: 0, spared: 0 }; khFx('swallow', K.sw); cs.done = true; } };
  } else if (key === 'brood') {
    P.x = 160; P.y = 280; khHoldSun();
    enemies.push(khbBody('grunt', 470, 250), khbBody('spitter', 520, 330), khbBody('brute', 640, 280), khbBody('grunt', 600, 200));
    cs.script = (t) => {
      if (t > 0.3 && !cs.done) { K.x = KH.X_T; khFx('brood'); cs.done = true; }
      if (t > 0.6 && s.held && !cs.thrown) { khDash(1, 0); cs.thrown = true; }
    };
  } else if (key === 'elytra') {
    P.x = 160; P.y = 300; khHoldSun();
    cs.script = (t) => {
      if (t > 0.3 && !cs.done) { K.c = KH.C_T; khFx('elytra'); cs.done = true; }
      if (t > 0.7 && s.held && !cs.thrown) { khDash(1, -0.25); cs.thrown = true; }
    };
  } else if (key === 'rebirth') {
    P.x = 400; P.y = 280; khHoldSun();
    cs.script = (t) => {
      if (t > 0.5 && !cs.done) { s.held = false; s.gone = KH.REGROW; P.iframe = KH.REBIRTH_IFRAME; khFx('rebirth'); cs.done = true; }
    };
  } else if (key === 'regrown') {
    P.x = 400; P.y = 280; s.gone = 1.1; s.held = false; khHoldSun();
  }
  cs.thrown = false;
  P.ang = 0; P.in.ax = P.x + 300; P.in.ay = P.y;
  if (s.held) khHoldSun();
  cs.done = false; cs.firing = false; cs.t = 0;
  cs.cam = { x: (cs.arena.x0 + cs.arena.x1) / 2, y: (cs.arena.y0 + cs.arena.y1) / 2, sx: 0, sy: 0, trauma: 0 };
  Object.assign(cam, cs.cam);
  cs.parts = []; cs.rings = []; cs.floats = []; cs.banners = [];
  khbLeave(cs);
}
function khbMomentStep(cs, dt) {
  cs.at += dt;
  if (cs.at > cs.loop) { cs.at = 0; khbMomentSet(cs); }
  khbEnter(cs);
  cs.t += dt;
  cs.firing = false;
  if (cs.script) cs.script(cs.t);
  if (cs.key !== 'chain' && cs.key !== 'spin') P.ang = moDecayAng(P.ang, Math.atan2(P.in.ay - P.y, P.in.ax - P.x), 0.05, dt);
  else P.ang = moDecayAng(P.ang, Math.atan2(P.kh.sun.y - P.y, P.kh.sun.x - P.x), 0.03, dt);
  uiTime += dt; elapsed += dt;
  khbFly(dt, 0, 0, cs.firing);
  khbBodiesStep(cs, dt);
  cam.trauma = Math.max(0, cam.trauma - dt * 1.6);
  for (const L of [cs.parts, cs.rings, cs.floats, cs.banners]) for (let i = L.length - 1; i >= 0; i--) { L[i].life -= dt; if (L[i].life <= 0) L.splice(i, 1); }
  khbLeave(cs);
}
function khbMomentDraw(st, cs, x0, y0, w, h) {
  khbEnter(cs);
  const g = ctx;
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  // the camera frames the action: the hull, the sun, and what they are after
  const s = P.kh.sun;
  let bx0 = Math.min(P.x, s.x - s.r), bx1 = Math.max(P.x, s.x + s.r), by0 = Math.min(P.y, s.y - s.r), by1 = Math.max(P.y, s.y + s.r);
  for (const e of enemies) if (!e.dead) { bx0 = Math.min(bx0, e.x - e.r); bx1 = Math.max(bx1, e.x + e.r); by0 = Math.min(by0, e.y - e.r); by1 = Math.max(by1, e.y + e.r); }
  const fw = Math.max(cs.minW || 520, (bx1 - bx0) + 120), fh = Math.max((cs.minW || 520) * h / w, (by1 - by0) + 120);
  const zw = Math.min(w / fw, h / fh);
  cs.vz = cs.vz ? moDecay(cs.vz, zw, 0.35, 1 / 60) : zw;
  cs.vx = cs.vx !== undefined ? moDecay(cs.vx, (bx0 + bx1) / 2, 0.2, 1 / 60) : (bx0 + bx1) / 2;
  cs.vy = cs.vy !== undefined ? moDecay(cs.vy, (by0 + by1) / 2, 0.2, 1 / 60) : (by0 + by1) / 2;
  const z = cs.vz;
  const tr = cam.trauma * cam.trauma, sx = (Math.sin(uiTime * 61) + Math.sin(uiTime * 37)) * 6 * tr, sy = (Math.sin(uiTime * 53) + Math.cos(uiTime * 29)) * 6 * tr;
  g.translate(x0 + w / 2 + sx, y0 + h / 2 + sy);
  g.scale(z, z);
  g.translate(-cs.vx, -cs.vy);
  khbWorld(cs);
  g.restore();
  // the screen pass, in the cell: its camera is the cell's
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.translate(x0, y0);
  W = w; H = h; camZoom = z; cam.x = cs.vx; cam.y = cs.vy; cam.sx = sx; cam.sy = sy;
  khbScreen(cs);
  g.restore();
  g.save();
  g.font = "700 12px 'JetBrains Mono', monospace"; g.fillStyle = '#67e8f9'; g.textAlign = 'left';
  g.fillText(cs.label, x0 + 12, y0 + 22);
  g.font = "500 12px Barlow, sans-serif"; g.fillStyle = 'rgba(203,213,225,0.75)';
  g.fillText(cs.sub, x0 + 12, y0 + 39);
  g.strokeStyle = 'rgba(99,102,241,0.22)'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  g.restore();
  khbLeave(cs);
}

/* ---------------------------------- running ---------------------------------- */
const KHB = {
  stages: [], running: false, slow: 1, paused: false,
  mount(cv, kind) {
    const st = khbStageNew(cv, kind);
    if (kind === 'hero') khbHero(st);
    else if (kind === 'sun') khbSunStage(st);
    else if (kind === 'moments') khbMomentsStage(st);
    else if (kind === 'moves') { khbMomentsStage(st, KHB_MOVES); st.kind = 'moments'; st.cols = 3; }
    KHB.stages.push(st);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { for (const e of es) st.visible = e.isIntersecting; }).observe(cv);
    }
    if (!KHB.running) { KHB.running = true; KHB.last = performance.now(); requestAnimationFrame(KHB.frame); }
    return st;
  },
  /* One cell, full size, stepped to t seconds of its own time and held there:
     for looking at a single frame. kind 'moments' | 'sun', key as in the lists. */
  focus(cv, kind, key, t) {
    const st = KHB.mount(cv, kind);
    st.cells = st.cells.filter(c => c.key === key);
    st.one = true; st.hold = t; st.clock = 0;
    for (const cs of st.cells) cs.loop = Math.max(cs.loop || 0, t + 1);
    // straight there, drawing every 1/60 s on the way as a run at 60 fps would
    while (st.clock < t - 1e-9) { const d = Math.min(1 / 60, t - st.clock); KHB.run(st, d); st.clock += d; }
    return st;
  },
  frame(now) {
    const dt0 = Math.min(0.05, (now - KHB.last) / 1000);
    KHB.last = now;
    const dt = KHB.paused ? 0 : dt0 * KHB.slow;
    for (const st of KHB.stages) {
      if (!st.visible || !st.cv.isConnected) continue;
      let d = dt;
      if (st.hold !== undefined) { d = clamp(st.hold - st.clock, 0, 1 / 30); st.clock += d; }
      try { KHB.run(st, d); } catch (err) { console.error('KHB stage', st.kind, err); st.visible = false; }
    }
    requestAnimationFrame(KHB.frame);
  },
  fit(st) {
    const r = st.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (st.w !== w || st.h !== h || st.dpr !== dpr) {
      st.w = w; st.h = h; st.dpr = dpr;
      st.cv.width = Math.round(w * dpr); st.cv.height = Math.round(h * dpr);
    }
  },
  run(st, dt) {
    KHB.fit(st);
    const g = st.g;
    g.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#04030c'; g.fillRect(0, 0, st.w, st.h);
    if (st.kind === 'hero') {
      // fixed steps, as a run takes them
      st.acc = (st.acc || 0) + dt;
      while (st.acc >= 1 / 120) { khbEnter(st); khbStep(st, 1 / 120); khbLeave(st); st.acc -= 1 / 120; }
      khbEnter(st);
      W = st.w; H = st.h;
      const z = st.zoomWant * Math.min(st.w / 1100, st.h / 640) * (KHB.zoom || 1);
      camZoom = z;
      cam.x = moDecay(cam.x, P.x, 0.25, dt || 0.016); cam.y = moDecay(cam.y, P.y, 0.25, dt || 0.016);
      const tr = cam.trauma * cam.trauma;
      cam.sx = (Math.sin(uiTime * 61) + Math.sin(uiTime * 37)) * 9 * tr; cam.sy = (Math.sin(uiTime * 53) + Math.cos(uiTime * 29)) * 9 * tr;
      g.save();
      g.translate(st.w / 2 + cam.sx, st.h / 2 + cam.sy); g.scale(z, z); g.translate(-cam.x, -cam.y);
      khbWorld(st);
      g.restore();
      khbScreen(st);
      if (KHB.hud) khArt('hud', P.kh, 18, 26, 120);
      khbLeave(st);
    } else if (st.kind === 'sun') {
      const n = st.cells.length, cols = st.one ? 1 : st.w > 900 ? 3 : 2, rows = Math.ceil(n / cols), gap = 10;
      const cw = (st.w - gap * (cols - 1)) / cols, ch = (st.h - gap * (rows - 1)) / rows;
      st.cells.forEach((cs, i) => {
        khbSunCellStep(cs, dt);
        khbSunCellDraw(st, cs, (i % cols) * (cw + gap), Math.floor(i / cols) * (ch + gap), cw, ch);
      });
    } else if (st.kind === 'moments') {
      const n = st.cells.length, cols = st.one ? 1 : 3, rows = Math.ceil(n / cols), gap = 10;
      const cw = (st.w - gap * (cols - 1)) / cols, ch = (st.h - gap * (rows - 1)) / rows;
      st.cells.forEach((cs, i) => {
        // a fixed step, so the physics holds at any frame rate; at half speed, to be looked at
        cs.acc = (cs.acc || 0) + dt * (st.one ? 1 : 0.5);
        while (cs.acc >= 1 / 120) { khbMomentStep(cs, 1 / 120); cs.acc -= 1 / 120; }
        khbMomentDraw(st, cs, (i % cols) * (cw + gap), Math.floor(i / cols) * (ch + gap), cw, ch);
      });
    }
    KHB_CUR = null;
  }
};
window.KHB = KHB;
