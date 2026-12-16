/* ===========================================================================
   KHEPRI: THE FUSION — the art (khepri-art/README.md)
   Fills KH_ART, the fusion's art hooks (KHEPRI-FUSION.md, "Art hooks"). A
   hook this file leaves out, or one that throws, falls back to its stand-in
   in KH_STAND, so it can be drawn a piece at a time.

   The rules it is drawn to (the canvas's ART DIRECTION board):
     - The sun is the weapon and the hitbox: its disc is a true circle at
       exactly s.r, always. Speed is damage (a blow goes with its square), so
       speed has to read: the trail is a fixed time long (so its length IS the
       speed), the leading limb burns brighter, and past a throw it sheds
       ghosts and a bow shock. Nothing stretches the disc.
     - It rolls. Its surface is a sphere of sunspots and granules turned by
       how far it has gone (rolling, not sliding), so how fast it is going and
       which way can be read off its face; Z's spin turns it about the view.
     - Value: white only at the core and in the first frames of an impact;
       the body of the sun in the ice and cyan, the limb blue going violet;
       the chain dark until it is taut, when it lights (taut, it strikes).
     - Every moment fast in, slow out: the peak in its first quarter, the rest
       a long fall-off. Size and brightness go with what it did (a hit's flash
       with its speed squared, as the damage goes).
     - Cheap enough for a school Chromebook: no shadowBlur, no reads of the
       canvas, glows from the cached sprites, particle pools capped.

   Hooks (K is P.kh; see the block's comment in index.html for when each runs):
     floor, under, chain, sun, hull, over, screen, fx
   It only reads the simulation; its memory is its own bag (khaG). Its
   randomness is Math.random, never the simulation's.
=========================================================================== */
const KHA = {
  white: '#f0fdff', ice: '#cffafe', pale: '#a5f3fc', cyan: '#22d3ee', sky: '#38bdf8', azure: '#3b82f6',
  blue: '#2563eb', indigo: '#312e81', violet: '#6d28d9', orchid: '#a855f7', plum: '#4c1d95',
  ink: '#050414', chitin: '#0c0a24', chitin2: '#191343', night: '#020617',
  LINK: 10.5,          // a link of the chain, px
  TRAIL_T: 0.2,        // the trail keeps this much of the sun's path, s: its length is its speed
  ROPE_N: 26,          // points in the chain's own (cosmetic) rope
  g: null
};

/* --------------------------------- the bag --------------------------------- */
function khaG(K) {
  let G = KHA.g;
  if (!G || G.K !== K) {
    G = KHA.g = {
      K, t: 0, dt: 0, at: -1, frame: -1,
      parts: moPool(), rings: [], marks: [], tracks: [], flashes: [], pulses: [],
      trail: [], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], sx: null, sy: null, spun: 0,
      feats: khaFeatures(), rope: null, taut: 0, ropeLen: 0,
      jaw: 0, jawV: 0, kickAt: -9, catchAt: -9, catchK: 0, throwAt: -9, hitAt: -9, hitK: 0,
      hurt: 0, exhaust: [], lean: 0, lastAng: null
    };
  }
  return G;
}
// once a frame, from whichever hook runs first: the art's clock and everything it steps
function khaFrame(K) {
  const G = khaG(K);
  if (G.frame === uiTime) return G;
  G.frame = uiTime;
  const dt = G.at < 0 ? 1 / 60 : clamp(uiTime - G.at, 0, 0.1);
  G.at = uiTime; G.dt = dt; G.t += dt;
  const s = K.sun;
  // the sun rolls by how far it went; Z turns it about the view
  if (!(s.gone > 0)) {
    if (G.sx !== null) {
      const dx = s.x - G.sx, dy = s.y - G.sy, d = Math.hypot(dx, dy);
      if (d > 1e-3 && d < 600) khaRoll(G.rot, -dy / d, dx / d, d / Math.max(8, s.r));
    }
    const spin = (K.z > 0 ? 9 : 0) + (K.sw && !K.sw.inside ? 16 : 0);
    if (spin) khaTurn(G.rot, spin * dt);
    G.spun += spin * dt;
    khaOrtho(G.rot);
  }
  G.sx = s.x; G.sy = s.y;
  // its path: the trail (out) and the track it rolls into the floor
  const out = !s.held && !(s.gone > 0);
  if (out) G.trail.unshift({ x: s.x, y: s.y, t: G.t });
  else G.trail.length = 0;
  while (G.trail.length > 2 && G.t - G.trail[G.trail.length - 1].t > KHA.TRAIL_T) G.trail.pop();
  if (!(s.gone > 0)) {
    const last = G.tracks[0];
    if (!last || Math.hypot(s.x - last.x, s.y - last.y) > 7) G.tracks.unshift({ x: s.x, y: s.y, t: G.t, r: s.r, out });
    while (G.tracks.length && G.t - G.tracks[G.tracks.length - 1].t > 1.4) G.tracks.pop();
    if (G.tracks.length > 220) G.tracks.length = 220;
  }
  // the jaws: a spring, kicked open on a throw, shut on a catch
  const want = K.sw ? khaSwJaw(K.sw) : s.held ? 0.08 : out ? 0.18 : 0.12;
  G.jawV += ((want - G.jaw) * 260 - G.jawV * 22) * dt;
  G.jaw = clamp(G.jaw + G.jawV * dt, -0.1, 1.3);
  // the hull's lean: how hard he is turning
  const a = P.ang || 0;
  if (G.lastAng !== null) G.lean = moDecay(G.lean, clamp(moWrap(a - G.lastAng) / Math.max(dt, 1e-3) * 0.06, -0.5, 0.5), 0.08, dt);
  G.lastAng = a;
  // the exhaust: where his tail has been
  const rx = P.x - Math.cos(a) * 15, ry = P.y - Math.sin(a) * 15;
  G.exhaust.unshift({ x: rx, y: ry, t: G.t });
  while (G.exhaust.length > 2 && G.t - G.exhaust[G.exhaust.length - 1].t > 0.16) G.exhaust.pop();
  // what was let loose
  moPartsStep(dt, G.parts);
  for (let i = G.rings.length - 1; i >= 0; i--) if (G.t - G.rings[i].t0 > G.rings[i].life) G.rings.splice(i, 1);
  for (let i = G.flashes.length - 1; i >= 0; i--) if (G.t - G.flashes[i].t0 > G.flashes[i].life) G.flashes.splice(i, 1);
  for (let i = G.marks.length - 1; i >= 0; i--) if (G.t - G.marks[i].t0 > G.marks[i].life) G.marks.splice(i, 1);
  for (let i = G.pulses.length - 1; i >= 0; i--) if (G.t - G.pulses[i].t0 > 0.32) G.pulses.splice(i, 1);
  G.taut = moDecay(G.taut, G.tautNow ? 1 : 0, 0.035, dt);
  G.tautNow = false;
  // REBIRTH's shell, broken open as he can be touched again
  if (G.rebornAt !== undefined && !G.rebornPop && G.t - G.rebornAt >= KH.REBIRTH_IFRAME) {
    G.rebornPop = true;
    khaShatter(G, P.x, P.y, 22, 14);
    khaRing(G, P.x, P.y, 20, 60, 0.3, 2, KHA.ice, 0.8);
  }
  return G;
}

/* ------------------------------ a little maths ------------------------------ */
const khaSmooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const khaOut3 = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const khaOut5 = u => 1 - Math.pow(1 - clamp(u, 0, 1), 5);
// R ← (rotation about the in-plane axis (ax, ay) by th) · R : a ball rolling along (ay, -ax)
function khaRoll(R, ax, ay, th) {
  const c = Math.cos(th), s = Math.sin(th), C = 1 - c;
  const m = [c + ax * ax * C, ax * ay * C, ay * s,
             ay * ax * C, c + ay * ay * C, -ax * s,
             -ay * s, ax * s, c];
  khaMulL(R, m);
}
// R ← (rotation about the view axis by th) · R : Z's spin
function khaTurn(R, th) {
  const c = Math.cos(th), s = Math.sin(th);
  khaMulL(R, [c, -s, 0, s, c, 0, 0, 0, 1]);
}
function khaMulL(R, m) {
  const o = R.slice();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    R[i * 3 + j] = m[i * 3] * o[j] + m[i * 3 + 1] * o[3 + j] + m[i * 3 + 2] * o[6 + j];
}
function khaOrtho(R) {
  // Gram-Schmidt on the columns, so a long run's rounding never skews the ball
  let ax = R[0], ay = R[3], az = R[6], l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
  let bx = R[1], by = R[4], bz = R[7]; const d = ax * bx + ay * by + az * bz;
  bx -= d * ax; by -= d * ay; bz -= d * az; l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  R[0] = ax; R[3] = ay; R[6] = az; R[1] = bx; R[4] = by; R[7] = bz; R[2] = cx; R[5] = cy; R[8] = cz;
}
const khaApply = (R, p, o) => {
  o[0] = R[0] * p[0] + R[1] * p[1] + R[2] * p[2];
  o[1] = R[3] * p[0] + R[4] * p[1] + R[5] * p[2];
  o[2] = R[6] * p[0] + R[7] * p[1] + R[8] * p[2];
  return o;
};

/* The sun's face, made once: granules spread evenly over the sphere (a
   Fibonacci lattice, jittered), sunspot groups in two belts either side of
   its equator as a real star's are, and dark filaments. */
function khaFeatures() {
  const gran = [], spots = [], fil = [], N = 90, ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    // jittered well off the lattice, and some of them big (the supergranules), so it mottles
    const z = clamp(1 - 2 * (i + 0.5) / N + (Math.random() - 0.5) * 0.06, -1, 1), r = Math.sqrt(1 - z * z), a = i * ga + Math.random() * 1.2;
    const big = Math.random() < 0.18;
    gran.push({ p: [Math.cos(a) * r, Math.sin(a) * r, z], s: big ? 0.16 + Math.random() * 0.08 : 0.05 + Math.random() * 0.06,
                b: big ? 0.35 + Math.random() * 0.3 : 0.4 + Math.random() * 0.6 });
  }
  const belt = (lat, lon, n) => {
    for (let k = 0; k < n; k++) {
      const la = lat + (Math.random() - 0.5) * 0.18, lo = lon + k * 0.2 + (Math.random() - 0.5) * 0.08;
      spots.push({ p: [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)],
                   s: (k ? 0.06 : 0.1) + Math.random() * 0.04 });
    }
  };
  belt(0.42, 0.3, 3); belt(-0.38, 2.4, 2); belt(0.3, 4.1, 2); belt(-0.5, 5.2, 3);
  for (let k = 0; k < 3; k++) {
    const la = (Math.random() - 0.5) * 1.6, lo = Math.random() * TAU, pts = [];
    for (let j = 0; j < 7; j++) {
      const l2 = la + Math.sin(j * 0.9 + k) * 0.08, o2 = lo + j * 0.11;
      pts.push([Math.cos(l2) * Math.cos(o2), Math.cos(l2) * Math.sin(o2), Math.sin(l2)]);
    }
    fil.push(pts);
  }
  return { gran, spots, fil };
}

