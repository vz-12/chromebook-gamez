/* ===========================================================================
   THROWBACK — THE PRANK (one day; scripts/throwback-build.mjs puts this in
   1.6.4's engine, just ahead of BOSSES)

   1. EVERY BOSS IS SUPERBUFFED. Spawned with PRANK.bossHp times its health
      and PRANK.bossDmg times its damage, and THE UNWRITTEN's pool (2.2
      million in 1.6.4) is PRANK.bossHp times bigger too.
   2. EVERY BOSS IS THE OLD UNWRITTEN. The moment a boss first acts, a twin of
      it stands up across the arena and the pair become 1.6.4's UNWRITTEN
      fight: one shared pool behind its 95% cut, damage that only sticks with
      both halves open, a page that tears under you and kills outright, your
      own cards copied and fired back, IT CLOSES, the seam, an attempt that
      speeds up the longer it runs (from PRANK.bossRage), and dying rewinds
      to the start of the fight instead of ending the run. Each keeps its own
      look and name. Closing one kills the boss as if it had died the
      ordinary way. Left alone: THE AMALGAM's limbs, THE FOUNDER, ONE POINT
      OH, and the borrowed shadows MALWARE and THE BOOKKEEPER summon.
   3. EVERY ENEMY IS THE AMALGAM. Every ordinary enemy walks like him (slow,
      straight at you, never stopping) and fires all nine of his pieces on
      their own clocks, the same volleys in the same numbers: the wardens'
      rings, FORGEHEART's arcs, NULL's lances, THE ARCHIVIST's spiral, THE
      CURATOR's wall, THE OTHER's mirror shots, the broodmothers' swarmers,
      and his quake. Enemy shots in the air are capped at PRANK.ebMax so a
      Chromebook keeps up, and his swarmers at PRANK.kidsMax bodies.
   ========================================================================= */
const PRANK = { bossHp: 5, bossDmg: 2, bossRage: 1.4, ebMax: 1500, kidsMax: 70 };

// the bosses that are fought some other way, and stay that way
const PRANK_KEEP = new Set(['unwritten', 'amalgam', 'founder', 'onepointoh']);

function prankBossOk(e) {
  return !PRANK_KEEP.has(e.boss) && !(e.shadow > 0) && !e.amalPart && !e.founder && !e.opo
      && !e.virus && !e.hacked && e.pvpPilot == null && !PVP && !e.dead;
}

/* Called by the boss shell (updateBoss) for every boss, every frame. True when
   the old UNWRITTEN's fight has the body and its own script must not run. */
function prankBoss(e, dt) {
  if (e.boss === 'unwritten') return false;           // the real one drives itself
  if (unwritten) {
    if (e === unwritten.a) { unwUpdate(dt); return true; }
    return e === unwritten.b;
  }
  if (!prankBossOk(e)) return false;
  return prankAdopt(e);
}

// a twin across the arena, and the two of them one UNWRITTEN
function prankAdopt(e) {
  const cx = (arena.x0 + arena.x1) / 2, cy = (arena.y0 + arena.y1) / 2;
  const tw = spawnEnemy('boss',
    clamp(2 * cx - e.x, arena.x0 + 90, arena.x1 - 90),
    clamp(2 * cy - e.y, arena.y0 + 90, arena.y1 - 90), { boss: e.boss });
  if (!tw) return false;
  e.unwSide = -1; tw.unwSide = 1;
  for (const z of [e, tw]) { z.floor = 0; z.armor = 0; z.absorb = 0; z.dr = 0; z.invuln = 0; z.vuln = 0; }
  // every attempt starts from a full hull, as THE UNWRITTEN's did, and goes back to it
  P.hp = P.maxHp;
  unwSnap = snapPlayer();
  const pool = prankPool();
  unwritten = { a: e, b: tw, hp: pool, maxHp: pool, t: 0,
                tok: pool / UNW_TARGET_SEC * ENDGAME_BURST,
                aHitT: 0, bHitT: 0, pending: 0,
                tearT: 2.2, writeT: 6, ups: {}, atkT: 2.4, phase: 0,
                prank: true, sa: { x: e.x, y: e.y }, sb: { x: tw.x, y: tw.y } };
  e.maxHp = tw.maxHp = pool; e.hp = tw.hp = pool;
  unwTears = []; unwDeadT = 0;
  bossAlive = true;
  banner(BOSSES[e.boss].name + ' · UNWRITTEN', UNW_COL, 3.4);
  ringFx(e.x, e.y, 20, 700, UNW_INK, 1.1, 8);
  ringFx(tw.x, tw.y, 20, 700, UNW_INK, 1.1, 8);
  shake(1.2); Audio_.boom();
  return true;
}