/* ================================== THE SUN ================================== */
function khaSunSpeed(K, s) {
  return s.held ? Math.hypot(P.vx || 0, P.vy || 0) : Math.hypot(s.vx || 0, s.vy || 0);
}
function khaSun(K, s) {
  const G = khaFrame(K);
  if (s.gone > 0) return khaSeed(K, s, G);
  let x = s.x, y = s.y, r = Math.max(3, s.r);
  // the fusion's beat: it grows from a spark at his jaws (the room is held, so the disc may lie)
  if (K.fuseT > 0) r *= Math.max(0.04, btlBackOut(khaSmooth(0.12, 0.8, khaFuseU(K))));
  // the swallow's jaws: squeezed into his mouth
  if (K.sw && K.sw.t >= KH.V_REEL) {
    const a = P.ang || 0, u = khaSmooth(KH.V_REEL + 0.12, KH.V_JAWS, K.sw.t);
    x = lerp(x, P.x + Math.cos(a) * (P.r + 4), u); y = lerp(y, P.y + Math.sin(a) * (P.r + 4), u);
    r *= lerp(1, 0.05, u * u);
  }
  const vx = s.held ? P.vx || 0 : s.vx, vy = s.held ? P.vy || 0 : s.vy, sp = Math.hypot(vx, vy);
  const ux = sp > 1 ? vx / sp : 1, uy = sp > 1 ? vy / sp : 0, va = Math.atan2(uy, ux);
  const fast = s.held ? 0 : khaSmooth(300, 1500, sp), hyper = s.held ? 0 : khaSmooth(1450, 2300, sp);
  const m0 = khM0(), fed = clamp((s.m - m0) / Math.max(0.01, khMMax() - m0), 0, 1);
  const breathe = 0.5 + 0.5 * Math.sin(G.t * 2.3);
  // a catch squashes the light into him for a moment; a hit flares it
  const caught = clamp(1 - (G.t - G.catchAt) / 0.22, 0, 1) * G.catchK;
  const flare = clamp(1 - (G.t - G.hitAt) / 0.18, 0, 1) * G.hitK;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // the light it throws on everything round it
  drawGlow(x, y, r * (3.4 + 0.6 * fed + 1.2 * flare), KHA.blue, 0.17 + 0.06 * breathe + 0.1 * fed);
  drawGlow(x, y, r * (2.05 + 0.3 * flare), KHA.sky, 0.26 + 0.12 * flare - 0.1 * caught);
  // the trail: a fixed time of its path, so its length is its speed
  if (G.trail.length > 2 && fast > 0.01) khaTrail(G, r, fast, hyper);
  // past a throw's speed it is ahead of its own light: ghosts of where it just was
  if (hyper > 0.01 && G.trail.length > 3) {
    for (let i = 1; i <= 3; i++) {
      const q = G.trail[Math.min(G.trail.length - 1, i)];
      ctx.globalAlpha = 0.14 * hyper * (1 - i / 4);
      ctx.fillStyle = i === 1 ? KHA.pale : KHA.sky;
      ctx.beginPath(); ctx.arc(q.x, q.y, r * (1 - 0.04 * i), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  khaCorona(G, K, x, y, r, va, fast, fed, breathe);
  ctx.restore();

  // the disc: limb dark and violet, the core white only at its heart
  khaDisc(G, K, x, y, r, ux * fast, uy * fast, fed, flare);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // the leading limb, burning where it meets the air
  if (fast > 0.01) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(KHA.ice, 0.18 + 0.55 * fast); ctx.lineWidth = 1.5 + 3.5 * fast;
    ctx.beginPath(); ctx.arc(x, y, r - 1.5, va - 1.15, va + 1.15); ctx.stroke();
    ctx.strokeStyle = rgba(KHA.white, 0.5 * fast); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, r - 0.6, va - 0.7, va + 0.7); ctx.stroke();
  }
  // the bow shock, and the lines of the air going past it
  if (hyper > 0.01) {
    // the bow shock: a crescent of compressed air, brightest at its nose, feathered to nothing at its horns
    for (let i = 0; i < 5; i++) {
      const span = 1.25 - i * 0.22, R = r * (1.1 + 0.035 * i);
      ctx.strokeStyle = rgba(i > 2 ? KHA.ice : KHA.sky, (0.1 + 0.07 * i) * hyper); ctx.lineWidth = r * (0.1 - 0.012 * i);
      ctx.beginPath(); ctx.arc(x + ux * r * 0.04 * i, y + uy * r * 0.04 * i, R, va - span, va + span); ctx.stroke();
    }
    const nx = -uy, ny = ux;
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, off = r * (0.55 + 0.22 * (i >> 1)) * side;
      const ph = (G.t * 7 + i * 0.37) % 1, L = r * (0.9 + 1.4 * hyper) * (0.6 + 0.4 * Math.sin(i * 2.1));
      const bx = x + nx * off + ux * r * (0.6 - ph * 1.8), by = y + ny * off + uy * r * (0.6 - ph * 1.8);
      ctx.strokeStyle = rgba(KHA.pale, 0.3 * hyper * Math.sin(ph * Math.PI)); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - ux * L, by - uy * L); ctx.stroke();
    }
  }
  // Z: spun, it throws arms of plasma off its limb
  if (K.z > 0) khaSpinArms(G, K, x, y, r);
  ctx.restore();
}

// the trail: tapering bands along where it was, hot to cold
function khaTrail(G, r, fast, hyper) {
  const pts = G.trail;
  // widths are of the whole band, against the sun's diameter; it holds its width, then tapers
  const bands = [[1.9, KHA.violet, 0.13], [1.55, KHA.blue, 0.2], [1.1, KHA.sky, 0.26], [0.55, KHA.pale, 0.38], [0.18, KHA.white, 0.5]];
  const pw = 1.6 + 0.8 * hyper;
  for (const [w, col, a] of bands) {
    moRibbon(pts, r * w, 0, { cap: 'round', ease: u => Math.pow(u, pw) });
    ctx.fillStyle = rgba(col, a * (0.35 + 0.65 * fast));
    ctx.fill();
  }
}

// a flicker: three sines out of step, 0..1, for fire that never repeats a frame
const khaFlick = (t, i) => 0.5 + 0.2 * Math.sin(t * 9.1 + i * 2.3) + 0.17 * Math.sin(t * 14.7 + i * 5.1) + 0.13 * Math.sin(t * 23.3 + i * 1.7);
function khaCorona(G, K, x, y, r, va, fast, fed, breathe) {
  const t = G.t, back = va + Math.PI;
  // the atmosphere: a thin ring of light hugging the limb
  const ag = ctx.createRadialGradient(x, y, r * 0.92, x, y, r * 1.3);
  ag.addColorStop(0, rgba(KHA.pale, 0.5)); ag.addColorStop(0.35, rgba(KHA.sky, 0.22)); ag.addColorStop(1, rgba(KHA.blue, 0));
  ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, TAU); ctx.fill();
  /* the corona as blue fire: tongues licking off the limb, each flickering on
     its own, swept back by its speed (long behind it, flattened ahead) */
  const N = 26;
  for (const pass of [0, 1]) {
    for (let i = 0; i < N; i++) {
      let a = (i + (pass ? 0.5 : 0)) * TAU / N + Math.sin(t * 0.7 + i * 1.9) * 0.08 + t * 0.05;
      const d = moWrap(back - a), behind = Math.cos(d);
      a += d * 0.6 * fast;
      const f = khaFlick(t, i + pass * 31);
      const L = r * (pass ? 0.1 + 0.16 * f : 0.16 + 0.24 * f) * (1 + 0.25 * fed)
              * (1 + fast * (behind > 0 ? 2.2 * behind * behind : 0.7 * behind));
      if (L < 1.5) continue;
      const wid = r * (pass ? 0.055 : 0.085) * (0.8 + 0.4 * f), bend = Math.sin(t * 3.1 + i * 2.7) * L * 0.35;
      ctx.globalAlpha = pass ? 0.26 + 0.1 * f : 0.13 + 0.07 * breathe;
      ctx.fillStyle = pass ? KHA.pale : (i % 2 ? KHA.sky : KHA.azure);
      btlLeaf(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, a, L + r * 0.1, wid, bend);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // prominences: a few arches of plasma rising off the limb and falling back; more on a fed sun
  const n = 2 + Math.round(fed * 3);
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.16 + i / n + 0.21 * i) % 1, life = Math.pow(Math.sin(ph * Math.PI), 1.5);
    const a = i * TAU / n + 0.9 + t * 0.04 + Math.sin(i * 3.1) * 0.7, span = 0.1 + 0.05 * Math.sin(i * 1.7);
    const h = r * (0.08 + 0.2 * life) * (1 - 0.7 * fast);
    if (h < 1) continue;
    const x1 = x + Math.cos(a - span) * r * 0.98, y1 = y + Math.sin(a - span) * r * 0.98;
    const x2 = x + Math.cos(a + span) * r * 0.98, y2 = y + Math.sin(a + span) * r * 0.98;
    const cx = x + Math.cos(a) * (r + h * 2), cy = y + Math.sin(a) * (r + h * 2);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.strokeStyle = rgba(KHA.sky, 0.3 * life); ctx.lineWidth = Math.max(2, r * 0.09); ctx.stroke();
    ctx.strokeStyle = rgba(KHA.ice, 0.5 * life); ctx.lineWidth = Math.max(0.8, r * 0.025); ctx.stroke();
  }
  // a fed sun carries the ash of what it ate, round it
  const motes = Math.round(fed * 16);
  for (let i = 0; i < motes; i++) {
    const a = t * (0.6 + (i % 4) * 0.21) * (i % 2 ? 1 : -1) + i * 2.4, R = r * (1.1 + 0.28 * ((i * 0.618) % 1));
    const mx = x + Math.cos(a) * R, my = y + Math.sin(a) * R;
    drawGlow(mx, my, 6, KHA.violet, 0.5);
    ctx.fillStyle = rgba(KHA.orchid, 0.6);
    ctx.beginPath(); ctx.arc(mx, my, 1.3, 0, TAU); ctx.fill();
  }
}

const _khaV = [0, 0, 0];
function khaDisc(G, K, x, y, r, hx, hy, fed, flare) {
  ctx.save();
  // the photosphere: the hot heart pushed forward by its speed
  const g = ctx.createRadialGradient(x + hx * r * 0.32, y + hy * r * 0.32, r * 0.02, x, y, r);
  g.addColorStop(0, KHA.white);
  g.addColorStop(0.16, btlMix('#d6fbff', KHA.white, flare));
  g.addColorStop(0.42, btlMix('#8eeefc', '#c8f8ff', flare));
  g.addColorStop(0.68, '#3cc8f5');
  g.addColorStop(0.86, btlMix('#2f6af0', '#4338ca', fed));
  g.addColorStop(1, btlMix('#4c1fb8', '#3b0f8c', fed));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.clip();
  // its face, turning with the roll
  const F = G.feats, R = G.rot, v = _khaV;
  if (r > 7) {
    // the boil of its surface: soft cells of light, mottled, never dots
    ctx.globalCompositeOperation = 'lighter';
    const spr = glowSprite(KHA.ice);
    for (const q of F.gran) {
      khaApply(R, q.p, v);
      if (v[2] <= 0.05) continue;
      const z = v[2], gs = q.s * r * 1.6, ang = Math.atan2(v[1], v[0]);
      ctx.globalAlpha = 0.2 * q.b * khaSmooth(0.05, 0.6, z);
      ctx.save();
      ctx.translate(x + v[0] * r, y + v[1] * r); ctx.rotate(ang); ctx.scale(Math.max(0.2, z), 1);
      ctx.drawImage(spr, -gs, -gs, gs * 2, gs * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // sunspots: dark umbra in a violet penumbra, foreshortened toward the limb
    ctx.globalCompositeOperation = 'source-over';
    for (const q of F.spots) {
      khaApply(R, q.p, v);
      if (v[2] <= 0.02) continue;
      const z = v[2], ss = q.s * r, ang = Math.atan2(v[1], v[0]), px = x + v[0] * r, py = y + v[1] * r;
      const vis = khaSmooth(0.02, 0.35, z);
      ctx.globalAlpha = 0.32 * vis; ctx.fillStyle = KHA.violet;
      ctx.beginPath(); ctx.ellipse(px, py, ss * 1.7 * Math.max(0.12, z), ss * 1.7, ang, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.72 * vis; ctx.fillStyle = '#1b1150';
      ctx.beginPath(); ctx.ellipse(px, py, ss * Math.max(0.12, z), ss, ang, 0, TAU); ctx.fill();
    }
    // filaments: dark threads across the face
    ctx.lineCap = 'round';
    for (const f of F.fil) {
      let started = false, zs = 0;
      ctx.beginPath();
      for (const p of f) {
        khaApply(R, p, v);
        if (v[2] <= 0.08) { started = false; continue; }
        zs += v[2];
        if (!started) { ctx.moveTo(x + v[0] * r, y + v[1] * r); started = true; }
        else ctx.lineTo(x + v[0] * r, y + v[1] * r);
      }
      ctx.globalAlpha = 0.28 * clamp(zs / f.length, 0, 1); ctx.strokeStyle = KHA.plum; ctx.lineWidth = Math.max(1, r * 0.035);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // limb darkening over the face, so it is a ball and not a coin
  const lg = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
  lg.addColorStop(0, 'rgba(49,46,129,0)'); lg.addColorStop(0.75, 'rgba(49,46,129,0.12)'); lg.addColorStop(1, 'rgba(46,16,101,0.5)');
  ctx.fillStyle = lg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  // the edge that hits: crisp, exactly at r
  ctx.save();
  ctx.lineWidth = 1.4; ctx.strokeStyle = rgba('#2e1065', 0.75);
  ctx.beginPath(); ctx.arc(x, y, r - 0.7, 0, TAU); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 1; ctx.strokeStyle = rgba(KHA.pale, 0.35 + 0.4 * flare);
  ctx.beginPath(); ctx.arc(x, y, r + 0.4, 0, TAU); ctx.stroke();
  ctx.restore();
}

// Z, THE ROLLED SUN: three arms of plasma curling off the limb as it turns
function khaSpinArms(G, K, x, y, r) {
  const k = clamp(K.z / KH.Z_T, 0, 1), on = clamp((KH.Z_T - K.z) / 0.25, 0, 1) * clamp(K.z / 0.4, 0, 1);
  const rot = G.spun;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a0 = rot + i * TAU / 3;
    ctx.beginPath();
    for (let j = 0; j <= 12; j++) {
      const u = j / 12, a = a0 - u * 1.25, R = r * (0.92 + 0.5 * u);
      const px = x + Math.cos(a) * R, py = y + Math.sin(a) * R;
      j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = rgba(KHA.sky, 0.38 * on); ctx.lineWidth = r * 0.14; ctx.stroke();
    ctx.strokeStyle = rgba(KHA.ice, 0.6 * on); ctx.lineWidth = r * 0.04; ctx.stroke();
  }
  // the air it drags round with it: short streaks circling just off the limb
  for (let i = 0; i < 7; i++) {
    const a = rot * 1.3 + i * TAU / 7 + Math.sin(i * 3.7) * 0.4, R = r * (1.08 + 0.1 * ((i * 0.37) % 1));
    ctx.strokeStyle = rgba(KHA.pale, 0.3 * on * (0.6 + 0.4 * k)); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, R, a, a + 0.32 + 0.2 * k); ctx.stroke();
  }
}

/* No sun: the seed of the next one at his jaws, growing for KH.REGROW, and
   the ring of the sun to come filling as it does, so how long is left can be
   read off the room and not only the HUD. */
function khaSeed(K, s, G) {
  const k = clamp(1 - s.gone / KH.REGROW, 0, 1), R = KH.R * Math.sqrt(khM0() / KH.M);
  const x = s.x, y = s.y, rs = 3 + (R * 0.42 - 3) * k * k;
  const beat = Math.pow(Math.max(0, Math.sin(G.t * 5.2)), 12);
  ctx.save();
  ctx.setLineDash([3, 6]); ctx.lineDashOffset = -G.t * 8;
  ctx.strokeStyle = rgba(KHA.violet, 0.22); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(KHA.sky, 0.32); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  drawGlow(x, y, rs * 4 + 10, KHA.blue, 0.22 + 0.2 * beat);
  drawGlow(x, y, rs * 2.2 + 4, KHA.sky, 0.4 + 0.3 * beat);
  const g = ctx.createRadialGradient(x, y, 0, x, y, rs);
  g.addColorStop(0, KHA.white); g.addColorStop(0.5, KHA.pale); g.addColorStop(1, rgba(KHA.blue, 0.6));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rs * (1 + 0.12 * beat), 0, TAU); ctx.fill();
  // light falling into it
  for (let i = 0; i < 6; i++) {
    const ph = (G.t * 0.5 + i / 6) % 1, a = i * 1.7 + G.t * 0.3, d = rs + (R - rs) * (1 - ph);
    ctx.fillStyle = rgba(KHA.pale, 0.5 * Math.sin(ph * Math.PI));
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* ================================= THE CHAIN =================================
   Its own rope, cosmetic: the game's chain is one spring between two
   weights; this is what it looks like. Pinned at the jaws and the sun's
   clasp, swept between frames, it can only pull: slack, it lies where it was
   dragged (the floor holds it), and taut it is drawn straight, as the line
   that strikes. Its links light as it goes taut. */
function khaRope(G, x0, y0, x1, y1, L) {
  const n = KHA.ROPE_N;
  let R = G.rope;
  if (!R || G.t - R.seen > 0.2) {
    R = G.rope = { p: [], seen: G.t, ax: x0, ay: y0, bx: x1, by: y1 };
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), x = lerp(x0, x1, u), y = lerp(y0, y1, u);
      R.p.push({ x, y, px: x, py: y });
    }
  }
  if (R.seen === G.t) return R;
  R.seen = G.t;
  const rest = L / (n - 1), dt = G.dt, steps = clamp(Math.ceil(dt * 240), 1, 16), h = dt / steps;
  const keep = Math.exp(-7 * h), p = R.p;
  for (let k = 1; k <= steps; k++) {
    const u = k / steps;
    for (let i = 1; i < n - 1; i++) {
      const q = p[i], vx = (q.x - q.px) * keep, vy = (q.y - q.py) * keep;
      q.px = q.x; q.py = q.y; q.x += vx; q.y += vy;
    }
    p[0].x = lerp(R.ax, x0, u); p[0].y = lerp(R.ay, y0, u);
    p[n - 1].x = lerp(R.bx, x1, u); p[n - 1].y = lerp(R.by, y1, u);
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < n - 1; i++) {
        const a = p[i], b = p[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d <= rest || d < 1e-6) continue;                 // a chain does not push
        const wa = i === 0 ? 0 : 1, wb = i + 1 === n - 1 ? 0 : 1, W = wa + wb;
        if (!W) continue;
        const c = (d - rest) / d / W;
        a.x += dx * c * wa; a.y += dy * c * wa; b.x -= dx * c * wb; b.y -= dy * c * wb;
      }
    }
  }
  R.ax = x0; R.ay = y0; R.bx = x1; R.by = y1;
  return R;
}
const _khaPts = [];
function khaChain(K, x0, y0, x1, y1, taut) {
  const G = khaFrame(K), s = K.sun, r = Math.max(3, s.r);
  // the clasp sits on the sun's limb, on the side toward him
  const dx = x0 - x1, dy = y0 - y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const cx = x1 + ux * r * 0.92, cy = y1 + uy * r * 0.92;
  if (taut || K.sw) G.tautNow = true;
  const R = khaRope(G, x0, y0, cx, cy, Math.max(4, K.len - r * 0.92 - (P.r || 13)));
  const T = G.taut, n = R.p.length;
  _khaPts.length = 0;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), q = R.p[i];
    _khaPts.push({ x: lerp(q.x, lerp(x0, cx, u), T), y: lerp(q.y, lerp(y0, cy, u), T) });
  }
  const line = moSample(_khaPts, 3);
  // how fast the chain goes across itself at its end: what it hits with
  const sweep = Math.abs((s.vx - (P.vx || 0)) * -uy + (s.vy - (P.vy || 0)) * ux);
  const live = Math.max(T * khaSmooth(150, 1100, sweep), K.sw ? 1 : 0);   // the swallow's reel: white-hot
  ctx.save();
  // energy along it, under the links: it lights as it goes taut and faster
  if (T > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); moSmooth(_khaPts);
    ctx.strokeStyle = rgba(KHA.blue, 0.18 * T + 0.2 * live); ctx.lineWidth = 9 + 6 * live; ctx.stroke();
    ctx.strokeStyle = rgba(KHA.sky, 0.25 * T + 0.3 * live); ctx.lineWidth = 3.5; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  // the links, every KHA.LINK px along it, face and edge in turn
  let acc = KHA.LINK * 0.5, idx = 0;
  const total = line.length;
  const pulse = khaPulseAt(G);
  for (let i = 1; i < total; i++) {
    const a = line[i - 1], b = line[i], sl = Math.hypot(b.x - a.x, b.y - a.y);
    let along = 0;
    while (acc <= sl) {
      const u = acc / (sl || 1), lx = lerp(a.x, b.x, u), ly = lerp(a.y, b.y, u);
      const ang = Math.atan2(b.y - a.y, b.x - a.x), w = (i - 1 + u) / (total - 1);
      const hot = Math.max(live * (0.35 + 0.65 * w), pulse ? Math.exp(-Math.pow((w - pulse.u) / 0.09, 2)) * pulse.k : 0);
      khaLink(lx, ly, ang, idx++ & 1, T, hot);
      acc += KHA.LINK; along++;
    }
    acc -= sl;
  }
  // the clasp: two prongs gripping the sun's limb
  khaClasp(cx, cy, Math.atan2(-uy, -ux), r, T, live);
  ctx.restore();
}
function khaPulseAt(G) {
  let best = null;
  for (const q of G.pulses) {
    const u = 1 - (G.t - q.t0) / 0.26;
    if (u < 0 || u > 1) continue;
    if (!best || q.k > best.k) best = { u, k: q.k * (0.5 + 0.5 * u) };
  }
  return best;
}
function khaLink(x, y, ang, edge, T, hot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  const rim = btlMix(btlMix('#3730a3', KHA.cyan, T * 0.7), KHA.white, hot);
  if (edge) {
    // edge on: a bar, its top catching the light
    ctx.fillStyle = KHA.chitin;
    roundRect(-6.4, -1.5, 12.8, 3, 1.5); ctx.fill();
    ctx.strokeStyle = rgba(rim, 0.55 + 0.45 * T); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = rgba(rim, 0.35 + 0.5 * hot);
    ctx.fillRect(-4.2, -0.4, 8.4, 0.8);
  } else {
    // face on: a carapace ring, an oval plate with its eye
    ctx.fillStyle = KHA.chitin2;
    ctx.beginPath(); ctx.ellipse(0, 0, 6.6, 3.9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(rim, 0.6 + 0.4 * T); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.fillStyle = KHA.ink;
    ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 1.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(KHA.violet, 0.7); ctx.lineWidth = 0.6; ctx.stroke();
  }
  if (hot > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(0, 0, 9 + 6 * hot, KHA.sky, 0.45 * hot);
  }
  ctx.restore();
}
function khaClasp(x, y, a, r, T, live) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const rim = btlMix('#4338ca', KHA.cyan, 0.4 + 0.6 * T);
  for (const sd of [-1, 1]) {
    // a prong from the clasp hugging the limb, a third of a radian round
    ctx.beginPath();
    const steps = 6;
    for (let j = 0; j <= steps; j++) {
      const u = j / steps, aa = a + Math.PI + sd * u * 0.42, R = r * (0.98 + 0.06 * Math.sin(u * Math.PI));
      const cx = x + Math.cos(a) * r * 0.92, cy = y + Math.sin(a) * r * 0.92;   // the sun's centre
      const px = cx + Math.cos(aa) * R, py = cy + Math.sin(aa) * R;
      j ? ctx.lineTo(px, py) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = KHA.chitin; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.strokeStyle = rgba(rim, 0.85); ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.fillStyle = KHA.chitin2;
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(rim, 0.9); ctx.lineWidth = 1; ctx.stroke();
  if (live > 0.05) { ctx.globalCompositeOperation = 'lighter'; drawGlow(x, y, 14, KHA.sky, 0.5 * live); }
  ctx.restore();
}

/* ================================= THE HULL ==================================
   The scarab from FUSION CORE, kept: he does not go back. Lit by the sun
   wherever it is; braced on four legs; the forelegs on the sun while it is
   held, and spread for balance while it is out; the mandibles biting the
   chain's collar, kicked open by a throw; a short lashing flame off his
   tail. Drawn with the skin's own shapes (btlKh*) and shading (btlShade). */
function khaHull(K) {
  const G = khaFrame(K), s = K.sun, a = P.ang || 0, t = G.t;
  const held = s.held && !(s.gone > 0), out = !s.held && !(s.gone > 0);
  const sun = !(s.gone > 0) && !(K.sw && K.sw.inside);
  const la = sun ? Math.atan2(s.y - P.y, s.x - P.x) - a : 0;
  const lx = Math.cos(la), ly = Math.sin(la);
  const k = btlSheen(a), rim = btlMix(KHA.cyan, BTL.pink, k * 0.35);
  const flick = clamp(1 - (t - G.throwAt) / 0.2, 0, 1);
  const wings = K.c > 0 ? clamp(Math.min((KH.C_T - K.c) / 0.18, K.c / 0.3), 0, 1) : 0;
  const inner = khaInnerLight(K);
  const sp = Math.hypot(P.vx || 0, P.vy || 0);

  // the tail flame, on where he has been
  if (G.exhaust.length > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const thrust = khaSmooth(40, 600, sp);
    for (const [w, col, al] of [[7, KHA.violet, 0.3], [4.6, KHA.blue, 0.42], [2.6, KHA.sky, 0.55], [1, KHA.white, 0.7]]) {
      moRibbon(G.exhaust, w * (0.85 + 0.15 * Math.sin(t * 31)), 0.2, { cap: 'round', ease: u => Math.pow(u, 0.6) });
      ctx.fillStyle = rgba(col, al * (0.35 + 0.65 * thrust)); ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(P.x, P.y);
  if (inner > 0.01) ctx.translate((Math.random() - 0.5) * 1.8 * inner, (Math.random() - 0.5) * 1.8 * inner);   // it shakes him
  ctx.rotate(a + G.lean * 0.15);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const legRim = rgba(rim, 0.95);
  // the middle and hind legs, braced, stepping as he goes
  const step = Math.sin(t * (6 + sp * 0.02));
  for (const sd of [-1, 1]) {
    btlKhLeg(-0.5, 9.6 * sd, -1.5, 14.8 * sd, -5.2 + 1.2 * step * sd, 17.4 * sd, 1.1, 2, legRim);
    btlKhLeg(-6.5, 10.8 * sd, -10.5, 15.2 * sd, -16.8 - 1.2 * step * sd, 15.8 * sd, 1.1, 2, legRim);
  }
  /* the keyline: an ink rim round the whole silhouette first, so he stands off
     the sun he is holding (the brightest thing on the screen) at any size */
  ctx.strokeStyle = KHA.ink; ctx.lineWidth = 3.2;
  for (const sd of [-1, 1]) {
    ctx.save();
    if (wings > 0) { ctx.translate(-2, 1.5 * sd); ctx.rotate(sd * 0.55 * wings); ctx.translate(2, -1.5 * sd); }
    btlKhPathShell(sd); ctx.stroke();
    ctx.restore();
  }
  btlKhPathPronotum(); ctx.stroke();
  btlKhPathHead(); ctx.stroke();
  // the shell: closed, or the elytra lifted for C
  for (const sd of [-1, 1]) {
    ctx.save();
    if (wings > 0) { ctx.translate(-2, 1.5 * sd); ctx.rotate(sd * 0.55 * wings); ctx.translate(2, -1.5 * sd); }
    btlKhPathShell(sd);
    btlShade(-9, 6.4 * sd, 9.5, lx, ly * sd, k, 1.1);
    ctx.save(); btlKhPathShell(sd); ctx.clip();
    ctx.globalAlpha = 0.5; ctx.strokeStyle = KHA.ink; ctx.lineWidth = 0.3;
    for (let i = 1; i <= 5; i++) {
      const y0 = (0.4 + i * 2.1) * sd;
      ctx.beginPath(); ctx.moveTo(-2.2, y0 * 0.96); ctx.bezierCurveTo(-7, y0 * 1.12, -12, y0 * 1.02, -16.6, y0 * 0.2); ctx.stroke();
    }
    ctx.restore();
    btlKhPathShell(sd);
    ctx.lineWidth = 0.7; ctx.strokeStyle = rgba(rim, 0.85); ctx.stroke();
    btlSeam(0.6 + 0.4 * inner);
    ctx.restore();
  }
  // the pronotum
  btlKhPathPronotum();
  btlShade(2.4, 0, 9, lx, ly, k, 1.2);
  btlKhPathPronotum();
  ctx.lineWidth = 0.7; ctx.strokeStyle = rgba(rim, 0.9); ctx.stroke();
  btlSeam(0.5 + 0.4 * inner);
  // the forelegs: on the sun while he holds it, out for balance while it flies
  for (const sd of [-1, 1]) {
    let fx, fy;
    if (held) { fx = 15 + 2 * Math.sin(t * 3 + sd); fy = 12.5 * sd; }
    else { fx = 13 + flick * 6; fy = (15 - flick * 3) * sd; }
    btlKhLeg(5.8, 7.2 * sd, 10.4, 11.4 * sd, fx, fy, 1.5, 3, rgba(rim, 0.9));
  }
  // the head-shield
  btlKhPathHead();
  btlShade(9, 0, 6.5, lx, ly, k, 1.3);
  btlKhPathHead();
  ctx.lineWidth = 0.6; ctx.strokeStyle = rgba(KHA.ice, 0.85); ctx.stroke();
  // the mandibles, round the collar of the chain
  khaMandibles(G, K, rim);
  // the eyes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sd of [-1, 1]) {
    drawGlow(7.6, 4.9 * sd, 3.2, KHA.cyan, 0.7);
    ctx.fillStyle = rgba(KHA.white, 0.95);
    ctx.beginPath(); ctx.ellipse(7.6, 4.9 * sd, 0.95, 0.65, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // the swallow: the light inside him, through every seam
  if (inner > 0.01) khaInnerCracks(G, inner);
  ctx.restore();
  return true;
}
// the jaws' opening through the swallow: closed, then wide for the sun, then shut on it
function khaSwJaw(sw) {
  const t = sw.t;
  if (t < KH.V_REEL) return 0.1 + 0.9 * khaSmooth(KH.V_REEL * 0.5, KH.V_REEL, t);
  if (t < KH.V_JAWS) return 1.25;
  if (t < KH.V_JAWS + 0.12) return -0.1;
  return 0.02;
}
function khaMandibles(G, K, rim) {
  const open = G.jaw;
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(11.2, 3.2 * sd);
    ctx.rotate(sd * (-0.25 + 0.95 * open));
    ctx.beginPath();
    ctx.moveTo(0, -0.9 * sd);
    ctx.bezierCurveTo(4, -1.6 * sd, 8.2, -0.2 * sd, 9.4, -2.6 * sd);
    ctx.bezierCurveTo(8.6, 0.6 * sd, 5, 1.4 * sd, 0, 1.4 * sd);
    ctx.closePath();
    ctx.fillStyle = KHA.chitin; ctx.fill();
    ctx.strokeStyle = rgba(rim, 0.9); ctx.lineWidth = 0.6; ctx.stroke();
    // the teeth on its inner edge
    ctx.fillStyle = rgba(KHA.pale, 0.8);
    for (const [u, h] of [[3.2, 0.9], [5.4, 1.1], [7.2, 0.8]]) {
      ctx.beginPath(); ctx.moveTo(u - 0.6, -0.2 * sd); ctx.lineTo(u, (-0.2 - h) * sd); ctx.lineTo(u + 0.6, -0.2 * sd); ctx.fill();
    }
    ctx.restore();
  }
}
// how much light is inside him: the swallow's hold, growing to the burst
function khaInnerLight(K) {
  const sw = K.sw;
  if (!sw) return 0;
  if (sw.t < KH.V_JAWS) return 0;
  if (sw.t < KH.V_HOLD) return khaSmooth(KH.V_JAWS, KH.V_HOLD, sw.t);
  return clamp(1 - (sw.t - KH.V_HOLD) / 0.5, 0, 1);
}
function khaInnerCracks(G, k) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(0, 0, 18 + 26 * k, KHA.sky, 0.5 * k);
  ctx.lineCap = 'round';
  const shake = k * 0.6;
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + 0.4 + Math.sin(i * 7.1) * 0.3;
    const r0 = 3 + (i % 3), r1 = r0 + (8 + 9 * k) * (0.7 + 0.3 * Math.sin(i * 3.3));
    const jx = (Math.random() - 0.5) * shake, jy = (Math.random() - 0.5) * shake;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0 + jx, Math.sin(a) * r0 + jy);
    ctx.lineTo(Math.cos(a + 0.18) * (r0 + r1) * 0.5, Math.sin(a + 0.18) * (r0 + r1) * 0.5);
    ctx.lineTo(Math.cos(a - 0.05) * r1, Math.sin(a - 0.05) * r1);
    ctx.strokeStyle = rgba(KHA.sky, 0.5 * k); ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = rgba(KHA.white, 0.9 * k); ctx.lineWidth = 0.7; ctx.stroke();
  }
  ctx.restore();
}

/* ============================ ON THE FLOOR, AND OVER =========================
   floor: the track the sun rolls into the floor (a groove that cools), and
   the scorch where it struck a wall. over: its sparks, rings and flashes,
   in the additive pass over everything in the room. */
function khaFloor(K) {
  const G = khaFrame(K);
  ctx.save();
  // the track: where it rolled, fading as it cools
  const T = G.tracks;
  if (T.length > 2) {
    // in runs of a few points, one stroke a run, so the joins never bead
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const run = (life, col, alpha, wid, pow) => {
      for (let i = 0; i < T.length - 1; i += 5) {
        const age = clamp((G.t - T[i].t) / life, 0, 1), k = Math.pow(1 - age, pow);
        if (k < 0.01) break;
        ctx.beginPath(); ctx.moveTo(T[i].x, T[i].y);
        for (let j = i + 1; j <= Math.min(T.length - 1, i + 5); j++) {
          if (Math.hypot(T[j].x - T[j - 1].x, T[j].y - T[j - 1].y) > 60) break;
          ctx.lineTo(T[j].x, T[j].y);
        }
        ctx.strokeStyle = rgba(col, alpha * k); ctx.lineWidth = T[i].r * wid; ctx.stroke();
      }
    };
    run(1.1, KHA.ink, 0.22, 0.26, 1.8);                     // scorched into the floor
    ctx.globalCompositeOperation = 'lighter';
    run(0.7, KHA.violet, 0.22, 0.16, 2);                    // still hot
    run(0.35, KHA.sky, 0.25, 0.05, 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  // scorches and cracks
  for (const m of G.marks) {
    const u = clamp((G.t - m.t0) / m.life, 0, 1), cool = Math.pow(1 - u, 1.5), hot = Math.pow(1 - u, 6);
    ctx.save();
    ctx.translate(m.x, m.y); ctx.rotate(m.ang);
    ctx.fillStyle = rgba(KHA.ink, 0.55 * cool);
    ctx.beginPath(); ctx.ellipse(0, 0, m.r * 0.45, m.r, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    for (const c of m.cracks) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (const [px, py] of c) ctx.lineTo(px, py);
      ctx.strokeStyle = rgba(KHA.chitin2, 0.8 * cool); ctx.lineWidth = 2; ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(btlMix(KHA.violet, KHA.white, hot), 0.9 * Math.pow(1 - u, 2.5)); ctx.lineWidth = 1; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
  ctx.restore();
}
function khaOver(K) {
  const G = khaFrame(K);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // rings: fast out, slow to fade
  for (const q of G.rings) {
    const u = clamp((G.t - q.t0) / q.life, 0, 1), e = khaOut3(u);
    const R = lerp(q.r0, q.r1, e), a = Math.pow(1 - u, 1.6);
    ctx.strokeStyle = rgba(q.col, q.a * a); ctx.lineWidth = Math.max(0.5, q.lw * (1 - 0.8 * u));
    ctx.beginPath();
    if (q.span) ctx.arc(q.x, q.y, R, q.ang - q.span, q.ang + q.span);
    else ctx.arc(q.x, q.y, R, 0, TAU);
    ctx.stroke();
  }
  // sparks: streaks along their speed, hot to cold
  moPartsDraw('spark', (q, k) => {
    const sp = Math.hypot(q.vx, q.vy), L = Math.min(q.len, sp * 0.035) + 1;
    const ux = sp > 1 ? q.vx / sp : 1, uy = sp > 1 ? q.vy / sp : 0;
    ctx.strokeStyle = rgba(btlMix(KHA.sky, KHA.white, k * k), Math.min(1, k * 1.4));
    ctx.lineWidth = q.r * (0.4 + 0.6 * k);
    ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - ux * L, q.y - uy * L); ctx.stroke();
  }, G.parts);
  // cinders: drifting on the air, blue going violet
  moPartsDraw('cinder', (q, k) => {
    drawGlow(q.x, q.y, q.r * 3.4, k > 0.5 ? KHA.sky : KHA.violet, 0.5 * k);
    ctx.fillStyle = rgba(btlMix(KHA.violet, KHA.pale, k), k);
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (0.5 + 0.5 * k), 0, TAU); ctx.fill();
  }, G.parts);
  // shards of a broken sun, turning as they go
  moPartsDraw('shard', (q, k) => {
    ctx.save();
    ctx.translate(q.x, q.y); ctx.rotate(q.rot);
    ctx.fillStyle = rgba(btlMix(KHA.violet, KHA.ice, k), 0.85 * k);
    ctx.beginPath(); ctx.moveTo(q.r, 0); ctx.lineTo(-q.r * 0.6, q.r * 0.5); ctx.lineTo(-q.r * 0.4, -q.r * 0.55); ctx.closePath(); ctx.fill();
    ctx.restore();
  }, G.parts);
  // REBIRTH: the shell of light he is held in while he cannot be touched, cracking as it runs out
  if (G.rebornAt !== undefined) {
    const u = (G.t - G.rebornAt) / KH.REBIRTH_IFRAME;
    if (u >= 0 && u < 1) khaEgg(G, u);
  }
  // the sun come back: dawn, rays opening off it
  if (G.dawnAt !== undefined && G.t - G.dawnAt < 0.8 && !(K.sun.gone > 0)) {
    const u = (G.t - G.dawnAt) / 0.8, s = K.sun;
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + 0.1, L = s.r * (0.6 + 1.4 * khaOut3(u)) * (i % 2 ? 0.6 : 1);
      ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = i % 2 ? KHA.sky : KHA.ice;
      btlLeaf(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r, a, L, s.r * 0.05, 0); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // flashes: an impact's first frames, white, then an impact star
  for (const f of G.flashes) {
    const u = clamp((G.t - f.t0) / f.life, 0, 1), a = Math.pow(1 - u, 2.2);
    drawGlow(f.x, f.y, f.r * (1 + 0.6 * u), KHA.sky, 0.6 * a);
    drawGlow(f.x, f.y, f.r * 0.55, KHA.white, 0.9 * a);
    if (f.star) {
      ctx.fillStyle = rgba(KHA.white, 0.85 * a);
      for (let i = 0; i < f.star; i++) {
        const ang = f.ang + i * TAU / f.star + (i % 2 ? 0.2 : 0), L = f.r * (i % 2 ? 0.9 : 1.6) * (0.6 + 0.6 * khaOut3(u * 3));
        btlLeaf(f.x, f.y, ang, L, f.r * 0.07, 0); ctx.fill();
      }
    }
  }
  ctx.restore();
}

/* ================================ THE MOMENTS =============================== */
function khaRing(G, x, y, r0, r1, life, lw, col, a = 1, ang = 0, span = 0) {
  if (G.rings.length > 60) G.rings.shift();
  G.rings.push({ x, y, r0, r1, life, lw, col, a, ang, span, t0: G.t });
}
function khaFlash(G, x, y, r, life, star = 0, ang = 0) {
  if (G.flashes.length > 24) G.flashes.shift();
  G.flashes.push({ x, y, r, life, star, ang, t0: G.t });
}
function khaSparks(G, x, y, n, dir, spread, spd, life, size = 1.6, len = 26) {
  for (let i = 0; i < n; i++) {
    const a = dir + (Math.random() - 0.5) * spread, v = spd * (0.35 + Math.random() * 0.9);
    moPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4.5, life: life * (0.5 + Math.random() * 0.7),
             r: size * (0.6 + Math.random() * 0.8), len, layer: 'spark' }, G.parts);
  }
}
function khaCinders(G, x, y, n, spd, life, size = 1.6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = spd * Math.random();
    moPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, flow: 26, fs: 50,
             life: life * (0.6 + Math.random() * 0.8), r: size * (0.6 + Math.random() * 0.8), layer: 'cinder' }, G.parts);
  }
}
function khaMark(G, x, y, ang, r, life) {
  const cracks = [], n = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2.6 + (Math.random() - 0.5) * 0.3, c = [];   // fanned onto the floor, off the wall
    let px = 0, py = 0;
    const L = r * (0.6 + Math.random() * 0.8), segs = 3;
    for (let j = 1; j <= segs; j++) {
      const d = L * j / segs, aa = a + (Math.random() - 0.5) * 0.6;
      px = Math.cos(aa) * d; py = Math.sin(aa) * d;
      c.push([px, py]);
    }
    cracks.push(c);
  }
  if (G.marks.length > 16) G.marks.shift();
  G.marks.push({ x, y, ang, r, life, cracks, t0: G.t });
}
// how hard: 0 at a nudge, 1 at a plain throw, more past it (the blow goes with the square)
const khaHard = spd => Math.pow(clamp(spd / KH.THROW, 0, 2), 2);
// where a blow landed: on the sun's limb, toward the body it is touching (the art only reads the bodies)
function khaContact(s, x, y) {
  let best = null, bd = 1e9;
  for (const e of enemies) {
    if (!e || e.aimOnly) continue;
    const d = Math.abs(Math.hypot(e.x - s.x, e.y - s.y) - (e.r || 0) - s.r);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best || bd > 40) return { x, y, a: Math.atan2(s.vy || 0, s.vx || 0) };
  const a = Math.atan2(best.y - s.y, best.x - s.x);
  return { x: s.x + Math.cos(a) * s.r, y: s.y + Math.sin(a) * s.r, a };
}
// the sun breaking: shards of its shell thrown out, turning
function khaShatter(G, x, y, r, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = 200 + Math.random() * 520, d = r * Math.random() * 0.8;
    moPart({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.4,
             life: 0.7 + Math.random() * 0.6, r: 3 + Math.random() * 6, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 18,
             layer: 'shard' }, G.parts);
  }
}