function prankPool() {
  const deaths = RUN.unwrittenDeaths || 0;
  return UNW_POOL * Math.max(0.35, 1 - deaths * UNW_ATTRITION);
}

// dying: the same boss, from the top, a little shorter (unwRewind)
function prankRewind() {
  const u = unwritten;
  restorePlayer(unwSnap);
  for (const z of enemies) if (!z.dead && z.type !== 'boss') z.dead = true;
  ebullets.length = 0; bullets.length = 0; unwTears = [];
  const pool = prankPool();
  Object.assign(u, { hp: pool, maxHp: pool, t: 0, tok: pool / UNW_TARGET_SEC * ENDGAME_BURST,
                     aHitT: 0, bHitT: 0, pending: 0, tearT: 2.2, writeT: 6, ups: {}, atkT: 2.4,
                     phase: 0, touchT: 0, rushT: undefined, rushWind: undefined });
  for (const [z, s] of [[u.a, u.sa], [u.b, u.sb]]) {
    if (!z || z.dead) continue;
    z.x = s.x; z.y = s.y; z.vx = z.vy = 0; z.hp = z.maxHp = pool;
  }
  banner('AGAIN', UNW_INK, 2.4);
}

// closed: the boss dies the way it always did, so the run goes on (unwWin)
function prankWin(u) {
  unwritten = null; unwTears = []; unwDeadT = 0;
  ebullets.length = 0;
  const b = u.b;
  if (b && !b.dead) { b.floor = undefined; b.dead = true; }
  banner('IT IS WRITTEN', UNW_COL, 3.0);
  const a = u.a;
  if (a && !a.dead) {
    a.floor = undefined; a.invuln = 0; a.hp = 0;
    try { killEnemy(a); } catch (err) { a.dead = true; bossAlive = false; }
  } else bossAlive = false;
}

// drawn as themselves (drawEnemiesBody), so the paper is left off; what stays
// of it is the glow, and the ink when a half is open (drawUnwritten)
function prankOpenGlow(u) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [e, open] of [[u.a, u.aHitT], [u.b, u.bHitT]]) {
    if (!e || e.dead) continue;
    drawGlow(e.x, e.y, e.r * 2.4, UNW_COL, 0.14 + clamp(e.flash || 0, 0, 1) * 0.25);
    if (open > 0) drawGlow(e.x, e.y, e.r * 2.8, UNW_INK, 0.4 * (open / LINK_HEAL));
  }
  ctx.restore();
}

/* ------------------------- every enemy, THE AMALGAM ------------------------ */
const PRANK_AMAL_TYPES = new Set(['grunt', 'brute', 'spitter', 'dasher', 'splitter', 'turret', 'bomber',
  'swarmer', 'sentinel', 'phaser', 'healer', 'artillery', 'wraith', 'revenant', 'redactor', 'mimic',
  'prism', 'gourd', 'jack', 'creeper', 'scarecrow', 'lurker', 'poltergeist']);

function prankAmalOk(e) {
  return PRANK_AMAL_TYPES.has(e.type) && !e.hacked && !(e.shadow > 0) && !e.amalPart
      && !e.founder && !e.opo && !e.virus && e.pvpPilot == null && !PVP;
}

// in place of its own script (updateEnemies): his walk, his nine guns, his quake
function prankAmal(e, dt, TG, ux, uy) {
  const frac = e.hp / e.maxHp;
  const ph = frac > 0.66 ? 0 : frac > 0.33 ? 1 : 2;
  const spd = 26 + ph * 12;                            // amalUpdate's
  e.vx = ux * spd; e.vy = uy * spd * 0.5;
  e.ang = Math.atan2(uy, ux);
  if (!e.amal)
    e.amal = { t: 0, quakeT: simRnd(7.5, 2),
               parts: AMAL_PARTS.map(p => ({ key: p.key, cd: simRnd(2, 0.4) })) };
  const a = e.amal;
  a.t += dt;
  for (const p of a.parts) {
    p.cd -= dt;
    if (p.cd <= 0) prankAmalFire(e, a, p, ph, TG);
  }
  a.quakeT -= dt;
  if (a.quakeT <= 0) { a.quakeT = 7.5 - ph * 1.6; prankAmalQuake(e, ph); }
}