function khaFx(kind, K, o) {
  if (!K) return KH_STAND.fx(kind, K, o);
  const G = khaFrame(K), s = K.sun;
  switch (kind) {
    case 'throw': {
      Audio_.tone(300, 0.12, 'triangle', 0.06, 700);
      const d = Math.atan2(o.dy, o.dx);
      G.throwAt = G.t; G.jawV += 60;
      khaSparks(G, o.x, o.y, 16, d, 0.7, 900, 0.32, 1.8, 34);
      khaRing(G, o.x, o.y, s.r * 0.9, s.r * 1.7, 0.3, 4, KHA.pale, 0.8, d, 1.1);
      khaRing(G, o.x, o.y, s.r * 0.8, s.r * 1.35, 0.22, 2, KHA.white, 0.8, d, 0.7);
      khaRing(G, P.x, P.y, 8, 34, 0.25, 3, KHA.sky, 0.7);
      shake(0.05);
      return;
    }
    case 'bat': {
      Audio_.tone(420, 0.1, 'square', 0.06, 900);
      const d = Math.atan2(s.vy, s.vx);
      khaFlash(G, o.x, o.y, s.r * 0.9, 0.16, 4, d);
      khaSparks(G, o.x, o.y, 18, d, 0.9, 1100, 0.3, 1.8, 40);
      khaRing(G, o.x, o.y, s.r, s.r * 1.9, 0.3, 4, KHA.ice, 0.9, d, 1.2);
      G.hitAt = G.t; G.hitK = 1;
      shake(0.12);
      return;
    }
    case 'catch': {
      Audio_.tone(520, 0.08, 'sine', 0.05, 380);
      const k = khaSmooth(150, 1400, o.spd);
      G.catchAt = G.t; G.catchK = 0.4 + 0.6 * k; G.jawV -= 40;
      khaRing(G, o.x, o.y, s.r * 0.95, s.r * (1.15 + 0.4 * k), 0.24, 2 + 3 * k, KHA.pale, 0.7);
      khaSparks(G, P.x, P.y, Math.round(4 + 10 * k), Math.atan2(P.y - o.y, P.x - o.x) + Math.PI, 2.2, 500 * (0.5 + k), 0.25);
      if (k > 0.4) shake(0.05 * k);
      return;
    }
    case 'snap': {
      Audio_.tone(240, 0.06, 'square', 0.04, 160);
      const k = khaSmooth(250, 1300, o.spd);
      G.pulses.push({ t0: G.t, k: 0.5 + 0.5 * k });
      khaSparks(G, o.x, o.y, Math.round(3 + 6 * k), Math.atan2(P.y - o.y, P.x - o.x), 1.4, 420, 0.22, 1.2, 18);
      khaRing(G, P.x, P.y, 10, 22 + 16 * k, 0.2, 2, KHA.sky, 0.6);
      return;
    }
    case 'wall': {
      const k = khaHard(o.spd), nx = s.x - o.x, ny = s.y - o.y, na = Math.atan2(ny, nx);
      if (o.spd > 700) shake(0.08);
      khaFlash(G, o.x, o.y, 16 + 22 * Math.min(1.6, k), 0.14 + 0.06 * Math.min(1, k), 0);
      // the splash runs along the wall both ways, and some comes back off it
      khaSparks(G, o.x, o.y, Math.round(6 + 10 * Math.min(1.5, k)), na + Math.PI / 2, 0.5, 700 * (0.6 + 0.4 * k), 0.3);
      khaSparks(G, o.x, o.y, Math.round(6 + 10 * Math.min(1.5, k)), na - Math.PI / 2, 0.5, 700 * (0.6 + 0.4 * k), 0.3);
      khaSparks(G, o.x, o.y, Math.round(4 + 6 * k), na, 1.6, 420, 0.35);
      khaRing(G, o.x, o.y, 6, s.r * (0.9 + 0.6 * Math.min(1.5, k)), 0.34, 3 + 2 * k, KHA.pale, 0.8, na, Math.PI / 2);
      khaCinders(G, o.x, o.y, Math.round(3 + 5 * k), 120, 1.2);
      if (o.spd > 500) khaMark(G, o.x, o.y, na, s.r * (0.35 + 0.3 * Math.min(1.5, k)), 3.5);
      return;
    }
    case 'hit': {
      // it is handed the sun's centre: the blow lands on its limb, toward what it hit
      const k = khaHard(o.spd), c = khaContact(s, o.x, o.y), d = c.a;
      G.hitAt = G.t; G.hitK = Math.min(1, 0.3 + 0.7 * k);
      khaFlash(G, c.x, c.y, 14 + 26 * Math.min(1.8, k), 0.1 + 0.08 * Math.min(1, k), k > 0.6 ? 6 : 4, d);
      khaSparks(G, c.x, c.y, Math.round(5 + 9 * Math.min(1.6, k)), d, 1.1, 650 * (0.6 + 0.5 * k), 0.28);
      khaRing(G, c.x, c.y, 4, 22 + 26 * Math.min(1.6, k), 0.26, 2 + 2 * k, KHA.ice, 0.75);
      khaCinders(G, c.x, c.y, 3, 140, 0.9);
      if (k > 1.6) { shake(0.1); G.imp = { t0: G.t, x: c.x, y: c.y, k: Math.min(1, (k - 1.6) / 1.6) }; }
      return;
    }
    case 'brood': {
      floatText(P.x, P.y - 46, 'THE BROOD', KH_COL.sun, 14);
      Audio_.tone(480, 0.2, 'triangle', 0.07, 900);
      khaRing(G, s.x, s.y, s.r, s.r * 1.5, 0.35, 3, KHA.sky, 0.7);
      for (let i = 0; i < 6; i++) khaSparks(G, s.x + Math.cos(i) * s.r, s.y + Math.sin(i) * s.r, 2, i, 0.4, 380, 0.3);
      return;
    }
    case 'broodPop': {
      khaFlash(G, o.x, o.y, 9, 0.1, 0);
      khaSparks(G, o.x, o.y, 5, Math.random() * TAU, TAU, 260, 0.2, 1.1, 14);
      khaCinders(G, o.x, o.y, 3, 90, 0.8, 1.2);
      return;
    }
    case 'elytra': {
      floatText(P.x, P.y - 46, 'THE ELYTRA', KH_COL.sun, 14);
      Audio_.tone(360, 0.2, 'triangle', 0.07, 900);
      const a = P.ang || 0;
      for (const sd of [-1, 1]) khaRing(G, P.x, P.y, 14, 70, 0.4, 3, KHA.pale, 0.7, a + sd * 1.9, 0.9);
      khaSparks(G, P.x, P.y, 12, a + Math.PI, 1.6, 420, 0.35, 1.4, 20);
      return;
    }
    case 'fuse': {
      Audio_.tone(110, 1.2, 'sine', 0.09, 440);
      G.fuseAt = G.t;
      return;
    }
    case 'fused': {
      shake(0.9); Audio_.boom();
      G.fusedAt = G.t;
      khaFlash(G, s.x, s.y, 120, 0.35, 8, P.ang || 0);
      khaRing(G, P.x, P.y, 10, 360, 0.7, 6, KHA.ice, 0.9);
      khaRing(G, P.x, P.y, 10, 240, 0.5, 3, KHA.white, 0.9);
      khaSparks(G, s.x, s.y, 40, 0, TAU, 900, 0.6, 2, 40);
      khaCinders(G, P.x, P.y, 30, 260, 2);
      return;
    }
    case 'swallow': {
      Audio_.tone(220, 0.9, 'sine', 0.06, 110);
      G.swAt = G.t;
      return;
    }
    case 'jaws': {
      Audio_.tone(70, 0.6, 'square', 0.08, 40);
      shake(0.4);
      const a = P.ang || 0, mx = P.x + Math.cos(a) * 16, my = P.y + Math.sin(a) * 16;
      khaFlash(G, mx, my, 50, 0.25, 6, a);
      khaSparks(G, mx, my, 22, a + Math.PI, 2.6, 520, 0.4, 1.6, 26);
      return;
    }
    case 'burst': {
      shake(1.4); Audio_.boom();
      Audio_.noise(0.8, 0.3, 900, 120, 1.6);
      G.burstAt = G.t; G.burstWord = o.spared ? 'ALL BUT ' + o.spared : 'EVERYTHING';
      // the fire's ash, thrown out across the whole room
      for (let i = 0; i < 140; i++) {
        const a = Math.random() * TAU, d = 40 + Math.random() * 900, v = 300 + Math.random() * 700;
        moPart({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.6,
                 flow: 40, fs: 90, life: 1.6 + Math.random() * 1.8, age: d / 2600, r: 1.2 + Math.random() * 1.8, layer: 'cinder' }, G.parts);
      }
      return;
    }
    case 'swallowEnd': {
      // he breathes out what is left of it
      const a = P.ang || 0;
      khaCinders(G, P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, 14, 120, 1.4, 1.4);
      return;
    }
    case 'rebirth': {
      banner('REBIRTH', KH_COL.sun, 1.8);
      drawFlashT = Math.max(drawFlashT, 0.25); Audio_.levelup();
      G.rebornAt = G.t; G.rebornPop = false;
      khaShatter(G, s.x, s.y, s.r, 26);
      khaFlash(G, s.x, s.y, s.r * 1.6, 0.3, 8, 0);
      khaRing(G, P.x, P.y, 10, 200, 0.6, 5, KHA.white, 0.9);
      return;
    }
    case 'regrown': {
      floatText(P.x, P.y - 46, 'THE SUN', KH_COL.sun, 14);
      Audio_.tone(880, 0.2, 'sine', 0.05, 1320);
      G.dawnAt = G.t;
      khaFlash(G, s.x, s.y, s.r * 1.3, 0.3, 12, P.ang || 0);
      khaRing(G, s.x, s.y, s.r * 0.5, s.r * 2.2, 0.6, 4, KHA.ice, 0.9);
      khaSparks(G, s.x, s.y, 20, 0, TAU, 500, 0.5, 1.6, 26);
      return;
    }
    case 'chain': {
      // it is handed no direction: the chain sweeps the way the sun is going round him
      const k = khaHard(o.spd), d = Math.atan2((s.vy || 0) - (P.vy || 0), (s.vx || 0) - (P.vx || 0));
      khaFlash(G, o.x, o.y, 10 + 12 * Math.min(1.5, k), 0.1, 4, d);
      khaSparks(G, o.x, o.y, Math.round(4 + 6 * Math.min(1.5, k)), d, 0.6, 600, 0.24, 1.4, 30);
      G.pulses.push({ t0: G.t - 0.1, k: 0.5 });
      return;
    }
    case 'knock': {
      const k = khaHard(o.spd);
      khaFlash(G, o.x, o.y, 8 + 10 * Math.min(1.5, k), 0.1, 0);
      khaSparks(G, o.x, o.y, Math.round(3 + 4 * k), Math.random() * TAU, TAU, 360, 0.22, 1.2);
      khaRing(G, o.x, o.y, 3, 14 + 10 * Math.min(1.5, k), 0.2, 2, KHA.sky, 0.6);
      return;
    }
    case 'crush': {
      if (o.spd > 900) shake(0.06);
      const k = khaHard(o.spd);
      khaFlash(G, o.x, o.y, 14 + 14 * Math.min(1.6, k), 0.14, 6, Math.random() * TAU);
      khaSparks(G, o.x, o.y, Math.round(6 + 6 * k), Math.random() * TAU, TAU, 520, 0.3, 1.6);
      khaCinders(G, o.x, o.y, 5, 160, 1.2);
      khaRing(G, o.x, o.y, 4, 24 + 14 * Math.min(1.6, k), 0.28, 3, KHA.ice, 0.75);
      return;
    }
    case 'spin': {
      floatText(P.x, P.y - 46, 'THE ROLLED SUN', KH_COL.sun, 14);
      Audio_.tone(640, 0.2, 'triangle', 0.07, 900);
      const r = s.r;
      khaRing(G, s.x, s.y, r, r * 1.6, 0.4, 4, KHA.pale, 0.8);
      khaRing(G, s.x, s.y, r * 1.1, r * 2.1, 0.55, 2, KHA.sky, 0.6);
      khaSparks(G, s.x, s.y, 14, 0, TAU, 600, 0.35, 1.6, 22);
      return;
    }
    default:
      return KH_STAND.fx(kind, K, o);
  }
}

/* ============================ WHAT IT SETS MOVING ============================
   flung: a body the sun sent flying, burning as it goes (drawn after the
   bodies, so everything starts at its back edge and runs behind it). brood:
   X's small suns, each rolled along by a small scarab, as FUSION CORE's
   stars were: the way in, come back as his brood. */
function khaFlung(K, e) {
  const G = khaFrame(K), f = e.khFly, sp = Math.hypot(f.vx, f.vy);
  if (sp < 1) return;
  const k = khaSmooth(200, 1500, sp), ux = f.vx / sp, uy = f.vy / sp, t = G.t, r = e.r || 12;
  const L = Math.min(190, 24 + sp * 0.085), bx = e.x - ux * r * 0.5, by = e.y - uy * r * 0.5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pts = [{ x: bx, y: by }, { x: bx - ux * L * 0.5, y: by - uy * L * 0.5 }, { x: bx - ux * L, y: by - uy * L }];
  for (const [w, col, a] of [[2.2, KHA.violet, 0.16], [1.5, KHA.blue, 0.22], [0.8, KHA.sky, 0.3], [0.25, KHA.ice, 0.45]]) {
    moRibbon(pts, r * w, 0, { ease: u => u * u });
    ctx.fillStyle = rgba(col, a * (0.3 + 0.7 * k)); ctx.fill();
  }
  const back = Math.atan2(-uy, -ux);
  for (let i = 0; i < 5; i++) {
    const a = back + (i - 2) * 0.42 + Math.sin(t * 11 + i * 2) * 0.12, fl = khaFlick(t, i + r);
    ctx.globalAlpha = 0.3 + 0.15 * fl; ctx.fillStyle = i % 2 ? KHA.sky : KHA.pale;
    btlLeaf(e.x + Math.cos(a) * r * 0.75, e.y + Math.sin(a) * r * 0.75, a, r * (0.5 + 0.7 * fl) * (0.6 + 0.8 * k), r * 0.2, Math.sin(t * 7 + i) * r * 0.2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawGlow(e.x, e.y, r * 2.6, KHA.sky, 0.18 + 0.2 * k);
  ctx.restore();
}
function khaBrood(K, b) {
  const G = khaFrame(K), k = clamp(1 - b.t / KH.X_LIFE, 0, 1), r = KH.X_R * (0.6 + 0.4 * Math.sqrt(k));
  const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const L = Math.min(70, sp * 0.05);
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(KHA.blue, 0.35 * k + 0.1); ctx.lineWidth = r * 2;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * L, b.y - uy * L); ctx.stroke();
  ctx.strokeStyle = rgba(KHA.pale, 0.5 * k + 0.1); ctx.lineWidth = r * 0.7;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * L * 0.7, b.y - uy * L * 0.7); ctx.stroke();
  ctx.restore();
  btlKhSun(b.x, b.y, r, G.t + b.x * 0.01, 0.5 + 0.5 * k, 1 - k);
  btlKhRoller(b.x - ux * (r + 1.5), b.y - uy * (r + 1.5), Math.atan2(uy, ux), 1.5, G.t + b.y * 0.01);
}