// amalFire, from the enemy instead of from a piece of him
function prankAmalFire(e, a, p, ph, TG) {
  const toP = Math.atan2(TG.y - e.y, TG.x - e.x);
  const dm = 12 + ph * 4;
  const shot = (ang, spd, r, col) => {
    if (ebullets.length >= PRANK.ebMax) return null;
    const b = { x: e.x + Math.cos(ang) * e.r, y: e.y + Math.sin(ang) * e.r,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                r: r || 6, dmg: dm, life: 6, col: col || AMAL_COL };
    ebullets.push(b); return b;
  };
  switch (p.key) {
    case 'warden': {                       // rings
      const n = 16 + ph * 5, off = simRnd(TAU);
      for (let k = 0; k < n; k++) shot(off + k * TAU / n, 210 + ph * 30, 6, '#ef4444');
      p.cd = 2.0 - ph * 0.35; break;
    }
    case 'forgeheart': {                   // four sweeping arcs
      const base = a.t * 1.4;
      for (let q = 0; q < 4; q++)
        for (let k = 0; k < 5; k++)
          shot(base + q * TAU / 4 + k * 0.09, 190, 7, '#f97316');
      p.cd = 0.85 - ph * 0.12; break;
    }
    case 'broodmother': {                  // it still lays
      for (let k = 0; k < 2 + ph; k++) {
        if (enemies.length >= PRANK.kidsMax) break;
        const ang = simRnd(TAU);
        const s = spawnEnemy('swarmer',
          clamp(e.x + Math.cos(ang) * 70, arena.x0 + 40, arena.x1 - 40),
          clamp(e.y + Math.sin(ang) * 70, arena.y0 + 40, arena.y1 - 40), { elite: false });
        if (s) { s.shadow = 9; s.xp = 0; s.score = 0; }
      }
      p.cd = 3.4 - ph * 0.5; break;
    }
    case 'nullcore': {                     // aimed lances
      for (let k = -2; k <= 2; k++) shot(toP + k * 0.1, 460 + ph * 60, 9, '#f0abfc');
      p.cd = 1.5 - ph * 0.25; break;
    }
    case 'archivist': {                    // spiral
      for (let k = 0; k < 3; k++) shot(a.t * 3.1 + k * TAU / 3, 240, 6, '#a78bfa');
      p.cd = 0.16; break;
    }
    case 'curator': {                      // a wall with one gap
      const gap = simRnd(TAU), n = 30;
      for (let k = 0; k < n; k++) {
        const ang = k * TAU / n;
        if (Math.abs(((ang - gap + Math.PI) % TAU + TAU) % TAU - Math.PI) < 0.5) continue;
        shot(ang, 165, 6, '#e2e8f0');
      }
      p.cd = 2.6 - ph * 0.4; break;
    }
    case 'theother': {                     // it mirrors you
      const mx = 2 * ((arena.x0 + arena.x1) / 2) - TG.x;
      const my = 2 * ((arena.y0 + arena.y1) / 2) - TG.y;
      const ang = Math.atan2(my - e.y, mx - e.x);
      for (let k = -1; k <= 1; k++) shot(ang + k * 0.16, 330, 7, '#5eead4');
      p.cd = 1.1 - ph * 0.18; break;
    }
    default: p.cd = 1;
  }
}

// amalQuake: the same ring of shots off the floor, without the flash (dozens
// of these at once would strobe) and with a quieter thud
function prankAmalQuake(e, ph) {
  shakeAt(e.x, e.y, 0.5);
  groundWave(e.x, e.y, { life: 2.2, speed: 780, amp: 30, width: 150, col: '#fbbf24' });
  Audio_.tone(60, 0.3, 'square', 0.05, 30);
  const n = 26 + ph * 8;
  for (let k = 0; k < n && ebullets.length < PRANK.ebMax; k++) {
    const ang = k * TAU / n + simRnd(0.05, -0.05);
    ebullets.push({ x: e.x, y: e.y,
      vx: Math.cos(ang) * (170 + ph * 40),
      vy: Math.sin(ang) * (170 + ph * 40) * 0.55,
      r: 8, dmg: 14, life: 5, col: '#fbbf24' });
  }
  ringFx(e.x, e.y, 10, 300, '#fbbf24', 0.6, 4);
}