/* ================================ THE ELYTRA ================================
   C: the shell lifts (the hull draws that) and the hind wings unfold from
   under it, beating too fast to see: three ghosts of each, iridescent, and
   the air streaming off them. They fold away as it runs out. */
function khaWings(K) {
  const G = khaFrame(K), t = G.t, a = P.ang || 0;
  const open = clamp(Math.min((KH.C_T - K.c) / 0.22, K.c / 0.35), 0, 1), o = khaOut3(open);
  if (o <= 0.01) return;
  ctx.save();
  ctx.translate(P.x, P.y); ctx.rotate(a);
  ctx.globalCompositeOperation = 'lighter';
  for (const sd of [-1, 1]) {
    for (let g = 0; g < 3; g++) {
      const beat = Math.sin(t * 42 + g * 2.1) * 0.42, ang = sd * (1.85 + beat * o) - sd * (1 - o) * 1.2;
      const Lw = 46 * o, Ww = 15 * o;
      ctx.save();
      ctx.translate(-3, 5 * sd); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(Lw * 0.35, -Ww * 0.9 * sd, Lw * 0.85, -Ww * 0.7 * sd, Lw, -Ww * 0.05 * sd);
      ctx.bezierCurveTo(Lw * 0.8, Ww * 0.55 * sd, Lw * 0.3, Ww * 0.45 * sd, 0, Ww * 0.12 * sd);
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, 0, Lw, 0);
      wg.addColorStop(0, rgba(KHA.pale, 0.3)); wg.addColorStop(0.45, rgba(KHA.sky, 0.16)); wg.addColorStop(0.8, rgba(KHA.orchid, 0.14)); wg.addColorStop(1, rgba(KHA.violet, 0.05));
      ctx.globalAlpha = g ? 0.45 : 0.9;
      ctx.fillStyle = wg; ctx.fill();
      // the veins
      ctx.strokeStyle = rgba(KHA.ice, 0.35); ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (const v of [-0.5, 0, 0.45]) { ctx.moveTo(1, 0); ctx.quadraticCurveTo(Lw * 0.5, v * Ww * sd - Ww * 0.15 * sd, Lw * (0.95 - Math.abs(v) * 0.2), v * Ww * 0.6 * sd); }
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  // the air off them, streaming behind
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sp = Math.hypot(P.vx || 0, P.vy || 0), k = khaSmooth(100, 900, sp) * o;
  if (k > 0.02) {
    const ux = (P.vx || 0) / (sp || 1), uy = (P.vy || 0) / (sp || 1), nx = -uy, ny = ux;
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, off = (18 + 10 * (i >> 1)) * side, ph = (t * 4 + i * 0.29) % 1;
      const x0 = P.x + nx * off - ux * ph * 60, y0 = P.y + ny * off - uy * ph * 60, Ls = 26 + 40 * k;
      ctx.strokeStyle = rgba(KHA.pale, 0.35 * k * Math.sin(ph * Math.PI)); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - ux * Ls, y0 - uy * Ls); ctx.stroke();
    }
  }
  ctx.restore();
}

/* ================================ THE FUSION ================================
   The 2.2 s beat it takes hold in: blue fire drawn in on spirals to the sun at
   his jaws, which grows from a spark to its full size (the room is held, so
   it may), rings closing in on him; then it holds, with a flash and a title. */
const khaFuseU = K => K.fuseT > 0 ? clamp(1 - K.fuseT / KH.FUSE_T, 0, 1) : 1;
function khaFuse(K) {
  const G = khaFrame(K), u = khaFuseU(K), t = G.t, s = K.sun;
  const fade = 1 - khaSmooth(0.8, 1, u);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) {
    const q = (moHash2(i, 17) + t * 0.9) % 1, R = 30 + 330 * Math.pow(1 - q, 1.6), an = moHash2(i, 19) * TAU + q * 3.2;
    const x = s.x + Math.cos(an) * R, y = s.y + Math.sin(an) * R;
    ctx.globalAlpha = 0.55 * Math.sin(q * Math.PI) * fade;
    ctx.fillStyle = i % 3 ? KHA.sky : KHA.ice;
    btlLeaf(x, y, an + Math.PI + 0.6, 10 + 16 * (1 - q), 2.4, 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const q = (u * 1.6 + i / 3) % 1, R = 30 + (1 - q) * 300;
    ctx.strokeStyle = rgba(i === 1 ? KHA.ice : KHA.sky, 0.5 * q * fade); ctx.lineWidth = 2 + 4 * q;
    ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, TAU); ctx.stroke();
  }
  drawGlow(s.x, s.y, 60 + 180 * u * u, KHA.blue, 0.3 + 0.4 * u);
  ctx.restore();
}

/* ================================ THE SWALLOW ================================
   V, drawn first and under all of him. Its beats (KH.V_*): the reel, the room
   going dark and its light pulled toward him; the jaws, the sun squeezed into
   them; the hold, the light inside him and the heart of it beating twice;
   the burst, a wall of blue fire going out across the whole map faster than
   anything can run; the ash. The screen pass does the bars, the pull and the
   impact frames. */
function khaSwDark(t) {
  if (t < KH.V_REEL) return 0.5 * khaSmooth(0, KH.V_REEL, t);
  if (t < KH.V_JAWS) return 0.5 + 0.32 * khaSmooth(KH.V_REEL, KH.V_JAWS, t);
  if (t < KH.V_HOLD) return 0.82 + 0.06 * khaSmooth(KH.V_JAWS, KH.V_HOLD, t);
  return 0.88 * (1 - khaSmooth(KH.V_HOLD, KH.V_HOLD + 0.45, t));
}
function khaSwallow(K, sw) {
  const G = khaFrame(K), t = sw.t;
  const dark = khaSwDark(t);
  ctx.save();
  if (dark > 0.005) { ctx.fillStyle = 'rgba(2,4,18,' + dark.toFixed(3) + ')'; ctx.fillRect(P.x - 6000, P.y - 6000, 12000, 12000); }
  ctx.globalCompositeOperation = 'lighter';
  // the room's light, pulled in to him
  if (t < KH.V_HOLD) {
    const k = khaSmooth(0, 0.4, t) * (1 - khaSmooth(KH.V_HOLD - 0.15, KH.V_HOLD, t));
    ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      // angle and phase hashed apart, so the streaks never line up into a spiral
      const q = (moHash2(i, 3) + t * (0.7 + 0.5 * khaSmooth(KH.V_JAWS, KH.V_HOLD, t))) % 1, R = 30 + 760 * Math.pow(1 - q, 1.4);
      const an = moHash2(i, 7) * TAU + q * 0.5, x = P.x + Math.cos(an) * R, y = P.y + Math.sin(an) * R, Ls = 10 + 50 * q;
      ctx.strokeStyle = rgba(i % 4 ? KHA.sky : KHA.ice, 0.5 * k * Math.sin(q * Math.PI)); ctx.lineWidth = 1.2 + q;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(an) * Ls, y - Math.sin(an) * Ls); ctx.stroke();
    }
  }
  // the hold: the light in him, and its heart beating twice before it goes
  if (t >= KH.V_JAWS && t < KH.V_HOLD) {
    const k = khaSmooth(KH.V_JAWS, KH.V_HOLD, t);
    drawGlow(P.x, P.y, 60 + 120 * k, KHA.blue, 0.35 + 0.35 * k);
    drawGlow(P.x, P.y, 26 + 40 * k, KHA.sky, 0.5 + 0.4 * k);
    for (const beat of [KH.V_JAWS + 0.35, KH.V_JAWS + 0.75]) {
      const b = (t - beat) / 0.35;
      if (b < 0 || b > 1) continue;
      ctx.strokeStyle = rgba(KHA.ice, 0.7 * (1 - b)); ctx.lineWidth = 6 * (1 - b) + 1;
      ctx.beginPath(); ctx.arc(P.x, P.y, 24 + 160 * khaOut3(b), 0, TAU); ctx.stroke();
    }
  }
  // the burst: the wall of fire, and the floor glowing behind it
  if (t >= KH.V_HOLD) {
    const age = t - KH.V_HOLD, R = 30 + age * 2600, k = 1 - khaSmooth(0, KH.V_T - KH.V_HOLD, age);
    const fg = ctx.createRadialGradient(P.x, P.y, Math.max(0, R * 0.55), P.x, P.y, R);
    fg.addColorStop(0, rgba(KHA.blue, 0)); fg.addColorStop(0.85, rgba(KHA.sky, 0.18 * k)); fg.addColorStop(1, rgba(KHA.ice, 0.35 * k));
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, TAU); ctx.fill();
    /* the wall: three ranks of tongues, uneven in reach (a ragged front, never a
       badge), the back rank deep blue and long, the front pale and short */
    const N = 110;
    for (const [rank, col, al, reach, wid] of [[0, KHA.blue, 0.22, 1.5, 12], [1, KHA.sky, 0.28, 1, 9], [2, KHA.ice, 0.4, 0.55, 6]]) {
      for (let i = 0; i < N; i++) {
        const h1 = moHash2(i, rank + 23), h2 = moHash2(i, rank + 29);
        const a = (i + h1) * TAU / N, fl = khaFlick(G.t * 1.4, i * 3 + rank);
        const Lf = (20 + 120 * h2 * h2 + 50 * fl) * reach * (0.4 + 0.6 * k) * clamp(R / 300, 0.3, 1);
        ctx.globalAlpha = al * (0.6 + 0.4 * fl) * k;
        ctx.fillStyle = col;
        btlLeaf(P.x + Math.cos(a) * (R - 14 - rank * 6), P.y + Math.sin(a) * (R - 14 - rank * 6), a + (h1 - 0.5) * 0.5,
                Lf, wid * (0.6 + 0.6 * h2), Math.sin(i * 1.7 + G.t * 6) * Lf * 0.25);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = rgba(KHA.white, 0.9 * k); ctx.lineWidth = 3 + 22 * k;
    ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, TAU); ctx.stroke();
    // where he stood, the heart of it, burning down
    drawGlow(P.x, P.y, 140 * k + 30, KHA.sky, 0.7 * k);
  }
  ctx.restore();
}

/* REBIRTH: a shell of light round him while he cannot be touched, cracking as
   the time runs out; it breaks open at the end (khaFrame). */
function khaEgg(G, u) {
  const a = P.ang || 0, wob = 1 + 0.04 * Math.sin(G.t * 18) * (u > 0.7 ? 1 : 0);
  ctx.save();
  ctx.translate(P.x, P.y); ctx.rotate(a); ctx.scale(wob, wob);
  const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 30);
  g.addColorStop(0, rgba(KHA.sky, 0)); g.addColorStop(0.75, rgba(KHA.sky, 0.12)); g.addColorStop(1, rgba(KHA.ice, 0.35));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 25, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(KHA.ice, 0.7); ctx.lineWidth = 1.4; ctx.stroke();
  // the cracks, one more as each fifth of it goes
  const n = Math.floor(u * 6);
  ctx.strokeStyle = rgba(KHA.white, 0.85); ctx.lineWidth = 0.9;
  for (let i = 0; i < n; i++) {
    const b = i * 2.3 + 0.4, cx = Math.cos(b) * 30, cy = Math.sin(b) * 25;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx * 0.72 + Math.sin(i * 5) * 3, cy * 0.72 + Math.cos(i * 3) * 3);
    ctx.lineTo(cx * 0.5 + Math.sin(i * 7) * 4, cy * 0.5 - Math.cos(i * 2) * 3);
    ctx.stroke();
  }
  ctx.restore();
}

/* ================================== THE HUD ==================================
   In the vent's place, in the skin's own HUD language (btlPlates, btlShell):
   what the sun is doing and how fast (the speed is what its blows are made
   of: a thread under the heat, with a notch at a throw's), the heat as plates
   with the moves' costs notched in, and the four keys as shells. */
function khaHud(K, pad, ly, bw) {
  const t = uiTime, s = K.sun, barW = Math.min(76, bw - 6);
  const sp = s.held || s.gone > 0 ? 0 : Math.hypot(s.vx, s.vy);
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = btlUiFont(700, 10);
  ctx.fillStyle = '#a5f3fc';
  const sun = s.gone > 0 ? 'NO SUN ' + Math.ceil(s.gone) + 's' : s.held ? 'HELD' : String(Math.round(sp));
  ctx.fillText('KHEPRI', pad, ly);
  const wTitle = ctx.measureText('KHEPRI  ').width;
  ctx.font = btlUiFont(700, 9, true);
  ctx.fillStyle = s.gone > 0 ? 'rgba(148,163,184,0.85)' : sp > KH.THROW ? '#f0fdff' : 'rgba(103,232,249,0.85)';
  ctx.fillText(sun + (s.m > khM0() + 0.05 ? '  ×' + (s.m / KH.M).toFixed(1) : ''), pad + wTitle, ly);
  // the heat, as plates, the moves' costs notched in
  const k = clamp(K.heat / KH.HEAT_MAX, 0, 1);
  btlPlates(pad, ly + 8, barW, 5, k, u => btlRamp(BTL_UI.heat, 0.2 + 0.8 * u), 0.6 + 0.4 * Math.sin(t * 5));
  for (const a of KH_KIT) {
    ctx.fillStyle = K.heat >= a.cost ? 'rgba(240,253,255,0.9)' : 'rgba(148,163,184,0.5)';
    ctx.fillRect(Math.round(pad + barW * a.cost / KH.HEAT_MAX), ly + 6, 1, 9);
  }
  ctx.font = btlUiFont(700, 9, true);
  ctx.fillStyle = 'rgba(56,189,248,0.8)';
  ctx.fillText(String(Math.floor(K.heat)), pad + barW + 7, ly + 13);
  // the sun's speed: a thread, a notch at a throw's, white past it
  const top = khTop(), f = clamp(sp / top, 0, 1), notch = KH.THROW / top;
  ctx.fillStyle = 'rgba(99,102,241,0.25)'; ctx.fillRect(pad, ly + 16, barW, 1.5);
  if (f > 0.002) {
    const g = ctx.createLinearGradient(pad, 0, pad + barW, 0);
    g.addColorStop(0, '#2563eb'); g.addColorStop(notch, '#67e8f9'); g.addColorStop(Math.min(1, notch + 0.05), '#f0fdff'); g.addColorStop(1, '#f0fdff');
    ctx.fillStyle = g; ctx.fillRect(pad, ly + 16, barW * f, 1.5);
  }
  ctx.fillStyle = 'rgba(240,253,255,0.7)'; ctx.fillRect(Math.round(pad + barW * notch), ly + 14.5, 1, 4.5);
  // the keys, as shells
  const kw = (barW - 9) / 4, kh = 16, ky = ly + 23, busyT = [K.z / KH.Z_T, K.x / KH.X_T, K.c / KH.C_T, 0];
  ctx.textAlign = 'center';
  for (let i = 0; i < 4; i++) {
    const a = KH_KIT[i], x = pad + i * (kw + 3), busy = busyT[i] > 0;
    const live = K.heat >= a.cost && !(i === 3 && s.gone > 0), lit = i === 3 && live;
    btlShell(x, ky, kw, kh, 3, busy || lit ? '#cffafe' : live ? '#22d3ee' : '#312e81', 1.2);
    if (busy) {
      ctx.save(); roundRect(x, ky, kw, kh, 3); ctx.clip();
      const g = ctx.createLinearGradient(x, 0, x + kw, 0);
      g.addColorStop(0, 'rgba(34,211,238,0.5)'); g.addColorStop(1, 'rgba(109,40,217,0.45)');
      ctx.fillStyle = g; ctx.fillRect(x, ky, kw * busyT[i], kh);
      ctx.restore();
    }
    if (lit) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      drawGlow(x + kw / 2, ky + kh / 2, kh * (0.8 + 0.1 * Math.sin(t * 6)), '#22d3ee', 0.55);
      ctx.restore();
    }
    ctx.font = btlUiFont(700, 9, true); ctx.textBaseline = 'middle';
    ctx.fillStyle = busy || lit ? '#f0fdff' : live ? '#a5f3fc' : '#4338ca';
    ctx.fillText(SU_KEYS[i].toUpperCase(), x + kw / 2, ky + kh / 2 + 0.5);
    ctx.font = btlUiFont(700, 7, true); ctx.textBaseline = 'top';
    ctx.fillStyle = live ? 'rgba(165,243,252,0.75)' : '#312e81';
    ctx.fillText(String(a.cost), x + kw / 2, ky + kh + 3);
  }
  ctx.restore();
  return ly + 56;
}

/* ================================ THE SCREEN ================================
   Over the frame: the fusion's bars and title; the swallow's bars, its pull,
   its impact frames and its word; a hit past twice a throw's force. */
function khaScreen(K, W, H) {
  const G = khaFrame(K);
  const z = typeof camZoom === 'number' && camZoom > 0 ? camZoom : 1;
  const px = (P.x - cam.x) * z + W / 2 + cam.sx, py = (P.y - cam.y) * z + H / 2 + cam.sy;
  ctx.save();
  // the bars: in for the fusion's beat and the swallow, out after
  let bars = 0;
  if (K.fuseT > 0) bars = khaSmooth(0, 0.35, KH.FUSE_T - K.fuseT);
  else if (G.fusedAt !== undefined && G.t - G.fusedAt < 2.4) bars = 1 - khaSmooth(1.9, 2.4, G.t - G.fusedAt);
  if (K.sw) bars = Math.max(bars, khaSmooth(0, 0.4, K.sw.t) * (1 - khaSmooth(KH.V_BURST, KH.V_T, K.sw.t)));
  if (bars > 0.001) {
    const bh = Math.round(H * 0.085 * khaOut3(bars));
    ctx.fillStyle = '#020410'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
    ctx.fillStyle = 'rgba(56,189,248,0.35)'; ctx.fillRect(0, bh, W, 1); ctx.fillRect(0, H - bh - 1, W, 1);
    // the swallow's word in the lower bar
    if (K.sw && bh > 18) {
      const t = K.sw.t, word = t < KH.V_HOLD ? 'V  ·  THE SWALLOW' : (G.burstWord || 'EVERYTHING');
      ctx.globalAlpha = clamp(Math.min((bh - 18) / 12, 1), 0, 1);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = "700 " + Math.round(Math.min(22, bh * 0.36)) + "px 'Chakra Petch', 'Segoe UI', sans-serif";
      ctx.fillStyle = t < KH.V_HOLD ? '#a5f3fc' : '#f0fdff';
      ctx.fillText(khaSpaced(word), W / 2, H - bh / 2);
      ctx.globalAlpha = 1;
    }
  }
  // the fusion's title, as it holds
  if (G.fusedAt !== undefined && G.t - G.fusedAt < 2.4) khaTitle(G, W, H, G.t - G.fusedAt);
  // the swallow: the pull's lines, then the impact frames and the white
  if (K.sw) {
    const t = K.sw.t;
    if (t < KH.V_HOLD) {
      const k = khaSmooth(0.2, KH.V_JAWS, t) * (1 - khaSmooth(KH.V_HOLD - 0.1, KH.V_HOLD, t));
      if (k > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        const R0 = Math.hypot(W, H) * 0.6;
        for (let i = 0; i < 48; i++) {
          const q = (moHash2(i, 11) + t * 1.3) % 1, a = moHash2(i, 13) * TAU, r1 = R0 * (1 - q * 0.55), r0 = r1 - 40 - 140 * q;
          ctx.strokeStyle = rgba(KHA.pale, 0.16 * k * Math.sin(q * Math.PI)); ctx.lineWidth = 1 + 1.5 * q;
          ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1); ctx.lineTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    const age = t - KH.V_HOLD;
    if (age >= 0 && age < 0.05) {
      // the impact frames: the whole frame turned inside out, then white
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#e0f2fe'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    } else if (age >= 0.05 && age < 0.6) {
      // the white, gone fast and cooling to blue as it goes, never a grey frame
      const k = Math.pow(1 - (age - 0.05) / 0.55, 2.5);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(px, py, 0, px, py, Math.max(W, H));
      g.addColorStop(0, rgba(KHA.white, 0.95 * k)); g.addColorStop(0.35, rgba(KHA.pale, 0.5 * k)); g.addColorStop(1, rgba(KHA.blue, 0.3 * k));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // a blow past twice a throw's force: a frame of the room going pale round it
  const q = G.imp;
  if (q) {
    const u = (G.t - q.t0) / 0.07;
    if (u > 1) G.imp = null;
    else {
      const sx = (q.x - cam.x) * z + W / 2 + cam.sx, sy = (q.y - cam.y) * z + H / 2 + cam.sy;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.6);
      g.addColorStop(0, rgba(KHA.ice, 0.35 * q.k * (1 - u))); g.addColorStop(1, rgba(KHA.blue, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.restore();
}
const khaSpaced = s => s.split('').join(String.fromCharCode(8202));
// KHEPRI, as the fusion holds: the name over a sun's rim, wiped in and out
function khaTitle(G, W, H, age) {
  const inK = khaOut5(age / 0.45), out = 1 - khaSmooth(1.7, 2.4, age), a = inK * out;
  if (a <= 0.01) return;
  const cx = W / 2, cy = H * 0.2, size = Math.round(Math.min(64, W * 0.075));
  ctx.save();
  ctx.globalAlpha = a;
  // the rim of a sun rising behind the name
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(KHA.sky, 0.55); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + size * 1.6, size * 1.9 * (0.9 + 0.1 * inK), Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  drawGlow(cx, cy, size * 3, KHA.blue, 0.35);
  ctx.globalCompositeOperation = 'source-over';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = "700 " + size + "px 'Chakra Petch', 'Segoe UI', sans-serif";
  const word = khaSpaced('KHEPRI'), w = ctx.measureText(word).width;
  // wiped in from the middle out
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - w / 2 * inK - 4, cy - size, w * inK + 8, size * 2); ctx.clip();
  ctx.fillStyle = '#e0fbff'; ctx.fillText(word, cx, cy);
  ctx.restore();
  ctx.font = "600 " + Math.round(size * 0.22) + "px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = '#67e8f9';
  ctx.fillText(khaSpaced('THE FUSION HOLDS'), cx, cy + size * 0.78);
  ctx.restore();
}

/* ================================ THE HOOKS ================================= */
Object.assign(KH_ART, {
  v: 1,
  floor: K => khaFloor(K),
  under: K => { khaFrame(K); },
  chain: (K, x0, y0, x1, y1, taut) => khaChain(K, x0, y0, x1, y1, taut),
  sun: (K, s) => khaSun(K, s),
  hull: K => khaHull(K),
  over: K => khaOver(K),
  screen: (K, W, H) => khaScreen(K, W, H),
  flung: (K, e) => khaFlung(K, e),
  brood: (K, b) => khaBrood(K, b),
  wings: K => khaWings(K),
  fuse: K => khaFuse(K),
  swallow: (K, sw) => khaSwallow(K, sw),
  hud: (K, pad, ly, bw) => khaHud(K, pad, ly, bw),
  fx: (kind, K, o) => khaFx(kind, K, o)
});
