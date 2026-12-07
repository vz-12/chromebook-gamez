/* THE FIRST SNOW: the art (fetched by index.html only while the event is live,
   or while WOLF IN STITCHES is kept). Each function here replaces the fsArt*
   stand-in of the same name in index.html. Built from fs-art.js, fs-horde.js, fs-room.js, fs-wolf.js, fs-ui.js, fs-twelve.js, fs-haul.js:
   edit those, then bundle again; never this file. */

/* ---------------- fs-art.js ---------------- */
/* THE FIRST SNOW: the art drop. Every function here has the name of an fsArt*
   stand-in in index.html and replaces it (see FIRST-SNOW-HOOKS.md). Nothing
   else in the game is touched. Load it the way hl-art.js is loaded.
   Batch 1: event mode's screen (sky, ground, camp, title). */
(function () {
  const TAUx = Math.PI * 2;
  const H$ = i => hlHash(i);
  const cache = {};
  function layer(key, w, h, draw) {           // a cached offscreen layer, rebuilt when the screen size changes
    const k = key + w + 'x' + h;
    if (!cache[k]) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h); cache[k] = c;
    }
    return cache[k];
  }

  // ------------------------------------------------------------------ the sky
  window.fsArtEventSky = function (t, lead) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#02040d'); g.addColorStop(0.4, '#06122b'); g.addColorStop(0.62, '#10294b'); g.addColorStop(0.7, '#183659'); g.addColorStop(1, '#0a1628');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // stars and a faint band of them across the sky, drawn once
    ctx.drawImage(layer('stars', W, H, (c, w, h) => {
      for (let i = 0; i < 1600; i++) {                      // the band
        const u = H$(i * 3 + 11), off = (H$(i * 5 + 17) - 0.5) * 0.16 + (H$(i * 7 + 2) - 0.5) * 0.08;
        const x = u * w, y = (0.05 + u * 0.32 + off) * h;
        c.fillStyle = `rgba(224,242,254,${0.05 + H$(i + 40) * 0.18})`; c.fillRect(x, y, 1, 1);
      }
      for (let i = 0; i < 260; i++) {
        const x = H$(i * 7 + 3) * w, y = H$(i * 13 + 5) * h * 0.62, r = 0.5 + H$(i * 5 + 1) * 1.3;
        c.fillStyle = `rgba(224,242,254,${0.15 + H$(i * 3) * 0.6})`; c.fillRect(x, y, r, r);
      }
    }), 0, 0);
    for (let i = 0; i < 14; i++) {                          // the bright ones, twinkling, with a glint
      const x = H$(i * 31 + 7) * W, y = H$(i * 17 + 9) * H * 0.55, tw = 0.5 + 0.5 * Math.sin(t * (0.8 + H$(i) * 1.6) + i * 2);
      ctx.globalAlpha = 0.35 + tw * 0.6; ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
      ctx.fillRect(x - 4 * tw, y - 0.3, 8 * tw, 0.6); ctx.fillRect(x - 0.3, y - 4 * tw, 0.6, 8 * tw);
    }
    ctx.globalAlpha = 1;
    // the aurora: curtains of rays hanging from two slow ribbons
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const k0 = Math.max(0.7, H / 760);
    [[0.15, 0, 1.0], [0.25, 2.1, 0.75]].forEach(([yy, ph, amp]) => {
      const gr = ctx.createLinearGradient(0, 0, 0, -1);
      for (let x = 0; x < W; x += 3) {
        const u = x / W;
        const y = H * yy + Math.sin(u * 7 + t * 0.21 + ph) * H * 0.035 + Math.sin(u * 2.3 - t * 0.09 + ph) * H * 0.06;
        const L = (70 + 90 * (0.5 + 0.5 * Math.sin(u * 23 + t * 0.6 + ph * 3)) * (0.6 + 0.4 * Math.sin(u * 5 - t * 0.3))) * k0 * amp;
        const a = (0.16 + 0.18 * (0.5 + 0.5 * Math.sin(u * 41 + t * 1.1 + ph))) * amp;
        const g2 = ctx.createLinearGradient(0, y, 0, y - L);
        g2.addColorStop(0, `rgba(52,211,153,${a * 1.3})`); g2.addColorStop(0.35, `rgba(34,211,238,${a})`); g2.addColorStop(1, 'rgba(167,139,250,0)');
        ctx.fillStyle = g2; ctx.fillRect(x, y - L, 3, L + 3);
      }
    });
    ctx.restore();
    // the rift: the sky torn open, the dark behind it, the giant's eyes in that dark
    const rx = W * 0.77, ry = H * 0.21, rh = H * 0.2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    drawGlow(rx, ry, rh * 1.5, '#38bdf8', 0.16 + 0.05 * Math.sin(t * 1.3));
    drawGlow(rx, ry, rh * 0.7, '#e0f2fe', 0.12);
    ctx.restore();
    const pts = [];
    for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([rx + (H$(i + 300) - 0.5) * 26 * Math.sin(u * Math.PI), ry - rh / 2 + u * rh]); }
    const wid = u => 14 * Math.pow(Math.sin(u * Math.PI), 1.3) * (1 + 0.1 * Math.sin(t * 2 + u * 9));
    const tear = () => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => i ? ctx.lineTo(x - wid(i / 14), y) : ctx.moveTo(x, y));
      for (let i = 14; i >= 0; i--) ctx.lineTo(pts[i][0] + wid(i / 14), pts[i][1]);
      ctx.closePath();
    };
    tear();
    ctx.fillStyle = '#01030a'; ctx.fill();
    ctx.save(); ctx.clip();
    const blink = (t % 7.3) > 7.1 ? 0.12 : 1;                // the eyes, far behind, now and then a blink
    ctx.globalCompositeOperation = 'lighter';
    for (const sd of [-1, 1]) {
      const ex = pts[6][0] + sd * 5.5, ey = pts[6][1] + 2;
      drawGlow(ex, ey, 14, '#7dd3fc', 0.9);
      ctx.fillStyle = 'rgba(240,249,255,1)'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.2, 2.1 * blink, sd * 0.25, 0, TAUx); ctx.fill();
    }
    ctx.restore();
    tear();                                                   // the eyes reset the path: the tear's own edge again
    ctx.strokeStyle = 'rgba(224,242,254,0.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(125,211,252,0.55)'; ctx.lineWidth = 5; ctx.filter = 'blur(3px)'; ctx.stroke(); ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(125,211,252,0.32)'; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {                            // the sky cracked round it, and the cracks branching
      const a = H$(i + 320) * TAUx, L = rh * (0.3 + H$(i + 330) * 0.45);
      const x1 = rx + Math.cos(a) * L * 0.45, y1 = ry + Math.sin(a) * L;
      ctx.beginPath(); ctx.moveTo(rx, ry + Math.sin(a) * rh * 0.25); ctx.lineTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(a + 0.7) * L * 0.18, y1 + Math.sin(a + 0.7) * L * 0.25); ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {                           // snow blowing out of it
      const life = (t * 0.12 + H$(i + 360)) % 1, sd = H$(i + 370) < 0.5 ? -1 : 1;
      const x = rx + sd * (8 + life * 120 * H$(i + 380)), y = ry + (H$(i + 390) - 0.5) * rh * 0.8 + life * 60;
      ctx.fillStyle = `rgba(240,249,255,${(1 - life) * 0.8})`; ctx.fillRect(x, y, 1.6, 1.6);
    }
    ctx.restore();
    // cloud low on the horizon, lit faintly from below
    ctx.drawImage(layer('clouds', W, H, (c, w, h) => {
      for (let i = 0; i < 26; i++) {
        const x = H$(i + 800) * w, y = h * (0.6 + H$(i + 810) * 0.08), rw = w * (0.08 + H$(i + 820) * 0.14), rh2 = rw * 0.22;
        const gg = c.createRadialGradient(x, y, 0, x, y, rw);
        gg.addColorStop(0, 'rgba(30,58,95,0.55)'); gg.addColorStop(1, 'rgba(30,58,95,0)');
        c.fillStyle = gg; c.beginPath(); c.ellipse(x, y, rw, rh2, 0, 0, TAUx); c.fill();
      }
    }), 0, 0);
    if (Math.abs(lead) > 0.02) {
      ctx.fillStyle = lead > 0 ? rgba('#fb923c', Math.min(0.09, lead * 0.12)) : rgba('#bae6fd', Math.min(0.08, -lead * 0.1));
      ctx.fillRect(0, 0, W, H);
    }
  };

  // ------------------------------------------------------------------ the ground, and the Legion on it
  function furBlob(c, x, y, rw, rh, seed, col) {             // a furry silhouette edge
    c.beginPath();
    const n = Math.max(18, Math.round(rw * 1.6));
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + i / n * Math.PI, f = 1 + (i % 2 ? 0.12 : -0.05) * (0.6 + H$(seed + i) * 0.8);
      c.lineTo(x + Math.cos(a) * rw * f, y + Math.sin(a) * rh * f);
    }
    c.closePath(); c.fillStyle = col; c.fill();
  }
  function legion(c, w, h, hy, far) {
    const S = Math.max(0.7, h / 760) * (far ? 0.6 : 1), col = far ? 'rgba(10,22,40,0.9)' : 'rgba(5,11,22,0.97)';
    const eyes = [];
    const kinds = ['puff', 'puff', 'prowler', 'leaper', 'brute', 'stalker', 'crawler', 'puff'];
    for (let i = 0; i < (far ? 46 : 30); i++) {
      const x = H$(i * 3 + (far ? 1700 : 1500)) * w;
      if (Math.abs(x - w / 2) < w * (far ? 0.05 : 0.09)) continue;           // a gap where the camp looks out
      const k = kinds[Math.floor(H$(i + (far ? 1750 : 1550)) * kinds.length)], sz = (5 + H$(i + 1560) * 6) * S, y = hy + (far ? -1 : 2);
      const sd = H$(i + 1570) < 0.5 ? -1 : 1;
      if (k === 'puff') { furBlob(c, x, y, sz * 1.2, sz * 1.1, i * 11, col); eyes.push([x + sd * sz * 0.2, y - sz * 0.55, sz]); }
      else if (k === 'prowler') {                                             // four legs, a long back, ears up
        furBlob(c, x, y - sz * 0.6, sz * 1.9, sz * 0.75, i * 13, col);
        c.fillStyle = col;
        for (const lx of [-1.3, -0.7, 0.7, 1.3]) c.fillRect(x + lx * sz - 1, y - sz * 0.7, 2.2, sz * 0.75);
        c.beginPath(); c.moveTo(x + sd * sz * 1.5, y - sz * 1.2); c.lineTo(x + sd * sz * 1.75, y - sz * 2.0); c.lineTo(x + sd * sz * 1.95, y - sz * 1.2); c.fill();
        c.beginPath(); c.moveTo(x - sd * sz * 1.8, y - sz * 0.9); c.quadraticCurveTo(x - sd * sz * 2.6, y - sz * 1.6, x - sd * sz * 2.9, y - sz * 1.0); c.lineWidth = 2; c.strokeStyle = col; c.stroke();
        eyes.push([x + sd * sz * 1.7, y - sz * 1.15, sz * 0.8]);
      } else if (k === 'leaper') {                                            // long ears
        furBlob(c, x, y, sz, sz * 1.1, i * 17, col);
        c.fillStyle = col;
        for (const e of [-0.35, 0.35]) { c.beginPath(); c.ellipse(x + e * sz, y - sz * 1.7, sz * 0.22, sz * 0.9, e * 0.6, 0, TAUx); c.fill(); }
        eyes.push([x, y - sz * 0.6, sz]);
      } else if (k === 'brute') {                                             // hunched and huge, knuckles down
        furBlob(c, x, y, sz * 2.2, sz * 1.9, i * 19, col);
        c.fillStyle = col; c.fillRect(x - sz * 2.1, y - sz * 0.6, sz * 0.6, sz * 0.6); c.fillRect(x + sz * 1.5, y - sz * 0.6, sz * 0.6, sz * 0.6);
        eyes.push([x + sd * sz * 0.3, y - sz * 1.3, sz * 1.2]);
      } else if (k === 'stalker') {                                           // tall, the arms hanging to the snow
        furBlob(c, x, y - sz * 1.6, sz * 0.9, sz * 1.6, i * 23, col);
        c.fillStyle = col; c.fillRect(x - sz * 0.6, y - sz * 1.6, sz * 1.2, sz * 1.6);
        c.lineWidth = 2.2; c.strokeStyle = col; c.beginPath(); c.moveTo(x - sz * 0.8, y - sz * 2.4); c.lineTo(x - sz * 1.3, y); c.moveTo(x + sz * 0.8, y - sz * 2.4); c.lineTo(x + sz * 1.3, y); c.stroke();
        eyes.push([x, y - sz * 3.0, sz * 0.9]);
      } else {                                                                // a crawler: low and many-legged
        furBlob(c, x, y, sz * 1.6, sz * 0.6, i * 29, col);
        c.lineWidth = 1.2; c.strokeStyle = col; c.beginPath();
        for (let l = -2; l <= 2; l++) { c.moveTo(x + l * sz * 0.5, y - sz * 0.3); c.lineTo(x + l * sz * 0.65, y + 1); }
        c.stroke();
        eyes.push([x + sd * sz * 0.8, y - sz * 0.35, sz * 0.7]);
      }
    }
    return eyes;
  }
  let EYES = null, EYES_K = '';
  window.fsArtEventGround = function (t) {
    const hy = H * 0.7, cx = W / 2;
    ctx.drawImage(layer('ground', W, H, (c, w, h) => {
      const g = c.createLinearGradient(0, hy, 0, h);
      g.addColorStop(0, '#3a5f8c'); g.addColorStop(0.06, '#23436a'); g.addColorStop(0.35, '#16304f'); g.addColorStop(1, '#0b1728');
      c.fillStyle = g; c.fillRect(0, hy, w, h - hy);
      c.strokeStyle = 'rgba(103,232,249,0.13)'; c.lineWidth = 1; c.beginPath();      // THE GRID under the snow
      for (let i = -16; i <= 16; i++) { c.moveTo(cx + i * w * 0.012, hy); c.lineTo(cx + i * w * 0.16, h); }
      for (let k = 1; k <= 12; k++) { const y = hy + (h - hy) * Math.pow(k / 12, 2.2); c.moveTo(0, y); c.lineTo(w, y); }
      c.stroke();
      for (let i = 0; i < 46; i++) {                          // drifts burying it, lit from above
        const y = hy + Math.pow(H$(i + 610), 1.4) * (h - hy), d = (y - hy) / (h - hy);
        const x = H$(i + 600) * w, rw = (60 + H$(i + 620) * 260) * (0.3 + d), rh = rw * (0.08 + H$(i + 630) * 0.06);
        const gg = c.createLinearGradient(0, y - rh, 0, y + rh);
        gg.addColorStop(0, 'rgba(226,240,255,0.13)'); gg.addColorStop(0.5, 'rgba(160,196,232,0.07)'); gg.addColorStop(1, 'rgba(160,196,232,0)');
        c.fillStyle = gg; c.beginPath(); c.ellipse(x, y, rw, rh, 0, 0, TAUx); c.fill();
      }
      const hz = c.createLinearGradient(0, hy - 40, 0, hy + 50);            // haze where snow meets sky
      hz.addColorStop(0, 'rgba(186,230,253,0)'); hz.addColorStop(0.5, 'rgba(186,230,253,0.16)'); hz.addColorStop(1, 'rgba(186,230,253,0)');
      c.fillStyle = hz; c.fillRect(0, hy - 40, w, 90);
      legion(c, w, h, hy - 3, true);
      const e = legion(c, w, h, hy + 2, false);
      cache['eyes' + w + 'x' + h] = e;
    }), 0, 0);
    // the Legion's eyes catch the light, and blink
    const eyes = cache['eyes' + W + 'x' + H] || [];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    eyes.forEach(([x, y, sz], i) => {
      const on = Math.sin(t * 0.7 + i * 2.3) > -0.2 ? 1 : 0.15, gap = Math.max(1.6, sz * 0.32);
      ctx.fillStyle = rgba('#93c5fd', 0.85 * on);
      ctx.fillRect(x - gap, y, 1.6, 1.4); ctx.fillRect(x + gap - 1.6, y, 1.6, 1.4);
      if (on > 0.5 && i % 3 === 0) drawGlow(x, y, 6, '#7dd3fc', 0.25);
    });
    ctx.restore();
    for (let i = 0; i < 40; i++) {                            // glints on the snow
      const x = H$(i + 1900) * W, y = hy + 8 + H$(i + 1910) * (H - hy - 8), tw = Math.max(0, Math.sin(t * 2 + i * 1.7));
      if (tw < 0.6) continue;
      ctx.fillStyle = `rgba(240,249,255,${(tw - 0.6) * 2})`; ctx.fillRect(x, y, 1.4, 1.4);
    }
  };

  // ------------------------------------------------------------------ the camp: EMBER is the fire
  window.fsArtEventCamp = function (cx, fy, s, t) {
    const fl = 0.86 + 0.14 * Math.sin(t * 9) * Math.sin(t * 5.3);
    // firelight on the snow
    ctx.save();
    const lg = ctx.createRadialGradient(cx, fy, 0, cx, fy, 260 * s);
    lg.addColorStop(0, `rgba(251,146,60,${0.32 * fl})`); lg.addColorStop(0.5, `rgba(251,146,60,${0.1 * fl})`); lg.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.translate(cx, fy); ctx.scale(1, 0.32); ctx.translate(-cx, -fy);
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(cx, fy, 260 * s, 0, TAUx); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(cx, fy - 20 * s, 170 * s * fl, '#fb923c', 0.2); ctx.restore();
    // the hulls parked round it, noses in, snow on them, long shadows away from the fire
    const parked = CHARS.filter(c => c.id !== 'ember' && !c.outside);
    parked.forEach((ch, i) => {
      const a = Math.PI + (i + 0.5) / parked.length * Math.PI;
      const x = cx + Math.cos(a) * 180 * s, y = fy + Math.sin(a) * 52 * s, ang = Math.atan2((fy - y) / 0.62, cx - x);
      ctx.save();                                            // the shadow
      ctx.translate(x - Math.cos(ang) * 14 * s, y + 4 * s); ctx.scale(1, 0.3); ctx.rotate(ang);
      ctx.scale(s * 1.1, s * 1.1); hullPath(ch.id); ctx.fillStyle = 'rgba(2,6,23,0.45)'; ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(x, y); ctx.scale(1, 0.62); ctx.rotate(ang); ctx.scale(s * 0.95, s * 0.95);
      ctx.lineWidth = 2; hullPath(ch.id);
      const hg = ctx.createLinearGradient(-15, 0, 22, 0);
      hg.addColorStop(0, '#060b16'); hg.addColorStop(1, '#16233a');
      ctx.fillStyle = hg; ctx.fill();
      ctx.save(); ctx.clip();                                // snow lying along the hull's top edge
      ctx.fillStyle = 'rgba(241,245,249,0.75)';
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(-8 + k * 5, -6 - H$(i * 9 + k) * 3, 2.6, 1.5, 0, 0, TAUx); ctx.fill(); }
      ctx.restore();
      hullPath(ch.id);                                      // the snow reset the path: the hull's own outline again
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(ch.col, 0.35); ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
      ctx.lineWidth = 2.4; ctx.strokeStyle = rgba(ch.col, 0.95); ctx.stroke();
      ctx.fillStyle = rgba('#fde68a', 0.5 + 0.3 * fl); ctx.beginPath(); ctx.arc(3, 0, 1.6, 0, TAUx); ctx.fill();   // the fire in its canopy
      ctx.restore();
    });
    // a ring of stones, capped with snow
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAUx, x = cx + Math.cos(a) * 26 * s, y = fy + 3 * s + Math.sin(a) * 8 * s, r = (4 + H$(i + 950) * 2) * s;
      ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0, 0, TAUx); ctx.fill();
      ctx.fillStyle = 'rgba(241,245,249,0.85)'; ctx.beginPath(); ctx.ellipse(x, y - r * 0.35, r * 0.85, r * 0.35, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = `rgba(251,146,60,${0.35 * fl})`; ctx.beginPath(); ctx.ellipse(x, y + r * 0.1, r * 0.6, r * 0.3, 0, 0, Math.PI); ctx.fill();
    }
    // the logs, glowing where they burn
    ctx.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[-20, 4, 17, -2], [-15, -2, 20, 5]]) {
      ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(cx + x0 * s, fy + y0 * s); ctx.lineTo(cx + x1 * s, fy + y1 * s); ctx.stroke();
      ctx.strokeStyle = `rgba(251,146,60,${0.55 * fl})`; ctx.lineWidth = 1.6 * s; ctx.setLineDash([3 * s, 4 * s]);
      ctx.beginPath(); ctx.moveTo(cx + x0 * s * 0.5, fy + y0 * s * 0.5); ctx.lineTo(cx + x1 * s * 0.5, fy + y1 * s * 0.5); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.lineCap = 'butt';
    // smoke, curling up and away
    for (let i = 0; i < 9; i++) {
      const life = (t * 0.09 + H$(i + 970)) % 1, x = cx + Math.sin(life * 5 + i) * 18 * s * life + life * 40 * s, y = fy - 50 * s - life * 220 * s;
      ctx.fillStyle = `rgba(148,163,184,${0.12 * (1 - life)})`; ctx.beginPath(); ctx.arc(x, y, (6 + life * 26) * s, 0, TAUx); ctx.fill();
    }
    // the fire: EMBER, tongues of flame round a white-hot heart, and two eyes in it
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const tongues = [['#7c2d12', 1.25, 0.5], ['#ea580c', 1.0, 0.6], ['#f97316', 0.82, 0.7], ['#fbbf24', 0.6, 0.75], ['#fef3c7', 0.38, 0.85]];
    tongues.forEach(([col, k, a], layerI) => {
      for (let i = 0; i < 5; i++) {
        const ph = t * (6 + i * 0.8 + layerI) + i * 1.7 + layerI;
        const h = (44 + Math.sin(ph) * 8 + (2 - Math.abs(i - 2)) * 9) * s * k, w = (13 - Math.abs(i - 2) * 3) * s * (0.6 + k * 0.5);
        const ox = (i - 2) * 6 * s * k + Math.sin(ph * 0.7) * 2 * s;
        const g = ctx.createLinearGradient(0, fy, 0, fy - h);
        g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath();
        ctx.moveTo(cx + ox - w, fy);
        ctx.bezierCurveTo(cx + ox - w * 1.1, fy - h * 0.45, cx + ox - w * 0.2, fy - h * 0.7, cx + ox + Math.sin(ph) * 5 * s, fy - h);
        ctx.bezierCurveTo(cx + ox + w * 0.2, fy - h * 0.7, cx + ox + w * 1.1, fy - h * 0.45, cx + ox + w, fy);
        ctx.closePath(); ctx.fill();
      }
    });
    drawGlow(cx, fy - 14 * s, 26 * s, '#fef3c7', 0.5 * fl);
    const blink = (t % 5.9) > 5.75 ? 0.15 : 1;
    ctx.fillStyle = '#ffffff';
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sd * 5.5 * s, fy - 19 * s, 2.3 * s, 2.8 * s * blink, 0, 0, TAUx); ctx.fill(); }
    for (let i = 0; i < 24; i++) {                           // sparks
      const life = (t * 0.55 + H$(i + 900)) % 1;
      const x = cx + (H$(i + 910) - 0.5) * 30 * s + Math.sin(t * 2 + i) * 12 * s * life, y = fy - 26 * s - life * 150 * s;
      ctx.fillStyle = rgba(i % 3 ? '#fde68a' : '#fb923c', (1 - life) * 0.9); ctx.fillRect(x, y, 1.8, 1.8);
    }
    ctx.restore();
  };

  // ------------------------------------------------------------------ the title, iced
  window.fsArtEventTitle = function (cx, y, s, t) {
    const size = Math.round(Math.min(68, W * 0.078) * Math.max(0.8, s));
    ctx.save();
    ctx.font = '800 ' + size + 'px Barlow, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.letterSpacing = '0.02em';
    const text = FS_EVENT.n, w = ctx.measureText(text).width, x0 = cx - w / 2;
    // a cold glow behind the words
    ctx.shadowColor = 'rgba(56,189,248,0.8)'; ctx.shadowBlur = 34; ctx.fillStyle = '#0c4a6e'; ctx.fillText(text, cx, y + 3); ctx.shadowBlur = 0;
    // the outline that keeps it legible on any sky
    ctx.lineWidth = Math.max(3, size * 0.07); ctx.strokeStyle = '#0b2440'; ctx.lineJoin = 'round'; ctx.strokeText(text, cx, y);
    // the ice: a cold gradient, frosted inside, a shine moving across
    const gr = ctx.createLinearGradient(0, y - size, 0, y);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#e0f2fe'); gr.addColorStop(0.75, '#93c5fd'); gr.addColorStop(1, '#3b82f6');
    // the letters drawn on their own, so the frost and the shine stay on them
    const pad = 20, ow = Math.ceil(w + pad * 2), oh = Math.ceil(size * 1.4);
    const oc = cache.title && cache.title.width === ow && cache.title.height === oh ? cache.title : (cache.title = Object.assign(document.createElement('canvas'), { width: ow, height: oh }));
    const o = oc.getContext('2d');
    o.clearRect(0, 0, ow, oh);
    o.font = ctx.font; o.textAlign = 'center'; o.letterSpacing = '0.02em';
    const by = size * 1.1;
    const og = o.createLinearGradient(0, by - size, 0, by);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, '#e0f2fe'); og.addColorStop(0.75, '#93c5fd'); og.addColorStop(1, '#3b82f6');
    o.fillStyle = og; o.fillText(text, ow / 2, by);
    o.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 260; i++) {                           // frost crystals on the letters
      const x = pad + H$(i + 2000) * w, yy = by - H$(i + 2010) * size * 0.8, r = 0.6 + H$(i + 2020) * 1.6;
      o.fillStyle = `rgba(255,255,255,${0.25 + H$(i + 2030) * 0.5})`; o.fillRect(x, yy, r, r);
    }
    const sx = pad + ((t * 0.25) % 1.6 - 0.3) * w;           // the shine, moving across
    const sg = o.createLinearGradient(sx - 60, 0, sx + 60, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    o.fillStyle = sg; o.fillRect(sx - 60, 0, 120, oh);
    o.globalCompositeOperation = 'source-over';
    ctx.drawImage(oc, cx - ow / 2, y - by);
    // snow on the tops of the words, icicles under them
    const spans = []; let at = 0;
    for (const word of text.split(' ')) {
      const pre = text.slice(0, text.indexOf(word, at));
      const a = x0 + ctx.measureText(pre).width, b = a + ctx.measureText(word).width;
      spans.push([a, b]); at = pre.length + word.length;
    }
    const top = y - size * 0.72;
    let n = 0;
    for (const [a, b] of spans) {
      const k = Math.max(4, Math.round((b - a) / (7 * s)));
      for (let i = 0; i <= k; i++, n++) {
        const x = a + (i / k) * (b - a), rr = (2.4 + H$(n + 50) * 3.6) * s;
        ctx.fillStyle = 'rgba(248,250,252,0.97)';
        ctx.beginPath(); ctx.ellipse(x, top + H$(n + 60) * 1.5, rr * 1.8, rr * 0.9, 0, Math.PI, 0); ctx.fill();
      }
      ctx.fillStyle = 'rgba(203,213,225,0.5)'; ctx.fillRect(a, top, b - a, 1.2);
      for (let i = 0; i < 5; i++, n++) {
        const x = a + (0.08 + H$(n + 80) * 0.84) * (b - a), L = (6 + H$(n + 90) * 14) * s;
        const ig = ctx.createLinearGradient(0, y + 2, 0, y + 2 + L);
        ig.addColorStop(0, 'rgba(224,242,254,0.9)'); ig.addColorStop(1, 'rgba(147,197,253,0.2)');
        ctx.fillStyle = ig; ctx.beginPath(); ctx.moveTo(x - 2.4 * s, y + 2); ctx.lineTo(x + 2.4 * s, y + 2); ctx.lineTo(x, y + 2 + L); ctx.fill();
        const drip = ((t * 0.4 + H$(n + 95)) % 1);                     // now and then a drop runs down it and falls
        if (drip > 0.7) { ctx.fillStyle = `rgba(224,242,254,${(1 - drip) * 3})`; ctx.fillRect(x - 0.8, y + 2 + L + (drip - 0.7) * 40 * s, 1.6, 2.4); }
      }
    }
    ctx.restore();
  };
})();

/* ---------------- fs-horde.js ---------------- */
/* THE FIRST SNOW: the horde (batch 2 of the art drop). fsArtBody(e, ea) draws
   one body of the Frost Legion in world space, facing e.ang (+x is its front).
   White fur, blue in the shadows, each one's own blue (e.col) on its rim, so a
   room full of them still reads as a crowd of shapes. Every state the logic
   sets has its own pose. Returns true (drawn). */
(function () {
  const TAUx = Math.PI * 2;
  const Hh = i => hlHash(i);
  const FUR = '#f1f7ff', FUR2 = '#d6e6f7', SHADE = '#9cc0e6', INK = '#0b1220';

  // a furry outline: an ellipse whose edge is tufts, breathing slowly
  function fur(rx, ry, n, jag, seed, t, wob) {
    // a soft edge: points round an ellipse, each joined to the next by a tuft that bulges out
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAUx, k = 1 + Math.sin(a * 3 + t * 2 + seed) * wob + (Hh(seed + i) - 0.5) * jag * 0.4;
      P.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k, a]);
    }
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], am = (p[2] + (i === n - 1 ? q[2] + TAUx : q[2])) / 2;
      const b = 1 + jag * (0.75 + 0.5 * Hh(seed * 3 + i));
      ctx.quadraticCurveTo(Math.cos(am) * rx * b, Math.sin(am) * ry * b, q[0], q[1]);
    }
    ctx.closePath();
  }
  function coat(rx, ry, n, jag, seed, t, e, rim) {     // fur filled, shaded at the back, rimmed in its blue
    fur(rx, ry, n, jag, seed, t, 0.025);
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : FUR; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = e.flash > 0 ? 'rgba(255,255,255,0)' : rgba(SHADE, 0.55);
    ctx.beginPath(); ctx.ellipse(-rx * 0.45, ry * 0.15, rx * 0.85, ry * 0.95, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(rx * 0.25, -ry * 0.35, rx * 0.45, ry * 0.3, 0, 0, TAUx); ctx.fill();
    ctx.restore();
    fur(rx, ry, n, jag, seed, t, 0.025);
    ctx.lineWidth = rim.w; ctx.strokeStyle = rim.c; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function eyes(x, gap, r, col, glint, squint) {
    for (const s of [-1, 1]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, s * gap, r, r * (squint || 1), 0, 0, TAUx); ctx.fill();
      if (glint) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.3, s * gap - r * 0.3, r * 0.38, 0, TAUx); ctx.fill(); }
    }
  }
  function glowEyes(x, gap, r, col) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) drawGlow(x, s * gap, r * 4, col, 0.55);
    ctx.restore();
    for (const s of [-1, 1]) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, s * gap, r * 1.1, r * 0.7, s * 0.35, 0, TAUx); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x + r * 0.2, s * gap, r * 0.4, r * 0.3, 0, 0, TAUx); ctx.fill(); }
  }
  function dizzy(r, t) {                                // stars round the head of something stunned
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * TAUx / 3, x = Math.cos(a) * r * 0.9, y = Math.sin(a) * r * 0.45 - r * 0.2;
      ctx.fillStyle = '#fde68a'; ctx.beginPath();
      for (let k = 0; k < 8; k++) { const aa = k * Math.PI / 4, rr = k % 2 ? 1.1 : 2.6; ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
      ctx.fill();
    }
  }
  function shadow(rx, ry, z) {
    const k = 1 - Math.min(0.6, (z || 0) / 260);
    ctx.fillStyle = `rgba(2,6,23,${0.32 * k})`; ctx.beginPath(); ctx.ellipse(1, 3, rx * k, ry * k, 0, 0, TAUx); ctx.fill();
  }
  function crossStitches(x0, x1, y, n, col, w) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; ctx.moveTo(x - 1.3, y - 1.3); ctx.lineTo(x + 1.3, y + 1.3); ctx.moveTo(x + 1.3, y - 1.3); ctx.lineTo(x - 1.3, y + 1.3); }
    ctx.stroke();
  }

  // ------------------------------------------------------------------ each kind
  function puff(e, r, t, rim) {
    if (e.fsNest) {                                     // a nest: a mound of fur, a hollow in it, the next ones peering out
      const br = 1 + Math.sin(t * 1.6) * 0.03;
      coat(r * br, r * 0.9 * br, 26, 0.16, e.id * 7, t * 0.4, e, rim);
      ctx.fillStyle = rgba('#1e3a5f', 0.9); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.5, r * 0.42, 0, 0, TAUx); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.4, x = Math.cos(a) * r * 0.22, y = Math.sin(a) * r * 0.2, on = Math.sin(t * 2 + i * 1.7) > -0.4;
        ctx.fillStyle = FUR2; ctx.beginPath(); ctx.arc(x, y, r * 0.17, 0, TAUx); ctx.fill();
        if (on) { ctx.fillStyle = INK; ctx.fillRect(x + r * 0.03, y - r * 0.07, 1.3, 1.3); ctx.fillRect(x + r * 0.03, y + r * 0.04, 1.3, 1.3); }
      }
      return;
    }
    const hop = e.fsHop || 0, sq = 1 + hop * 0.2;
    if (e.fsCling) {                                    // riding the hull: flattened, paws out, biting
      const j = Math.sin(t * 30) * 0.6;
      ctx.translate(j, 0);
      ctx.strokeStyle = e.col; ctx.lineWidth = 1.3; ctx.beginPath();
      for (const s of [-1, 1]) for (const k of [-0.4, 0.4]) { ctx.moveTo(k * r, s * r * 0.6); ctx.lineTo(k * r * 1.4, s * r * 1.2); }
      ctx.stroke();
      coat(r * 1.05, r * 0.85, 18, 0.2, e.id * 7, t, e, rim);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(r * 0.45, 0, r * 0.32, r * 0.42, 0, 0, TAUx); ctx.fill();
      ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(r * 0.6, s * r * 0.3); ctx.lineTo(r * 0.82, s * r * 0.18); ctx.lineTo(r * 0.6, s * r * 0.1); ctx.fill(); }
      eyes(r * 0.05, r * 0.32, r * 0.14, INK, true, 0.6);
      return;
    }
    ctx.scale(sq, 1 / sq);
    for (const s of [-1, 1]) { ctx.fillStyle = e.col; ctx.beginPath(); ctx.ellipse(-r * 0.55, s * r * 0.55, r * 0.28, r * 0.2, 0, 0, TAUx); ctx.fill(); }   // feet
    coat(r, r, 14, 0.2, e.id * 7, t, e, rim);
    if (e.fsStun) {
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath();
      for (const s of [-1, 1]) { const y = s * r * 0.3; ctx.moveTo(r * 0.3, y - 2); ctx.lineTo(r * 0.55, y + 2); ctx.moveTo(r * 0.55, y - 2); ctx.lineTo(r * 0.3, y + 2); }
      ctx.stroke();
      dizzy(r, t);
      return;
    }
    eyes(r * 0.38, r * 0.3, r * 0.16, INK, true);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(r * 0.15, 0, r * 0.62, -0.75, 0.75); ctx.stroke();   // the grin
    ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(r * 0.72, s * r * 0.22); ctx.lineTo(r * 0.62, s * r * 0.28); ctx.lineTo(r * 0.7, s * r * 0.36); ctx.fill(); }
  }

  function leaper(e, r, t, rim) {
    const st = e.state || 0;
    let sx = 1, sy = 1, earA = 0.18, feet = 0;
    if (st === 1) { sx = 0.84; sy = 1.1; earA = 0.04; feet = -0.15; }
    else if (st === 2) { sx = 1.25; sy = 0.88; earA = 0.02; feet = 0.45; }
    else if (st === 3) { sx = 1.1; sy = 0.84; earA = 0.95; }
    if (st === 3) {
      const k = (t * 1.5) % 1;
      ctx.strokeStyle = `rgba(226,240,255,${0.6 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + k * 1.4), 0, TAUx); ctx.stroke();
    }
    ctx.save(); ctx.scale(sx, sy);
    for (const s of [-1, 1]) { ctx.fillStyle = e.col; ctx.beginPath(); ctx.ellipse(-r * (0.75 + feet), s * r * 0.58, r * 0.5, r * 0.2, s * 0.12, 0, TAUx); ctx.fill(); }
    ctx.fillStyle = FUR; ctx.beginPath(); ctx.arc(-r * 0.95, 0, r * 0.3, 0, TAUx); ctx.fill();
    ctx.strokeStyle = rgba(e.col, 0.7); ctx.lineWidth = 1; ctx.stroke();
    coat(r * 0.95, r * 0.8, 20, 0.16, e.id * 7, t, e, rim);
    ctx.restore();
    const hx = r * 0.72 * sx;
    for (const s of [-1, 1]) {                            // the ears, from the top of the head, laid back along the body
      ctx.save(); ctx.translate(hx - r * 0.15, s * r * 0.18); ctx.rotate(Math.PI + s * (earA + (st === 3 ? 0.6 : 0)));
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : FUR; ctx.beginPath(); ctx.ellipse(r * 0.7, 0, r * 0.78, r * 0.17, 0, 0, TAUx); ctx.fill();
      ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w * 0.8; ctx.stroke();
      ctx.fillStyle = rgba('#93c5fd', 0.75); ctx.beginPath(); ctx.ellipse(r * 0.72, 0, r * 0.55, r * 0.06, 0, 0, TAUx); ctx.fill();
      ctx.restore();
    }
    ctx.save(); ctx.translate(hx, 0);                     // the head
    fur(r * 0.48, r * 0.44, 12, 0.12, e.id * 5, t, 0.02);
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : FUR; ctx.fill(); ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w; ctx.stroke();
    if (st === 3) { eyes(r * 0.12, r * 0.2, r * 0.1, INK, false, 0.3); }
    else eyes(r * 0.14, r * 0.21, r * 0.11, INK, true, st === 1 ? 0.6 : 1);
    ctx.fillStyle = '#93c5fd'; ctx.beginPath(); ctx.arc(r * 0.42, 0, r * 0.07, 0, TAUx); ctx.fill();
    ctx.restore();
    if (st === 3) dizzy(r, t);
  }

  function prowler(e, r, t, rim) {
    const st = e.state || 0, rage = !!e.fsRage, stitch = !!e.stitch;
    let L = 1, W = 1, legs = 1, jaw = 0, spiky = 0.1;
    if (st === 1) { L = 0.92; W = 1.08; spiky = 0.2; }
    else if (st === 2) { L = 1.3; W = 0.85; jaw = 1; legs = 0; }
    else if (st === 3) { L = 1.1; W = 1.05; legs = 0; }
    else if (st === 4) { L = 1.05; W = 1.1; jaw = 1; legs = 0; spiky = 0.2; }
    if (rage) spiky += 0.1;
    const gait = Math.sin(t * 12) * (legs ? 1 : 0);
    // legs and tail under the body
    ctx.strokeStyle = stitch ? '#94a3b8' : rgba(SHADE, 1); ctx.lineWidth = r * 0.24; ctx.lineCap = 'round'; ctx.beginPath();
    const fwd = st === 2 ? 0.9 : st === 4 ? 0.8 : 0;
    for (const [lx, s, ph] of [[0.75, 1, 0], [0.75, -1, Math.PI], [-0.75, 1, Math.PI], [-0.75, -1, 0]]) {
      const swing = Math.sin(t * 12 + ph) * r * 0.25 * legs;
      const reach = lx > 0 ? fwd * r : (st === 3 ? r * 0.5 : 0);
      ctx.moveTo(lx * r * L, s * r * 0.4); ctx.lineTo(lx * r * L + swing + reach, s * r * (st === 3 ? 1.05 : 0.78));
    }
    ctx.stroke();
    const tw = Math.sin(t * (st === 1 ? 2 : 5)) * r * 0.35;
    ctx.lineWidth = r * 0.42; ctx.strokeStyle = stitch ? '#cbd5e1' : FUR2; ctx.beginPath();
    ctx.moveTo(-r * 1.3 * L, 0); ctx.quadraticCurveTo(-r * 1.9 * L, tw, -r * 2.35 * L, tw * 0.4); ctx.stroke();
    ctx.lineWidth = r * 0.16; ctx.strokeStyle = stitch ? '#a5b4c8' : e.col; ctx.beginPath(); ctx.moveTo(-r * 2.05 * L, tw * 0.55); ctx.lineTo(-r * 2.4 * L, tw * 0.35); ctx.stroke();
    ctx.lineCap = 'butt';
    // the body
    coat(r * 1.35 * L, r * 0.66 * W, 26, spiky, e.id * 7, t, e, rim);
    if (stitch) {                                         // STITCHES in the wolf's shape: two furs sewn down the middle
      ctx.save(); fur(r * 1.35 * L, r * 0.66 * W, 26, spiky, e.id * 7, t, 0.025); ctx.clip();
      ctx.fillStyle = 'rgba(148,163,184,0.75)'; ctx.fillRect(-r * 2, 0, r * 4, r * 2); ctx.restore();
      crossStitches(-r * 1.2 * L, r * 0.9 * L, 0, 7, '#f0abfc', 1.1);
    } else {                                              // the blue down its flanks
      ctx.strokeStyle = rage ? '#f87171' : e.col; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round'; ctx.beginPath();
      for (const s of [-1, 1]) for (const k of [-0.75, 0.25]) { ctx.moveTo(k * r * L, s * r * 0.6 * W); ctx.quadraticCurveTo((k - 0.25) * r * L, s * r * 0.4 * W, (k - 0.1) * r * L, s * r * 0.18 * W); }
      ctx.stroke(); ctx.lineCap = 'butt';
    }
    if (st === 3) {                                       // sliding past, open: snow sprayed out behind
      for (let i = 0; i < 8; i++) { const k = (t * 2 + Hh(e.id + i)) % 1; ctx.fillStyle = `rgba(226,240,255,${0.7 * (1 - k)})`; ctx.fillRect(-r * (1.4 + k * 2), (Hh(e.id * 3 + i) - 0.5) * r * 1.6, 2, 2); }
    }
    // the head: a wedge with a snout, ears up (back when it is low)
    ctx.save(); ctx.translate(r * 1.2 * L, 0); ctx.scale(1.15, 1.15);
    const earBack = st === 1 || st === 4 ? 0.55 : 0;
    for (const s of [-1, 1]) {
      ctx.fillStyle = stitch && s > 0 ? '#94a3b8' : FUR; ctx.beginPath();
      ctx.moveTo(-r * 0.15, s * r * 0.3); ctx.lineTo(-r * (0.55 + earBack), s * r * (0.7 - earBack * 0.3)); ctx.lineTo(-r * 0.45, s * r * 0.1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w * 0.8; ctx.stroke();
    }
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : FUR; ctx.beginPath();
    ctx.moveTo(-r * 0.25, -r * 0.45); ctx.quadraticCurveTo(r * 0.35, -r * 0.42, r * 0.75, -r * 0.12 - jaw * r * 0.12);
    ctx.lineTo(r * 0.75, r * 0.12 + jaw * r * 0.12); ctx.quadraticCurveTo(r * 0.35, r * 0.42, -r * 0.25, r * 0.45); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w; ctx.stroke();
    if (stitch) { ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(148,163,184,0.75)'; ctx.fillRect(-r, 0, r * 2, r); ctx.restore(); }
    if (jaw) {                                            // jaws open, fangs
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(r * 0.78, -r * 0.2); ctx.lineTo(r * 0.3, 0); ctx.lineTo(r * 0.78, r * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(r * 0.7, s * r * 0.17); ctx.lineTo(r * 0.6, s * r * 0.06); ctx.lineTo(r * 0.55, s * r * 0.15); ctx.fill(); }
    }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(r * 0.78, 0, r * 0.09, 0, TAUx); ctx.fill();   // the nose
    if (stitch) {                                         // one wolf's eye, one button
      glowEyesOne(r * 0.2, -r * 0.22, r * 0.11, '#38bdf8');
      ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.arc(r * 0.2, r * 0.22, r * 0.14, 0, TAUx); ctx.fill();
      ctx.fillStyle = INK; ctx.fillRect(r * 0.15, r * 0.18, 1.2, 1.2); ctx.fillRect(r * 0.22, r * 0.24, 1.2, 1.2);
    } else glowEyes(r * 0.2, r * 0.22, r * 0.11, rage ? '#f87171' : '#38bdf8');
    ctx.restore();
  }
  function glowEyesOne(x, y, r, col) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(x, y, r * 4, col, 0.55); ctx.restore();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.7, -0.35, 0, TAUx); ctx.fill();
  }

  function crawler(e, r, t, rim) {
    const w = e.wob != null ? e.wob : t * 9;
    ctx.strokeStyle = e.col; ctx.lineWidth = Math.max(1.2, r * 0.11); ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {             // six legs, jointed, skittering
      const x = (i - 1) * r * 0.55, k = Math.sin(w * 1.6 + i * 2.1 + (s > 0 ? 0 : Math.PI)) * r * 0.3;
      const kx = x + k * 0.6, ky = s * r * 1.1;
      ctx.moveTo(x, s * r * 0.5); ctx.lineTo(kx, ky); ctx.lineTo(kx + k * 0.5 + (i - 1) * r * 0.2, s * r * 1.55);
    }
    ctx.stroke(); ctx.lineCap = 'butt';
    if (e.fsCalls) {                                       // calling: rings of cold going out
      for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; ctx.strokeStyle = rgba(e.col, 0.6 * (1 - k)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r * (1.3 + k * 2.5), 0, TAUx); ctx.stroke(); }
    }
    coat(r * 1.2, r * 0.8, 22, 0.15, e.id * 7, t, e, rim);
    for (let i = 0; i < 4; i++) {                          // frost shards along its back, pointing back
      const x = r * 0.35 - i * r * 0.32;
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.moveTo(x, -r * 0.1); ctx.lineTo(x - r * 0.42, 0); ctx.lineTo(x, r * 0.1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(e.col, 0.85); ctx.lineWidth = 0.8; ctx.stroke();
    }
    // four eyes, two big and two small, and the mandibles
    glowEyes(r * 0.72, r * 0.2, r * 0.11, '#7dd3fc');
    for (const s of [-1, 1]) { ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(r * 0.55, s * r * 0.42, r * 0.07, 0, TAUx); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath();
    const m = e.fsCalls ? 0.25 : Math.sin(t * 6) * 0.1;
    for (const s of [-1, 1]) { ctx.moveTo(r * 0.95, s * r * 0.12); ctx.quadraticCurveTo(r * 1.25, s * r * (0.2 + m), r * 1.15, s * r * (0.02 + m * 0.5)); }
    ctx.stroke();
  }

  function brute(e, r, t, rim) {
    const st = e.state || 0;
    const lean = st === 1 ? -0.18 : st === 2 ? 0.16 : 0;
    const step = st === 2 ? Math.sin(t * 9) : Math.sin(t * 3);
    if (st === 2) {                                         // charging: snow thrown up behind, a streak of speed
      for (let i = 0; i < 6; i++) { const y = (Hh(e.id + i * 3) - 0.5) * r * 1.6, k = (t * 3 + Hh(e.id + i)) % 1;
        ctx.strokeStyle = `rgba(226,240,255,${0.5 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * (1.1 + k), y); ctx.lineTo(-r * (1.9 + k * 1.5), y); ctx.stroke(); }
    }
    ctx.save(); ctx.translate(lean * r, 0);
    for (const s of [-1, 1]) {                              // the arms and the fists, knuckles in the snow
      const fx = r * (0.85 + (st === 1 ? 0.25 : st === 2 ? 0.15 * s * step : 0.08 * s * step)), fy = s * r * 0.95;
      if (st === 1) { const k = (t * 2) % 1; ctx.strokeStyle = `rgba(226,240,255,${0.6 * (1 - k)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(fx, fy, r * (0.35 + k * 0.5), 0, TAUx); ctx.stroke(); }
      ctx.fillStyle = FUR2; ctx.beginPath(); ctx.ellipse(r * 0.35, s * r * 0.85, r * 0.55, r * 0.28, s * 0.4, 0, TAUx); ctx.fill();
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : FUR; ctx.beginPath(); ctx.arc(fx, fy, r * 0.36, 0, TAUx); ctx.fill();
      ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w; ctx.stroke();
      ctx.strokeStyle = rgba(SHADE, 0.9); ctx.lineWidth = 1.2; ctx.beginPath();
      for (let k = -1; k <= 1; k++) { ctx.moveTo(fx + r * 0.18, fy + k * r * 0.12); ctx.lineTo(fx + r * 0.32, fy + k * r * 0.12); }
      ctx.stroke();
    }
    coat(r * 0.95, r * 1.15, 28, 0.14, e.id * 7, t, e, rim);
    // the blue mantle over its shoulders and back
    ctx.save(); fur(r * 0.95, r * 1.15, 28, 0.14, e.id * 7, t, 0.025); ctx.clip();
    ctx.fillStyle = e.flash > 0 ? 'rgba(255,255,255,0)' : rgba('#1d4ed8', 0.82);
    ctx.beginPath(); ctx.ellipse(-r * 0.55, 0, r * 0.9, r * 1.35, 0, 0, TAUx); ctx.fill();
    ctx.strokeStyle = rgba('#93c5fd', 0.9); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(-r * 0.55, 0, r * 0.9, r * 1.35, 0, -1.3, 1.3); ctx.stroke();
    ctx.restore();
    // a small head set low in front, a heavy brow, eyes under it
    ctx.fillStyle = FUR; ctx.beginPath(); ctx.arc(r * 0.62, 0, r * 0.34, 0, TAUx); ctx.fill();
    ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w * 0.9; ctx.stroke();
    ctx.fillStyle = rgba(SHADE, 0.9); ctx.beginPath(); ctx.ellipse(r * 0.7, 0, r * 0.1, r * 0.3, 0, 0, TAUx); ctx.fill();
    if (st === 1) glowEyes(r * 0.82, r * 0.13, r * 0.07, '#7dd3fc'); else eyes(r * 0.82, r * 0.13, r * 0.065, INK, false);
    if (st === 1) {                                           // its breath in the cold
      for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; ctx.fillStyle = `rgba(226,240,255,${0.35 * (1 - k)})`; ctx.beginPath(); ctx.arc(r * (1.05 + k * 0.8), (i - 1) * r * 0.15, r * (0.1 + k * 0.25), 0, TAUx); ctx.fill(); }
    }
    ctx.restore();
  }

  function stalker(e, r, t, rim) {
    const st = e.state || 0, arm = e.fsArm || 0, reel = st === 3;
    // the long arms, out in front; the hand is where to shoot while it reaches
    for (const s of [-1, 1]) {
      const flail = reel ? Math.sin(t * 10 + s) * 0.9 : 0;
      const len = r * (1.0 + arm * 4.2), a = s * (0.55 - arm * 0.45) + flail;
      const ex = Math.cos(a) * len + r * 0.2, ey = s * r * 0.45 + Math.sin(a) * len * 0.35;
      ctx.strokeStyle = rgba(SHADE, 0.95); ctx.lineWidth = r * 0.26; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r * 0.1, s * r * 0.45); ctx.quadraticCurveTo(ex * 0.55, ey + s * r * 0.4, ex, ey); ctx.stroke();
      ctx.strokeStyle = FUR; ctx.lineWidth = r * 0.16; ctx.stroke();
      ctx.lineCap = 'butt';
      if (arm > 0.2 && !reel) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(ex, ey, r * 0.9, '#bae6fd', 0.35 + arm * 0.3); ctx.restore(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath();                 // three long fingers
      for (let k = -1; k <= 1; k++) { const fa = a + k * 0.35; ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(fa) * r * 0.45, ey + Math.sin(fa) * r * 0.45); }
      ctx.stroke();
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : FUR; ctx.beginPath(); ctx.arc(ex, ey, r * 0.16, 0, TAUx); ctx.fill();
    }
    ctx.save(); if (reel) ctx.rotate(Math.sin(t * 7) * 0.25);
    coat(r * 0.8, r * 0.7, 22, 0.16, e.id * 7, t, e, rim);
    ctx.fillStyle = FUR; ctx.beginPath(); ctx.arc(r * 0.55, 0, r * 0.34, 0, TAUx); ctx.fill();      // a hunched head
    ctx.strokeStyle = rim.c; ctx.lineWidth = rim.w * 0.9; ctx.stroke();
    if (reel) { eyes(r * 0.7, r * 0.13, r * 0.07, INK, false, 0.3); dizzy(r * 0.8, t); }
    else glowEyes(r * 0.7, r * 0.13, r * 0.07, '#e0f2fe');
    if (e.fsPartridge) {                                 // day one's: a partridge riding on its back
      ctx.save(); ctx.translate(-r * 0.2, 0);
      ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.ellipse(-r * 0.12, 0, r * 0.3, r * 0.2, 0, 0, TAUx); ctx.fill();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.22, r * 0.17, 0, 0, TAUx); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(r * 0.18, 0, r * 0.1, 0, TAUx); ctx.fill();
      ctx.fillStyle = INK; ctx.fillRect(r * 0.22, -1, 1.4, 1.4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 0.7, '#fbbf24', 0.35); ctx.restore();
      ctx.restore();
    }
    ctx.restore();
  }

  const DRAW = { puff, leaper, prowler, crawler, mauler: brute, stalker };
  const SIZE = { puff: [1.1, 1.0], leaper: [1.4, 0.95], prowler: [1.9, 0.9], crawler: [1.4, 1.0], mauler: [1.2, 1.25], stalker: [1.1, 0.9] };

  window.fsArtBody = function (e, ea) {
    const draw = DRAW[e.type];
    if (!draw) return false;
    const r = e.r, z = e.fsZ || 0, t = uiTime + (e.id || 0) * 0.37;
    const rim = e.flash > 0 ? { c: '#ffffff', w: 1.6 } : e.elite ? { c: '#fbbf24', w: 2.2 } : { c: e.col, w: Math.max(1.2, r * 0.1) };
    const hop = e.type === 'puff' && !e.fsNest && !e.fsCling ? (e.fsHop || 0) * r * 0.9 : 0;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = ea * (e.fsCling ? 0.92 : 1);
    const [sxk, syk] = SIZE[e.type];
    ctx.save(); ctx.rotate(e.ang || 0); shadow(r * sxk, r * syk * 0.75, z + hop * 2); ctx.restore();
    if (z > 0 || hop > 0) ctx.translate(0, -(z + hop));
    if (e.elite && !(e.flash > 0)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 2.2, '#fbbf24', 0.22); ctx.restore(); }
    ctx.rotate(e.ang || 0);
    draw(e, r, t, rim);
    ctx.restore();
    // its health, as the game shows every body's
    if (e.hp < e.maxHp && !e.fsCling) {
      const w = Math.max(18, e.r * 1.6), u = clamp(e.hp / e.maxHp, 0, 1);
      ctx.save();
      ctx.globalAlpha = ea * 0.85;
      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.fillRect(e.x - w / 2, e.y - e.r - 12 - z, w, 3);
      ctx.fillStyle = e.elite ? '#fbbf24' : '#e0f2fe'; ctx.fillRect(e.x - w / 2, e.y - e.r - 12 - z, w * u, 3);
      ctx.restore();
    }
    return true;
  };
})();

/* ---------------- fs-room.js ---------------- */
/* THE FIRST SNOW: the room (batch 3 of the art drop). The snow on the floor,
   THE TWELVE DAYS' pear tree, the lights strung along the walls, and the snow
   falling over the screen. The floor stays a mid blue so the white Legion
   reads on it; the light in this room is the lights' and the pears'. */
(function () {
  const TAUx = Math.PI * 2;
  const Hr = i => hlHash(i);
  let FLOOR = null, FLOOR_K = '';

  // ------------------------------------------------------------------ the floor
  function bakeFloor(W0, H0) {
    const k = 0.5, c = document.createElement('canvas');
    c.width = Math.ceil(W0 * k); c.height = Math.ceil(H0 * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    // a thin cold wash over the room, so THE GRID shows faintly through
    g.fillStyle = 'rgba(52,92,140,0.40)'; g.fillRect(0, 0, W0, H0);
    // drifts: soft, lit along their tops, shadowed underneath
    for (let i = 0; i < 90; i++) {
      const x = Hr(i * 3 + 1) * W0, y = Hr(i * 3 + 2) * H0, rx = 80 + Hr(i * 5 + 7) * 260, ry = rx * (0.1 + Hr(i + 31) * 0.1), a = -0.18 + (Hr(i + 51) - 0.5) * 0.25;
      g.save(); g.translate(x, y); g.rotate(a);
      const gr = g.createLinearGradient(0, -ry, 0, ry);
      gr.addColorStop(0, 'rgba(232,243,255,0.13)'); gr.addColorStop(0.5, 'rgba(186,214,242,0.06)'); gr.addColorStop(1, 'rgba(186,214,242,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAUx); g.fill();
      g.restore();
    }
    // wind ripples across the snow, all leaning one way
    g.strokeStyle = 'rgba(226,240,255,0.06)'; g.lineWidth = 2;
    for (let i = 0; i < 260; i++) {
      const x = Hr(i * 7 + 400) * W0, y = Hr(i * 7 + 401) * H0, L = 40 + Hr(i + 410) * 110;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.5, y - 8 - Hr(i + 420) * 10, x + L, y + 2); g.stroke();
    }
    // tracks: the Legion crossed here (paired paw prints)
    g.fillStyle = 'rgba(8,16,32,0.22)';
    for (let tr = 0; tr < 6; tr++) {
      let x = Hr(tr + 600) * W0, y = Hr(tr + 610) * H0, a = Hr(tr + 620) * TAUx;
      for (let s = 0; s < 34; s++) {
        a += (Hr(tr * 50 + s) - 0.5) * 0.4; x += Math.cos(a) * 26; y += Math.sin(a) * 26;
        const sd = s % 2 ? 1 : -1, px = x - Math.sin(a) * 7 * sd, py = y + Math.cos(a) * 7 * sd;
        g.beginPath(); g.ellipse(px, py, 4.5, 3.2, a, 0, TAUx); g.fill();
        for (let t = -1; t <= 1; t++) { g.beginPath(); g.arc(px + Math.cos(a + t * 0.6) * 6, py + Math.sin(a + t * 0.6) * 6, 1.4, 0, TAUx); g.fill(); }
      }
    }
    // the banks against the walls, deeper, with a lumpy edge and its shadow
    const bank = (x0, y0, x1, y1, nx, ny) => {
      const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / 34);
      g.beginPath(); g.moveTo(x0, y0);
      for (let i = 0; i <= n; i++) {
        const u = i / n, d = 46 + Hr(Math.round(x0 + y0) + i) * 30;
        g.lineTo(x0 + (x1 - x0) * u + nx * d, y0 + (y1 - y0) * u + ny * d);
      }
      g.lineTo(x1, y1); g.closePath();
      g.save(); g.shadowColor = 'rgba(2,6,23,0.55)'; g.shadowBlur = 18; g.shadowOffsetX = nx * 6; g.shadowOffsetY = ny * 6;
      const gr = g.createLinearGradient(x0, y0, x0 + nx * 80, y0 + ny * 80);
      gr.addColorStop(0, 'rgba(203,225,247,0.62)'); gr.addColorStop(1, 'rgba(140,180,224,0.38)');
      g.fillStyle = gr; g.fill(); g.restore();
    };
    bank(0, 0, W0, 0, 0, 1); bank(W0, H0, 0, H0, 0, -1); bank(0, H0, 0, 0, 1, 0); bank(W0, 0, W0, H0, -1, 0);
    return c;
  }
  window.fsArtFloor = function (t) {
    const W0 = arena.x1 - arena.x0, H0 = arena.y1 - arena.y0, key = W0 + 'x' + H0;
    if (FLOOR_K !== key) { FLOOR = bakeFloor(W0, H0); FLOOR_K = key; }
    ctx.drawImage(FLOOR, arena.x0, arena.y0, W0, H0);
    // glints: the snow catching the light, never in the same place twice running
    ctx.save();
    for (let i = 0; i < 140; i++) {
      const tw = Math.sin(t * (1.3 + Hr(i + 900) * 1.4) + i * 2.1);
      if (tw < 0.75) continue;
      const x = arena.x0 + Hr(i * 3 + 901) * W0, y = arena.y0 + Hr(i * 3 + 902) * H0, a = (tw - 0.75) * 4;
      ctx.fillStyle = `rgba(240,249,255,${a * 0.9})`;
      ctx.fillRect(x - 1, y - 1, 2, 2); ctx.fillRect(x - 3 * a, y - 0.4, 6 * a, 0.8); ctx.fillRect(x - 0.4, y - 3 * a, 0.8, 6 * a);
    }
    ctx.restore();
  };

  // ------------------------------------------------------------------ the pear tree (seen from above)
  let TREE = null;
  function growTree() {
    const limbs = [], pears = [], bulbs = [];
    const grow = (x, y, a, L, w, depth, seed) => {
      const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L;
      limbs.push([x, y, x1, y1, w, depth]);
      for (let i = 1; i < 5; i++) if (depth < 3) bulbs.push([x + (x1 - x) * i / 5, y + (y1 - y) * i / 5, bulbs.length]);
      if (depth >= 3) { if (Hr(seed) < 0.4) pears.push([x1, y1, Hr(seed + 1)]); return; }
      const n = depth === 0 ? 2 : 2 + (Hr(seed + 2) < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const da = (i - (n - 1) / 2) * (0.55 + Hr(seed + 3 + i) * 0.25);
        grow(x1, y1, a + da, L * (0.62 + Hr(seed + 9 + i) * 0.12), w * 0.62, depth + 1, seed * 7 + i * 13 + 5);
      }
    };
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAUx + Hr(i + 1300) * 0.4; grow(0, 0, a, 52 + Hr(i + 1310) * 22, 9, 0, i * 31 + 7); }
    TREE = { limbs, pears, bulbs };
  }
  window.fsArtTree = function (x, y, t) {
    if (!TREE) growTree();
    ctx.save();
    ctx.translate(x, y - 20);
    // its shadow, and the snow it has kept off the ground round its foot
    ctx.fillStyle = 'rgba(2,6,23,0.35)'; ctx.beginPath(); ctx.ellipse(10, 14, 150, 120, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = 'rgba(214,230,247,0.5)'; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAUx, rr = 44 * (1 + (i % 2 ? 0.12 : -0.04)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); }
    ctx.fill();
    // the limbs: bark below, snow along their tops
    ctx.lineCap = 'round';
    const sway = (d, a) => Math.sin(t * 0.8 + a) * d * 0.6;
    for (const [x0, y0, x1, y1, w, d] of TREE.limbs) {
      const s = sway(d, x1 * 0.01);
      ctx.strokeStyle = '#2f2016'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + s, y1 + s * 0.5); ctx.stroke();
    }
    for (const [x0, y0, x1, y1, w, d] of TREE.limbs) {
      const s = sway(d, x1 * 0.01);
      ctx.strokeStyle = 'rgba(241,245,249,0.85)'; ctx.lineWidth = Math.max(1, w * 0.42); ctx.beginPath(); ctx.moveTo(x0 - w * 0.2, y0 - w * 0.25); ctx.lineTo(x1 + s - w * 0.2, y1 + s * 0.5 - w * 0.25); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    // the trunk, from above: rings in the wood, a cap of snow
    ctx.fillStyle = '#3b2a1d'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAUx); ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,55,0.8)'; ctx.lineWidth = 1; for (const r of [4, 8, 11]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAUx); ctx.stroke(); }
    ctx.fillStyle = 'rgba(248,250,252,0.85)'; ctx.beginPath(); ctx.ellipse(-3, -3, 9, 7, -0.5, 0, TAUx); ctx.fill();
    // lights wound along the big limbs
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const bc = ['#fde68a', '#fca5a5', '#a5f3fc', '#fdba74'];
    for (const [bx, by, n] of TREE.bulbs) {
      const on = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3 + n * 1.7));
      drawGlow(bx, by, 12, bc[n % 4], 0.5 * on);
      ctx.fillStyle = rgba(bc[n % 4], 0.7 + on * 0.3); ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, TAUx); ctx.fill();
    }
    // and the pears, gold, glowing, swaying on their stalks
    for (const [px, py, k] of TREE.pears) {
      const sx = px + Math.sin(t * 1.2 + k * 9) * 2, sy = py + Math.cos(t * 1.1 + k * 7) * 1.5;
      drawGlow(sx, sy, 22, '#fbbf24', 0.38);
    }
    ctx.restore();
    for (const [px, py, k] of TREE.pears) {
      const sx = px + Math.sin(t * 1.2 + k * 9) * 2, sy = py + Math.cos(t * 1.1 + k * 7) * 1.5, a = Math.atan2(py, px);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a); ctx.scale(1.25, 1.25);
      const g = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, 7);
      g.addColorStop(0, '#fff7cc'); g.addColorStop(0.45, '#facc15'); g.addColorStop(1, '#b45309');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(1.5, 0, 6.5, 5, 0, 0, TAUx); ctx.fill();
      ctx.beginPath(); ctx.arc(-3.5, 0, 3.2, 0, TAUx); ctx.fill();
      ctx.strokeStyle = '#4a2f1b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-9, -1); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  // ------------------------------------------------------------------ lights strung along the walls
  window.fsArtLights = function (t) {
    const cols = ['#fde68a', '#f87171', '#86efac', '#7dd3fc'];
    const inset = 18, post = 240, sag = 26, step = 24;
    const edges = [[arena.x0, arena.y0, arena.x1, arena.y0, 0, 1], [arena.x1, arena.y0, arena.x1, arena.y1, -1, 0],
                   [arena.x1, arena.y1, arena.x0, arena.y1, 0, -1], [arena.x0, arena.y1, arena.x0, arena.y0, 1, 0]];
    let n = 0;
    ctx.save();
    for (const [x0, y0, x1, y1, nx, ny] of edges) {
      const L = Math.hypot(x1 - x0, y1 - y0), spans = Math.max(1, Math.round(L / post));
      for (let s = 0; s < spans; s++) {
        const ax = x0 + (x1 - x0) * s / spans + nx * inset, ay = y0 + (y1 - y0) * s / spans + ny * inset;
        const bx = x0 + (x1 - x0) * (s + 1) / spans + nx * inset, by = y0 + (y1 - y0) * (s + 1) / spans + ny * inset;
        const cx = (ax + bx) / 2 + nx * sag * 2, cy = (ay + by) / 2 + ny * sag * 2;
        // the wire, with snow lying on it
        ctx.strokeStyle = 'rgba(15,23,42,0.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx, cy, bx, by); ctx.stroke();
        ctx.strokeStyle = 'rgba(241,245,249,0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([7, 11]); ctx.beginPath(); ctx.moveTo(ax - nx, ay - ny); ctx.quadraticCurveTo(cx - nx, cy - ny, bx - nx, by - ny); ctx.stroke(); ctx.setLineDash([]);
        // the post it hangs from, capped with snow
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(ax, ay, 4.5, 0, TAUx); ctx.fill();
        ctx.fillStyle = 'rgba(241,245,249,0.9)'; ctx.beginPath(); ctx.arc(ax - 1, ay - 1, 3, 0, TAUx); ctx.fill();
        const segL = Math.hypot(bx - ax, by - ay), k = Math.max(2, Math.round(segL / step));
        for (let i = 1; i < k; i++, n++) {
          const u = i / k, px = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx, py = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by;
          const chase = 0.5 + 0.5 * Math.sin(t * 3 - n * 0.55), on = 0.35 + 0.65 * chase;
          const c = cols[n % 4];
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(px, py + 3, 15, c, 0.3 * on); ctx.restore();
          ctx.fillStyle = '#0f172a'; ctx.fillRect(px - 1.2, py - 1, 2.4, 2.4);            // the cap
          ctx.fillStyle = rgba(c, 0.55 + on * 0.45); ctx.beginPath(); ctx.ellipse(px, py + 3.2, 2.4, 3.4, 0, 0, TAUx); ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  // ------------------------------------------------------------------ snow falling over the screen, in depth
  const SN = { k: '', flakes: [], t: 0 };
  window.fsArtSnow = function (t, menu) {
    const key = W + 'x' + H + (menu ? 'm' : '');
    if (SN.k !== key) {
      SN.k = key; SN.flakes = [];
      const lay = [[menu ? 90 : 70, 0.5, 1.2, 18, 34, 0.35], [menu ? 55 : 40, 1.2, 2.2, 38, 64, 0.55], [menu ? 12 : 8, 3.5, 7, 90, 140, 0.22]];
      lay.forEach(([n, r0, r1, v0, v1, a], L) => { for (let i = 0; i < n; i++) SN.flakes.push({ L, x: Math.random() * W, y: Math.random() * H, r: r0 + Math.random() * (r1 - r0), v: v0 + Math.random() * (v1 - v0), w: Math.random() * TAUx, a }); });
    }
    const dt = clamp(t - SN.t, 0, 0.1); SN.t = t;
    const wind = Math.sin(t * 0.27) * 22 + Math.sin(t * 1.3) * 6;
    ctx.save();
    for (const f of SN.flakes) {
      const depth = [0.5, 1, 1.8][f.L];
      f.y += f.v * dt; f.x += (Math.sin(t * 0.8 + f.w) * 10 + wind) * dt * depth;
      if (f.y > H + 10) { f.y = -10; f.x = Math.random() * W; }
      if (f.x < -10) f.x = W + 10; else if (f.x > W + 10) f.x = -10;
      const al = (menu ? 1.15 : 1) * f.a;
      if (f.L === 2) {                                 // the near ones: big, soft, out of focus
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(240,249,255,${al})`); g.addColorStop(1, 'rgba(240,249,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAUx); ctx.fill();
      } else {
        ctx.globalAlpha = al; ctx.fillStyle = '#eef6ff';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAUx); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  };
})();

/* ---------------- fs-wolf.js ---------------- */
/* THE FIRST SNOW: WOLF IN STITCHES (batch 4 of the art drop).
   STITCHES is a dummy; the season's wolf is the prowler's pelt sewn onto it:
   the head as a hood over the nose (the dummy's own eyes look out of it, one
   eye and one blank button), the coat down its back in two furs sewn down the
   middle, the forepaws over the wing roots, the tail behind. The hull's
   outline never changes; the pelt sits on it.
     fsArtWolfSlot(x, y, on, s)  the wolf in a pilot row, nose up
     fsArtWolfHull()             the pelt, in STITCHES' hull space
     fsArtPresent(d)             the wolf's present on the floor
     fsArtPresentOpen(d)         a present opened: a one-shot call
   The opening is a one-shot hook, so it keeps its own short list and draws it
   once a frame from the art that runs every frame while the wolf flies: its
   hull (fsArtWolfHull), its shape (fsArtBody with e.stitch), and the lights
   of an event run (fsArtLights). Cosmetic only: it reads the game, never
   writes to it. Load after fs-horde.js and fs-room.js. */
(function () {
  const TAUx = Math.PI * 2;
  const Hh = i => hlHash(i);
  const FUR = '#f1f7ff', FUR2 = '#d6e6f7', SHADE = '#9cc0e6', GREY = '#aab6c8', GREY2 = '#8a98ad';
  const PINK = '#f0abfc', INK = '#0b1220', ICE = '#38bdf8';
  const SPLIT = 0.4;                                   // where the two furs meet, across the hull

  // ---------------------------------------------------------------- helpers
  let X = ctx;                                         // where the pelt draws: the screen, or the slot's own canvas
  // STITCHES' bullseye and eyes (staBull, staEyes), drawn to X
  function bull(x, y, s, col) {
    X.strokeStyle = col;
    X.lineWidth = 0.8 * s; X.beginPath(); X.arc(x, y, 4 * s, 0, TAUx); X.stroke();
    X.lineWidth = 0.6 * s; X.beginPath(); X.arc(x, y, 2 * s, 0, TAUx); X.stroke();
    X.fillStyle = col; X.beginPath(); X.arc(x, y, 0.85 * s, 0, TAUx); X.fill();
  }
  function dollEyes() {
    X.fillStyle = STA.eye;
    X.beginPath(); X.arc(10.7, -1.4, 1.9, 0, TAUx); X.fill();
    X.globalAlpha *= 0.9; X.beginPath(); X.arc(11.5, 3.1, 1.1, 0, TAUx); X.fill(); X.globalAlpha /= 0.9;
    X.fillStyle = STA.pupil; X.beginPath(); X.arc(11.25, -1.3, 0.6, 0, TAUx); X.fill();
  }
  function fur(cx, cy, rx, ry, n, jag, seed, t) {      // a tufted ellipse (as the horde's), at cx, cy
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAUx, k = 1 + Math.sin(a * 3 + t * 2 + seed) * 0.025 + (Hh(seed + i) - 0.5) * jag * 0.4;
      P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, a]);
    }
    X.beginPath(); X.moveTo(P[0][0], P[0][1]);
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], am = (p[2] + (i === n - 1 ? q[2] + TAUx : q[2])) / 2;
      const b = 1 + jag * (0.75 + 0.5 * Hh(seed * 3 + i));
      X.quadraticCurveTo(cx + Math.cos(am) * rx * b, cy + Math.sin(am) * ry * b, q[0], q[1]);
    }
    X.closePath();
  }
  // fill the current path in two furs: white above the seam, grey below; shade toward the back
  function twoFurs(path, x0, x1, y0, y1, flash) {
    path(); X.fillStyle = flash ? '#ffffff' : FUR; X.fill();
    X.save(); path(); X.clip();
    X.fillStyle = 'rgba(170,182,200,0.92)'; X.fillRect(x0, SPLIT, x1 - x0, y1 - SPLIT);
    const g = X.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(120,150,190,0.38)'); g.addColorStop(0.6, 'rgba(120,150,190,0)');
    X.fillStyle = g; X.fillRect(x0, y0, x1 - x0, y1 - y0);
    X.fillStyle = 'rgba(255,255,255,0.5)';
    X.beginPath(); X.ellipse(x0 + (x1 - x0) * 0.62, y0 + (y1 - y0) * 0.28, (x1 - x0) * 0.22, (y1 - y0) * 0.12, 0, 0, TAUx); X.fill();
    X.restore();
  }
  function cross(x0, x1, y, n, col, w, sz) {           // cross-stitches along a line
    X.strokeStyle = col; X.lineWidth = w; X.lineCap = 'round'; X.beginPath();
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; X.moveTo(x - sz, y - sz); X.lineTo(x + sz, y + sz); X.moveTo(x + sz, y - sz); X.lineTo(x - sz, y + sz); }
    X.stroke(); X.lineCap = 'butt';
  }
  function rim(w, a) { X.lineWidth = w; X.strokeStyle = rgba(ICE, a); X.lineJoin = 'round'; X.stroke(); }

  // ------------------------------------------------------------- the pelt
  /* hull space, nose +x. wag: the tail's speed (0 = still); perk 0..1: ears up;
     curl: the tail laid round the side (a sitting wolf, in the slot) */
  function pelt(t, wag, perk, curl, flash) {
    X.save();
    X.lineJoin = 'round';
    // the tail: a chain of tufts from the rump, white, its tip grey, sewn on with a band
    const sw = Math.sin(t * (wag || 0.001)) * (wag ? 0.45 : 0) + curl * 1.15;
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const k = i / 9, a = Math.PI + sw * k * k + Math.sin(t * 2.2 + k * 3) * 0.06;
      const L = 15.5 * k;
      pts.push([-11 + Math.cos(a) * L, 1 + Math.sin(a) * L, 3.7 * (1 - k * 0.5) * (1 + Math.sin(k * Math.PI) * 0.18)]);
    }
    X.fillStyle = 'rgba(2,6,23,0.22)';
    for (const [x, y, r] of pts) { X.beginPath(); X.arc(x + 0.8, y + 1.1, r, 0, TAUx); X.fill(); }
    pts.forEach(([x, y, r], i) => {
      X.fillStyle = flash ? '#ffffff' : i > 6 ? GREY : i % 2 ? FUR2 : FUR;
      X.beginPath(); X.arc(x, y, r, 0, TAUx); X.fill();
    });
    X.strokeStyle = rgba(ICE, 0.55); X.lineWidth = 0.6;
    for (let i = 1; i < pts.length; i += 2) { const [x, y, r] = pts[i]; X.beginPath(); X.arc(x, y, r, 0.6, 2.4); X.stroke(); }
    const tb = pts[1];
    cross(tb[0] - 1.2, tb[0] + 1.2, tb[1], 1, PINK, 0.55, 0.9);

    // the forepaws, over the wing roots: a leg out of the coat, a paw with three pads
    for (const [px, py, s] of [[1.2, -10.4, -1], [4.6, 9.6, 1]]) {
      const ax = px - 3.5, ay = py * 0.55;
      X.strokeStyle = s < 0 ? FUR2 : GREY2; X.lineWidth = 3.4; X.lineCap = 'round';
      X.beginPath(); X.moveTo(ax, ay); X.quadraticCurveTo(px - 1, py * 0.82, px, py); X.stroke(); X.lineCap = 'butt';
      X.fillStyle = s < 0 ? FUR : GREY; X.beginPath(); X.ellipse(px + 0.6, py + s * 0.4, 2.6, 2, s * 0.3, 0, TAUx); X.fill(); rim(0.5, 0.6);
      X.fillStyle = INK; X.globalAlpha *= 0.55;
      for (const k of [-1, 0, 1]) { X.beginPath(); X.arc(px + 2.3, py + s * 0.4 + k * 1.1, 0.45, 0, TAUx); X.fill(); }
      X.globalAlpha /= 0.55;
    }

    // the coat down its back, sewn down the middle
    const coat = () => fur(-3.6, 0.4, 9.2, 7.2, 22, 0.13, 41, t);
    twoFurs(coat, -14, 7, -8, 9, flash);
    coat(); rim(0.7, 0.55);
    X.save(); coat(); X.clip();                    // the prowler's blue down the white flank
    X.strokeStyle = rgba(ICE, 0.7); X.lineWidth = 0.9; X.lineCap = 'round'; X.beginPath();
    for (const k of [-8, -3.4]) { X.moveTo(k + 1.5, -6.6); X.quadraticCurveTo(k - 0.6, -4.8, k + 0.4, -2.8); }
    X.stroke(); X.restore();
    cross(-11, 2.5, SPLIT, 5, PINK, 0.6, 0.85);
    X.globalAlpha *= 0.75; bull(-5, 0.6, 0.85, STA.bull); X.globalAlpha /= 0.75;   // the dummy's target, a patch on the coat

    // the hood: the wolf's head over the nose, ears laid back off its crown, a long muzzle past the nose
    const earUp = 0.3 + perk * 0.7;
    const ears = () => {                               // standing off the crown, laid back and out; flatter when it is idle
      for (const s of [-1, 1]) {
        const tx = 3.2 + (1 - earUp) * 2.4, ty = s * (6.6 + earUp * 2.2);
        X.fillStyle = s < 0 ? FUR : GREY;
        X.beginPath(); X.moveTo(9.4, s * 0.9); X.quadraticCurveTo(6.2, s * 2.6, tx, ty); X.quadraticCurveTo(8.6, s * 5.8, 10.6, s * 4.6); X.closePath();
        X.fill(); X.lineWidth = 0.7; X.strokeStyle = 'rgba(11,18,32,0.55)'; X.stroke();
        X.fillStyle = 'rgba(96,140,196,0.9)'; X.beginPath();
        X.moveTo(9.2, s * 2); X.quadraticCurveTo(7, s * 3.2, tx + 1.3, ty - s * 0.6); X.quadraticCurveTo(8.6, s * 4.8, 9.9, s * 4); X.closePath(); X.fill();
      }
    };
    const head = () => fur(10, 0.5, 5.2, 5.8, 18, 0.16, 77, t);
    twoFurs(head, 4, 16, -6, 7, flash);
    head(); rim(0.65, 0.6);
    ears();
    const muzzle = () => { X.beginPath(); X.moveTo(12.2, -2.9); X.bezierCurveTo(16, -2.9, 19.6, -1.6, 21.6, -0.2); X.lineTo(21.6, 1.2); X.bezierCurveTo(19.6, 2.6, 16, 3.9, 12.2, 3.9); X.closePath(); };
    twoFurs(muzzle, 12, 22, -3, 4.5, flash);
    muzzle(); rim(0.6, 0.65);
    X.fillStyle = 'rgba(120,150,190,0.5)'; X.beginPath(); X.ellipse(13.6, 0.5, 1.4, 2.8, 0, 0, TAUx); X.fill();   // the stop, between the eyes and the muzzle
    X.fillStyle = INK; X.beginPath(); X.ellipse(21.4, 0.5, 1.15, 1.45, 0, 0, TAUx); X.fill();
    X.fillStyle = 'rgba(255,255,255,0.5)'; X.beginPath(); X.arc(21.1, -0.1, 0.4, 0, TAUx); X.fill();
    cross(15, 19.6, SPLIT, 2, PINK, 0.5, 0.7);
    // the dummy's eyes, looking out of the hood: a dark rim round each, the looking one lit with the wolf's blue
    X.strokeStyle = 'rgba(11,18,32,0.8)'; X.lineWidth = 0.9;
    X.beginPath(); X.arc(10.7, -1.4, 2.5, 0, TAUx); X.moveTo(12.85, 3.1); X.arc(11.5, 3.1, 1.35, 0, TAUx); X.stroke();
    dollEyes();
    if (X === ctx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(10.8, -1.4, 6, ICE, 0.3 + perk * 0.25); ctx.restore(); }
    // where the hood is sewn onto the dummy: a running stitch in its own faded thread
    X.strokeStyle = rgba(STA.seam, 0.9); X.lineWidth = 0.55; X.setLineDash([1.1, 1]);
    X.beginPath(); X.arc(10, 0.5, 6.1, 2.25, 4.05); X.stroke(); X.setLineDash([]);
    X.restore();
  }

  // ------------------------------------------------------- the openings
  const OPEN = [];
  let drawnAt = -1;
  const PAPER = {
    faithful: { top: '#1d5d91', side: '#10385c', dot: '#e0f2fe', bow: '#f0f9ff' },
    thaw: { top: '#3b1d16', side: '#22110c', dot: '#fb923c', bow: '#fdba74' },
    none: { top: '#17663a', side: '#0d3d22', dot: '#fecaca', bow: '#dcfce7' },
  };
  const paper = d => PAPER[d.side === 'faithful' || d.side === 'thaw' ? d.side : 'none'];

  function snowflake(x, y, r, a, col, w) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const c = Math.cos(i * Math.PI / 3), s = Math.sin(i * Math.PI / 3);
      ctx.moveTo(0, 0); ctx.lineTo(c * r, s * r);
      const bx = c * r * 0.55, by = s * r * 0.55, c2 = Math.cos(i * Math.PI / 3 + 0.7), s2 = Math.sin(i * Math.PI / 3 + 0.7), c3 = Math.cos(i * Math.PI / 3 - 0.7), s3 = Math.sin(i * Math.PI / 3 - 0.7);
      ctx.moveTo(bx, by); ctx.lineTo(bx + c2 * r * 0.3, by + s2 * r * 0.3);
      ctx.moveTo(bx, by); ctx.lineTo(bx + c3 * r * 0.3, by + s3 * r * 0.3);
    }
    ctx.stroke(); ctx.restore();
  }
  function heart(x, y, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.45);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    ctx.fill();
  }
  function coal(x, y, r, a, glow) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#1c1917'; ctx.beginPath();
    for (let i = 0; i < 7; i++) { const aa = i / 7 * TAUx, rr = r * (0.75 + Hh(i + 9) * 0.35); ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba('#fb923c', glow); ctx.lineWidth = r * 0.16; ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(0, r * 0.1); ctx.lineTo(r * 0.3, -r * 0.4); ctx.moveTo(0, r * 0.1); ctx.lineTo(r * 0.1, r * 0.55); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.35, r * 0.25, 0, TAUx); ctx.fill();
    ctx.restore();
  }
  // the box itself, open or shut, in the paper of its side (world space, at its centre)
  function box(d, pp, lid, open) {
    const W2 = 9, T = 6.5, F = 5.5;                    // half width, top's half depth, the front face
    // the front face, then the top (or the open mouth)
    ctx.fillStyle = pp.side; ctx.fillRect(-W2, T - 2, W2 * 2, F);
    if (open) {
      ctx.fillStyle = '#05070d'; ctx.fillRect(-W2 + 1.2, -T + 1.2, W2 * 2 - 2.4, T * 2 - 3.4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, W2 * 1.2); g.addColorStop(0, rgba(d.col, 0.9 * open)); g.addColorStop(1, rgba(d.col, 0));
      ctx.fillStyle = g; ctx.fillRect(-W2, -T, W2 * 2, T * 2); ctx.restore();
      ctx.strokeStyle = pp.top; ctx.lineWidth = 1.6; ctx.strokeRect(-W2 + 0.8, -T + 0.8, W2 * 2 - 1.6, T * 2 - 2.6);
    } else {
      ctx.fillStyle = pp.top; ctx.fillRect(-W2, -T, W2 * 2, T * 2 - 2);
      // the paper's print: snowflakes, embers, or berries
      ctx.save(); ctx.beginPath(); ctx.rect(-W2, -T, W2 * 2, T * 2 + F - 2); ctx.clip();
      for (let i = 0; i < 9; i++) {
        const x = -W2 + 2 + (i % 3) * 6.3 + (Math.floor(i / 3) % 2) * 3, y = -T + 2.2 + Math.floor(i / 3) * 5.2;
        if (d.side === 'faithful') snowflake(x, y, 1.5, i, rgba(pp.dot, 0.7), 0.4);
        else if (d.side === 'thaw') { ctx.fillStyle = rgba(pp.dot, 0.35 + 0.35 * Math.max(0, Math.sin(d.t * 1.3 + i * 1.7))); ctx.beginPath(); ctx.arc(x, y, 0.8, 0, TAUx); ctx.fill(); }
        else { ctx.fillStyle = rgba('#ef4444', 0.85); ctx.beginPath(); ctx.arc(x, y, 0.75, 0, TAUx); ctx.arc(x + 1.2, y + 0.5, 0.75, 0, TAUx); ctx.fill(); }
      }
      ctx.restore();
      // the ribbon both ways across the top, and down the front
      ctx.fillStyle = d.col;
      ctx.fillRect(-1.6, -T, 3.2, T * 2 - 2); ctx.fillRect(-W2, -1.9, W2 * 2, 3.2); ctx.fillRect(-1.6, T - 2, 3.2, F);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-1.6, -T, 1, T * 2 - 2 + F); ctx.fillRect(-W2, -1.9, W2 * 2, 0.8);
      // the top's lit edge
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-W2, -T, W2 * 2, 1);
    }
    ctx.strokeStyle = 'rgba(2,6,23,0.85)'; ctx.lineWidth = 0.8;
    ctx.strokeRect(-W2, -T, W2 * 2, T * 2 - 2 + F); ctx.beginPath(); ctx.moveTo(-W2, T - 2); ctx.lineTo(W2, T - 2); ctx.stroke();
    if (lid) {                                           // the bow on top, and the wolf's tag on its string
      const b = d.col;
      for (const s of [-1, 1]) {
        ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(s * 3.2, -2.2, 3.4, 2.1, s * 0.5, 0, TAUx); ctx.fill();
        ctx.strokeStyle = 'rgba(2,6,23,0.6)'; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.fillStyle = 'rgba(2,6,23,0.35)'; ctx.beginPath(); ctx.ellipse(s * 2.8, -2.1, 1.3, 0.8, s * 0.5, 0, TAUx); ctx.fill();
      }
      ctx.fillStyle = pp.bow; ctx.beginPath(); ctx.arc(0, -0.6, 1.5, 0, TAUx); ctx.fill();
      ctx.strokeStyle = rgba(STA.seam, 0.9); ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(1, -0.4); ctx.lineTo(5.5, 3.6); ctx.stroke();
      ctx.save(); ctx.translate(6.4, 5.2); ctx.rotate(0.35 + Math.sin(d.t * 0.9) * 0.12);
      ctx.fillStyle = STA.cloth; ctx.fillRect(-2.4, -1.8, 4.8, 3.6);
      ctx.strokeStyle = 'rgba(2,6,23,0.7)'; ctx.lineWidth = 0.4; ctx.strokeRect(-2.4, -1.8, 4.8, 3.6);
      ctx.fillStyle = '#475569';                       // a paw print on the tag
      ctx.beginPath(); ctx.arc(0, 0.5, 0.75, 0, TAUx); for (const k of [-1, 0, 1]) { ctx.moveTo(k * 0.9 + 0.35, -0.7 + Math.abs(k) * 0.3); ctx.arc(k * 0.9, -0.7 + Math.abs(k) * 0.3, 0.35, 0, TAUx); } ctx.fill();
      cross(-1.8, -1.8, -1.2, 0, PINK, 0.35, 0.45);
      ctx.restore();
    }
  }
  function drawOpenings() {
    if (drawnAt === uiTime) return;
    drawnAt = uiTime;
    for (let i = OPEN.length - 1; i >= 0; i--) {
      const o = OPEN[i], a = uiTime - o.t0;
      if (a < 0 || a > 1.15) { OPEN.splice(i, 1); continue; }
      const pp = paper(o), k = a / 1.15, fade = 1 - Math.max(0, (a - 0.6) / 0.55);
      ctx.save(); ctx.translate(o.x, o.y);
      // a column of its light, straight up out of the box
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const h = 70 * Math.min(1, a / 0.18), g = ctx.createLinearGradient(0, 0, 0, -h);
      g.addColorStop(0, rgba(o.col, 0.55 * fade)); g.addColorStop(1, rgba(o.col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.lineTo(12, -h); ctx.lineTo(-12, -h); ctx.closePath(); ctx.fill();
      drawGlow(0, -4, 34, o.col, 0.6 * fade);
      ctx.restore();
      // the box, open, sinking into the snow as it goes
      ctx.save(); ctx.globalAlpha *= fade; ctx.translate(0, k * 4); ctx.scale(1 - k * 0.25, 1 - k * 0.25);
      box(o, pp, false, 1 - k); ctx.restore();
      // the ribbon thrown off in two curls
      ctx.strokeStyle = rgba(o.col, fade); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        const ox = s * (6 + a * 46), oy = -6 - a * 38 + a * a * 70;
        ctx.beginPath(); ctx.moveTo(ox, oy);
        ctx.bezierCurveTo(ox + s * 6, oy - 7, ox + s * 11, oy + 3, ox + s * 6, oy + 6 + Math.sin(a * 14) * 2);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      // the lid, popped off and tumbling
      ctx.save(); ctx.globalAlpha *= fade;
      ctx.translate(o.lx * a * 40, -10 - a * 70 + a * a * 85); ctx.rotate(o.lx * a * 5);
      ctx.fillStyle = pp.top; ctx.fillRect(-10, -3, 20, 6);
      ctx.fillStyle = o.col; ctx.fillRect(-1.6, -3, 3.2, 6);
      ctx.strokeStyle = 'rgba(2,6,23,0.8)'; ctx.lineWidth = 0.7; ctx.strokeRect(-10, -3, 20, 6);
      for (const s of [-1, 1]) { ctx.fillStyle = o.col; ctx.beginPath(); ctx.ellipse(s * 3.2, -3.6, 3.2, 2, s * 0.5, 0, TAUx); ctx.fill(); }
      ctx.restore();
      // what was in it, rising: a frost flake, a lump of coal, or a heart
      const ry = -8 - 40 * (1 - Math.pow(1 - Math.min(1, a / 0.7), 3)), sc = Math.min(1, a / 0.2) * (1 + Math.max(0, a - 0.7) * 0.6);
      ctx.save(); ctx.globalAlpha *= fade;
      if (o.side === 'faithful') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, ry, 22 * sc, '#bae6fd', 0.7); ctx.restore();
        snowflake(0, ry, 10 * sc, a * 2.4, '#f0f9ff', 2);
        snowflake(0, ry, 10 * sc, a * 2.4, rgba('#38bdf8', 0.8), 0.8);
      } else if (o.side === 'thaw') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, ry, 22 * sc, '#fb923c', 0.7); ctx.restore();
        coal(0, ry, 7 * sc, a * 3, 0.6 + 0.4 * Math.sin(a * 20));
      } else {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, ry, 22 * sc, COL.hp, 0.7); ctx.restore();
        heart(0, ry, 7 * sc, COL.hp);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-2.6 * sc, ry - 2.6 * sc, 1.4 * sc, 0, TAUx); ctx.fill();
      }
      ctx.restore();
      // the first instant: a flash and a ring
      if (a < 0.2) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        drawGlow(0, -2, 26 + a * 120, '#ffffff', 0.9 * (1 - a / 0.2));
        ctx.strokeStyle = rgba(o.col, 1 - a / 0.2); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -2, 8 + a * 170, 0, TAUx); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- hooks
  let SLOT = null;                                     // the unchosen slot, drawn once
  window.fsArtWolfSlot = function (x, y, on, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (on) {
      ctx.globalCompositeOperation = 'lighter';
      drawGlow(0, 0, 44, FS_WOLF.col, 0.42);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = on ? 1 : 0.34;
    ctx.rotate(-Math.PI / 2);
    ctx.translate(2, 0);                                 // the hood reaches past the nose: centre the whole wolf
    staHull(STA.cloth, rgba(STA.cloth, on ? 0.16 : 0.08), false, on);
    if (on) pelt(uiTime, 7, 1, 1, false);
    else {
      const m = ctx.getTransform(), k = Math.max(1, Math.min(8, Math.round(Math.hypot(m.a, m.b) * 4) / 4));
      if (!SLOT || SLOT.k !== k) {
        SLOT = document.createElement('canvas'); SLOT.k = k;
        SLOT.width = Math.ceil(56 * k); SLOT.height = Math.ceil(40 * k);
        X = SLOT.getContext('2d'); X.scale(k, k); X.translate(30, 20);
        try { pelt(0, 0, 0, 1, false); } finally { X = ctx; }
      }
      ctx.globalAlpha = 0.5;
      ctx.drawImage(SLOT, -30, -20, 56, 40);
    }
    if (on) {                                            // breath in the cold, off the muzzle
      for (let i = 0; i < 3; i++) {
        const k = (uiTime * 0.7 + i / 3) % 1;
        ctx.fillStyle = `rgba(226,240,255,${0.35 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(23 + k * 9, 0.6 + Math.sin(k * 5 + i) * 2.5, 1.4 + k * 2.6, 0, TAUx); ctx.fill();
      }
    }
    ctx.restore();
  };

  window.fsArtWolfHull = function () {
    const sp = Math.hypot(P.vx || 0, P.vy || 0);
    pelt(uiTime, 3 + Math.min(9, sp / 40), Math.min(1, 0.45 + sp / 300), 0, (P.hurtFlash || 0) > 0.05);
    if (OPEN.length) {                                   // hull space -> world (ST_ART.hull: translate to P, rotate to P.ang)
      ctx.save(); ctx.rotate(-P.ang); ctx.translate(-P.x, -P.y); drawOpenings(); ctx.restore();
    }
  };

  window.fsArtPresent = function (d) {
    const pp = paper(d), life = d.life == null ? 99 : d.life;
    // now and then it jumps, as if something inside moved; in its last seconds, it blinks
    const ph = (d.t + 1.7) % 6.6, hop = ph < 1.3 ? Math.sin(ph / 1.3 * Math.PI) : 0;
    const z = hop * 4, wig = ph < 1.3 ? Math.sin(ph * 11) * 0.16 * hop : Math.sin(d.t * 0.7) * 0.04;
    const blink = life < 3 ? (Math.sin(life * 18) > -0.2 ? 1 : 0.3) : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(d.x, d.y);
    ctx.fillStyle = `rgba(2,6,23,${0.38 - hop * 0.12})`;
    ctx.beginPath(); ctx.ellipse(1.5, 9.6, 11 - hop * 2, 3.4 - hop * 0.8, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = 'rgba(226,240,255,0.5)';             // snow kicked up round its foot
    ctx.beginPath(); ctx.ellipse(-8, 9.5, 2.6, 1.2, 0, 0, TAUx); ctx.ellipse(8.5, 10, 2.2, 1, 0, 0, TAUx); ctx.fill();
    ctx.globalAlpha *= blink;
    ctx.translate(0, -z); ctx.rotate(wig);
    box(d, pp, true, 0);
    // a twinkle on its corner
    const tw = Math.max(0, Math.sin(d.t * 1.1));
    if (tw > 0.6) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const k = (tw - 0.6) / 0.4;
      ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-9, -9.5 - 3 * k); ctx.lineTo(-9, -9.5 + 3 * k); ctx.moveTo(-12 * 1, -9.5); ctx.lineTo(-6, -9.5); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  window.fsArtPresentOpen = function (d) {
    const pp = paper(d);
    OPEN.push({ x: d.x, y: d.y, side: d.side === 'faithful' || d.side === 'thaw' ? d.side : 'none', col: d.col, t0: uiTime, lx: Hh((d.x | 0) + (d.y | 0) * 7) < 0.5 ? -1 : 1, t: 0 });
    if (OPEN.length > 6) OPEN.shift();
    burst(d.x, d.y - 4, 12, pp.top, 220, 2.6, 0.55);   // the paper, torn
    burst(d.x, d.y - 4, 8, d.col, 260, 2.2, 0.6);
    if (d.side === 'faithful') burst(d.x, d.y - 8, 14, '#f0f9ff', 160, 1.8, 0.9, Math.PI * 0.9, -Math.PI / 2);
    else if (d.side === 'thaw') { burst(d.x, d.y - 8, 10, '#1c1917', 180, 2.4, 0.7); burst(d.x, d.y - 8, 14, '#fdba74', 240, 1.6, 0.6, Math.PI * 0.8, -Math.PI / 2); }
    else burst(d.x, d.y - 8, 12, COL.hp, 150, 2, 0.8, Math.PI * 0.8, -Math.PI / 2);
  };

  // the other places the openings are drawn from, once a frame: the wolf's shape, and an event run's lights
  const body0 = window.fsArtBody;
  window.fsArtBody = function (e, ea) {
    const r = body0 ? body0(e, ea) : true;
    if (OPEN.length && e && e.stitch && e.id === -2) drawOpenings();
    return r;
  };
  const lights0 = window.fsArtLights;
  window.fsArtLights = function (t) {
    if (lights0) lights0(t);
    if (OPEN.length) drawOpenings();
  };
})();

/* ---------------- fs-ui.js ---------------- */
/* THE FIRST SNOW: the event screen's pieces (batch 5 of the art drop).
     fsArtWayIn(r, title, key, sub, can, hover, t, s, which)  the doors into THE HAUL and THE TWELVE DAYS
     fsArtToggle(r, eventOn)                                   the switch: VOIDRUNNER's black hole | THE FIRST SNOW's tree
     fsArtCalendarDoor(x, r, hover, t)                         a door of the Christmas calendar
     fsArtQuestRow(q, r, t)                                    a quest on the quests screen
   Screen space (CSS px). The new menu's look: dark panels, thin rims, Chakra Petch heads, mono labels. */
(function () {
  const TAUx = Math.PI * 2, Hh = i => hlHash(i);
  const HEAD = "'Chakra Petch', Barlow, system-ui, sans-serif", FACE = "Barlow, 'Segoe UI', system-ui, sans-serif", MONO = "'JetBrains Mono', ui-monospace, monospace";
  const rr = (x, y, w, h, r) => { ctx.beginPath(); roundRect(x, y, w, h, r); };

  // ------------------------------------------------------------------ sigils
  function blackHole(x, y, s, col, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    ctx.save(); ctx.rotate(-0.35); ctx.lineWidth = 1.5; ctx.globalAlpha *= 0.7;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, Math.PI, TAUx); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#000'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, TAUx); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.rotate(-0.35); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI); ctx.stroke(); ctx.restore();
    ctx.restore();
  }
  function tree(x, y, s, col, a, lit) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, -2); ctx.lineTo(3, -2); ctx.lineTo(8.5, 5); ctx.lineTo(4.5, 5); ctx.lineTo(10, 12); ctx.lineTo(-10, 12);
    ctx.lineTo(-4.5, 5); ctx.lineTo(-8.5, 5); ctx.lineTo(-3, -2); ctx.lineTo(-6, -2); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1.5, 12); ctx.lineTo(-1.5, 15); ctx.lineTo(1.5, 15); ctx.lineTo(1.5, 12); ctx.stroke();
    ctx.fillStyle = '#fde68a'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const q = -Math.PI / 2 + k * Math.PI / 5, rd = k % 2 ? 1.3 : 3; ctx.lineTo(Math.cos(q) * rd, -12.5 + Math.sin(q) * rd); }
    ctx.fill();
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, -12.5, 9, '#fde68a', 0.5); ctx.restore(); }
    ctx.restore();
  }
  function present(x, y, s, body, ribbon) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = body; ctx.fillRect(-9, -6, 18, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-9, 4, 18, 4);
    ctx.fillStyle = ribbon; ctx.fillRect(-1.8, -6, 3.6, 14); ctx.fillRect(-9, -1, 18, 3.4);
    ctx.beginPath(); ctx.ellipse(-4, -8.5, 4.4, 2.6, -0.5, 0, TAUx); ctx.ellipse(4, -8.5, 4.4, 2.6, 0.5, 0, TAUx); ctx.fill();
    ctx.restore();
  }
  function pearTree(x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#3b2a1c'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -2); ctx.moveTo(0, 2); ctx.lineTo(-8, -6); ctx.moveTo(0, 0); ctx.lineTo(9, -7); ctx.moveTo(0, -2); ctx.lineTo(-1, -12); ctx.stroke();
    ctx.strokeStyle = 'rgba(241,247,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, -7); ctx.lineTo(-3, -3); ctx.moveTo(9, -8); ctx.lineTo(4, -4); ctx.stroke();
    for (const [px, py] of [[-8, -6], [9, -7], [-1, -12]]) {
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(px, py + 2, 2.6, 3.2, 0, 0, TAUx); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(px, py + 2, 7, '#fde68a', 0.35); ctx.restore();
    }
    // the partridge in it
    ctx.fillStyle = '#f1f7ff'; ctx.beginPath(); ctx.ellipse(3, -2, 4.2, 3.2, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(6.2, -4, 2, 0, TAUx); ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------- the doors in
  window.fsArtWayIn = function (r, title, key, sub, can, hover, t, s, which) {
    const haul = which === 'haul', col = haul ? '#fde68a' : '#bae6fd', deep = haul ? '#2a1606' : '#061a2e';
    ctx.save();
    const lift = can && hover ? -3 : 0;
    ctx.translate(0, lift);
    if (can) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w, r.h) * 0.6, col, hover ? 0.22 : 0.1 + 0.05 * Math.sin(t * 2.4)); ctx.restore(); }
    // the panel: dark, a gradient of its own colour from the emblem's side
    const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
    g.addColorStop(0, can ? deep : 'rgba(15,23,42,0.85)'); g.addColorStop(0.55, can ? 'rgba(7,10,18,0.92)' : 'rgba(15,23,42,0.85)'); g.addColorStop(1, 'rgba(7,10,18,0.92)');
    rr(r.x, r.y, r.w, r.h, 6); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = can ? rgba(col, hover ? 0.95 : 0.5) : 'rgba(148,163,184,0.2)'; rr(r.x, r.y, r.w, r.h, 6); ctx.stroke();
    // snow along its top edge
    if (can) {
      ctx.fillStyle = 'rgba(241,247,255,0.85)';
      ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + 1);
      for (let i = 0; i <= 12; i++) { const x = r.x + 6 + (r.w - 12) * i / 12; ctx.lineTo(x, r.y - 1.5 - 2.5 * Hh(i + (haul ? 9 : 19))); }
      ctx.lineTo(r.x + r.w - 6, r.y + 1); ctx.closePath(); ctx.fill();
    }
    // the emblem
    const ex = r.x + r.h * 0.55, ey = r.y + r.h / 2, es = Math.min(r.h / 40, 1.6) * (s || 1);
    if (haul) {
      present(ex - 4 * es, ey + 4 * es, es * 0.75, can ? '#b91c1c' : '#334155', can ? '#fde68a' : '#475569');
      present(ex + 7 * es, ey - 3 * es, es * 0.6, can ? '#15803d' : '#334155', can ? '#fde68a' : '#475569');
    } else pearTree(ex, ey + 2 * es, es, can ? '#fda4af' : '#475569');
    // title, key, and the line under
    const tx = r.x + r.h * 1.1, tw = r.w - (tx - r.x) - 14;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.letterSpacing = '0.08em';
    fitFont(title, tw, '700', Math.round(16 * (s || 1)), HEAD, 9);
    ctx.fillStyle = can ? '#f8fafc' : '#475569';
    ctx.fillText(title, tx, r.y + r.h * 0.5);
    if (key) {
      const kw = ctx.measureText(title).width;
      ctx.font = '700 ' + Math.round(9 * (s || 1)) + 'px ' + MONO; ctx.letterSpacing = '0';
      ctx.fillStyle = can ? rgba(col, 0.8) : '#334155';
      ctx.fillText(key, tx + kw + 8, r.y + r.h * 0.5);
    }
    ctx.letterSpacing = '0.14em';
    fitFont(sub, tw, '700', Math.round(8.5 * (s || 1) + 0.5), MONO, 7);
    ctx.fillStyle = can ? rgba(col, 0.85) : '#475569';
    ctx.fillText(sub, tx, r.y + r.h * 0.5 + Math.round(15 * (s || 1)));
    if (!can) {                                // a lock
      const lx = r.x + r.w - 20, ly = r.y + r.h / 2;
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(lx, ly - 3, 4, Math.PI, 0); ctx.stroke(); rr(lx - 6, ly - 3, 12, 9, 2); ctx.stroke();
    }
    ctx.restore();
  };

  // ------------------------------------------------------------- the switch
  window.fsArtToggle = function (r, eventOn) {
    const t = uiTime;
    ctx.save();
    rr(r.x, r.y, r.w, r.h, 5); ctx.fillStyle = 'rgba(5,7,12,0.8)'; ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.32)'; ctx.lineWidth = 1; rr(r.x, r.y, r.w, r.h, 5); ctx.stroke();
    const half = r.w / 2, sc = Math.min(1.2, r.h / 30);
    for (const side of [0, 1]) {
      const on = side === (eventOn ? 1 : 0), x0 = r.x + side * half, c = side ? '#bae6fd' : '#67e8f9', col = on ? c : '#64748b';
      if (on) {
        ctx.fillStyle = rgba(c, 0.12); ctx.fillRect(x0 + 1, r.y + 1, half - 2, r.h - 2);
        ctx.fillStyle = c; ctx.fillRect(x0 + 6, r.y + r.h - 3, half - 12, 2);
      }
      const label = side ? 'THE FIRST SNOW' : 'VOIDRUNNER';
      ctx.font = '700 ' + Math.round(10 * sc + 1) + 'px ' + HEAD; ctx.letterSpacing = '0.14em';
      const lw = ctx.measureText(label).width, gap = 8, sw = 24 * sc * 0.8, total = lw + gap + sw;
      const cx = x0 + half / 2;
      ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      if (side === 0) { ctx.fillText(label, cx - total / 2, r.y + r.h / 2 + 1); blackHole(cx + total / 2 - sw / 2, r.y + r.h / 2, sc * 0.62, col, 1); }
      else { tree(cx - total / 2 + sw / 2, r.y + r.h / 2, sc * 0.62, col, 1, on); ctx.fillText(label, cx - total / 2 + sw + gap, r.y + r.h / 2 + 1); }
    }
    ctx.fillStyle = 'rgba(148,163,184,0.4)'; ctx.fillRect(r.x + half - 0.5, r.y + 6, 1, r.h - 12);
    if (!eventOn) {                            // the event side calls, softly
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      drawGlow(r.x + half * 1.5, r.y + r.h / 2, half * 0.5, '#bae6fd', 0.08 + 0.06 * Math.sin(t * 3)); ctx.restore();
    }
    ctx.restore();
    return true;
  };

  // ------------------------------------------------------- a calendar door
  window.fsArtCalendarDoor = function (x, r, hover, t) {
    const star = x.star, col = star ? '#fde68a' : '#bae6fd';
    ctx.save();
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (x.claimed) {
      // open: the door swung back on the left, and the niche empty but for straw-gold light
      rr(r.x, r.y, r.w, r.h, 5); ctx.fillStyle = '#04060c'; ctx.fill();
      ctx.save(); rr(r.x, r.y, r.w, r.h, 5); ctx.clip();
      const gi = ctx.createRadialGradient(cx, cy + r.h * 0.2, 2, cx, cy + r.h * 0.2, r.w * 0.7);
      gi.addColorStop(0, rgba(col, 0.16)); gi.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gi; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      ctx.fillStyle = 'rgba(30,41,59,0.95)';     // the door, seen edge-on, open
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w * 0.22, r.y + r.h * 0.08); ctx.lineTo(r.x + r.w * 0.22, r.y + r.h * 0.92); ctx.lineTo(r.x, r.y + r.h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(col, 0.25); ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = rgba(col, 0.22); rr(r.x, r.y, r.w, r.h, 5); ctx.stroke();
    } else {
      const ready = x.ready;
      // the door: frosted panel, its number, snow on its lintel, a star for CELEBRATION
      const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      if (ready) { g.addColorStop(0, star ? '#3a2a0b' : '#0b2a45'); g.addColorStop(1, star ? '#1d1404' : '#06182b'); }
      else { g.addColorStop(0, '#111a2b'); g.addColorStop(1, '#0a101c'); }
      if (ready) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(cx, cy, r.w * 0.9, col, (hover ? 0.4 : 0.22) + 0.1 * Math.sin(t * 3 + x.n)); ctx.restore(); }
      rr(r.x, r.y, r.w, r.h, 5); ctx.fillStyle = g; ctx.fill();
      ctx.save(); rr(r.x, r.y, r.w, r.h, 5); ctx.clip();
      ctx.strokeStyle = rgba('#e0f2fe', ready ? 0.12 : 0.07); ctx.lineWidth = 0.8;   // frost ferns on the panel
      for (let i = 0; i < 4; i++) {
        const fx = r.x + Hh(x.n * 7 + i) * r.w, fy = r.y + r.h * (0.45 + Hh(x.n * 11 + i) * 0.55), a = -Math.PI / 2 + (Hh(x.n + i) - 0.5) * 1.4, L = r.h * 0.35;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * L, fy + Math.sin(a) * L);
        for (let k = 1; k < 5; k++) { const px = fx + Math.cos(a) * L * k / 5, py = fy + Math.sin(a) * L * k / 5;
          for (const sd of [-1, 1]) { ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a + sd * 0.7) * L * 0.18, py + Math.sin(a + sd * 0.7) * L * 0.18); } }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = ready ? rgba(col, hover ? 1 : 0.8) : 'rgba(148,163,184,0.18)'; ctx.lineWidth = ready ? 1.6 : 1;
      rr(r.x, r.y, r.w, r.h, 5); ctx.stroke();
      if (ready) {                               // light at the seams: the door wants opening
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(col, 0.5 + 0.3 * Math.sin(t * 5 + x.n)); ctx.lineWidth = 1.2;
        rr(r.x + 3, r.y + 3, r.w - 6, r.h - 6, 3); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = 'rgba(241,247,255,0.9)';    // snow on the lintel
      ctx.beginPath(); ctx.moveTo(r.x + 2, r.y + 1);
      for (let i = 0; i <= 8; i++) ctx.lineTo(r.x + 2 + (r.w - 4) * i / 8, r.y - 1 - 3 * Hh(x.n * 13 + i));
      ctx.lineTo(r.x + r.w - 2, r.y + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = rgba(col, ready ? 0.9 : 0.35);  // the knob
      ctx.beginPath(); ctx.arc(r.x + r.w - 7, r.y + r.h * 0.72, Math.max(1.5, r.w * 0.035), 0, TAUx); ctx.fill();
    }
    // the day
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '700 ' + Math.round(r.h * 0.4) + 'px ' + HEAD; ctx.letterSpacing = '0';
    ctx.fillStyle = x.claimed ? '#334155' : x.ready ? '#f8fafc' : '#64748b';
    ctx.fillText(String(x.n), cx + (x.claimed ? r.w * 0.1 : 0), r.y + r.h * 0.6);
    if (star) {
      ctx.save(); ctx.translate(r.x + r.w - 9, r.y + 10);
      ctx.fillStyle = rgba('#fde68a', x.claimed ? 0.35 : 1); ctx.beginPath();
      for (let k = 0; k < 10; k++) { const q = -Math.PI / 2 + k * Math.PI / 5, rd = k % 2 ? 2.2 : 5; ctx.lineTo(Math.cos(q) * rd, Math.sin(q) * rd); }
      ctx.fill();
      if (!x.claimed) { ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, 10, '#fde68a', 0.4); }
      ctx.restore();
    }
    ctx.font = '700 ' + Math.max(7, Math.round(r.h * 0.11)) + 'px ' + MONO; ctx.letterSpacing = '0.12em';
    ctx.fillStyle = x.claimed ? '#334155' : col;
    ctx.fillText(x.claimed ? 'TAKEN' : x.ready ? 'OPEN' : '', cx + (x.claimed ? r.w * 0.1 : 0), r.y + r.h - 6);
    ctx.restore();
  };

  // ----------------------------------------------------------- a quest row
  const ICON = [
    [/PARTRIDGE/, 'bird'], [/TWO BY TWO|PROWLER/, 'paws'], [/SNOWBALL/, 'puff'], [/NIGHT/, 'moon'], [/WRAPPED|PRESENT/, 'gift'],
    [/SIDE/, 'flag'], [/LEAPING|LORDS/, 'ears'], [/.*/, 'star'],
  ];
  function glyph(kind, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'bird') { ctx.beginPath(); ctx.ellipse(-1, 2, 7, 5, 0, 0, TAUx); ctx.stroke(); ctx.beginPath(); ctx.arc(6, -3, 3, 0, TAUx); ctx.stroke(); ctx.beginPath(); ctx.moveTo(9, -3); ctx.lineTo(12, -2); ctx.stroke(); }
    else if (kind === 'paws') { for (const [px, py] of [[-4, 3], [4, -2]]) { ctx.beginPath(); ctx.arc(px, py + 2, 2.6, 0, TAUx); ctx.fill(); for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(px + k * 2.4, py - 1.6 - (k ? 0 : 0.8), 1.1, 0, TAUx); ctx.fill(); } } }
    else if (kind === 'puff') { ctx.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 9 * TAUx; ctx.lineTo(Math.cos(q) * (7 + (i % 2) * 1.6), Math.sin(q) * (7 + (i % 2) * 1.6)); } ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(-2.4, -1, 1, 0, TAUx); ctx.arc(2.4, -1, 1, 0, TAUx); ctx.fill(); }
    else if (kind === 'moon') { ctx.beginPath(); ctx.arc(0, 0, 7, 0.6, TAUx - 0.6); ctx.arc(3.5, 0, 5.4, TAUx - 1.0, 1.0, true); ctx.closePath(); ctx.stroke(); }
    else if (kind === 'gift') { ctx.strokeRect(-6.5, -3, 13, 10); ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, 7); ctx.moveTo(-6.5, 1.5); ctx.lineTo(6.5, 1.5); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-3, -5, 3, 1.8, -0.4, 0, TAUx); ctx.ellipse(3, -5, 3, 1.8, 0.4, 0, TAUx); ctx.stroke(); }
    else if (kind === 'flag') { ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-5, -8); ctx.lineTo(6, -5); ctx.lineTo(-5, -1); ctx.stroke(); }
    else if (kind === 'ears') { ctx.beginPath(); ctx.ellipse(0, 4, 6, 4.5, 0, 0, TAUx); ctx.stroke(); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 3, -4, 1.8, 5, sd * 0.25, 0, TAUx); ctx.stroke(); } }
    else { ctx.beginPath(); for (let k = 0; k < 10; k++) { const q = -Math.PI / 2 + k * Math.PI / 5, rd = k % 2 ? 3 : 7.5; ctx.lineTo(Math.cos(q) * rd, Math.sin(q) * rd); } ctx.closePath(); ctx.stroke(); }
    ctx.restore();
  }
  window.fsArtQuestRow = function (q, r, t) {
    const done = q.done, open = q.open, col = done ? '#86efac' : open ? '#fde68a' : '#475569';
    const u = q.target ? clamp(q.have / q.target, 0, 1) : 0;
    ctx.save();
    // the row: dark panel, its colour down the left edge
    rr(r.x, r.y, r.w, r.h, 6);
    ctx.fillStyle = done ? 'rgba(10,32,20,0.85)' : open ? 'rgba(8,12,22,0.88)' : 'rgba(10,14,24,0.6)'; ctx.fill();
    ctx.strokeStyle = rgba(col, open ? 0.32 : 0.14); ctx.lineWidth = 1; rr(r.x, r.y, r.w, r.h, 6); ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(r.x, r.y + 6, 3, r.h - 12);
    // the emblem
    const kind = (ICON.find(([re]) => re.test(q.n)) || [0, 'star'])[1], ix = r.x + 28, iy = r.y + r.h / 2;
    ctx.beginPath(); ctx.arc(ix, iy, Math.min(15, r.h * 0.34), 0, TAUx); ctx.fillStyle = rgba(col, open ? 0.12 : 0.06); ctx.fill();
    ctx.strokeStyle = rgba(col, open ? 0.6 : 0.25); ctx.lineWidth = 1; ctx.stroke();
    glyph(kind, ix, iy, Math.min(1.1, r.h / 40), open ? (done ? '#86efac' : '#f8fafc') : '#475569');
    // name and line, kept clear of the bar (smaller before they run into it)
    const tx = r.x + 54;
    const bw = Math.min(200, r.w * 0.27), bx = r.x + r.w - bw - 132, by = r.y + r.h / 2 - 4, tw = bx - tx - 16;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = '0.08em';
    fitFont(q.n, tw, '700', 13, HEAD, 9); ctx.fillStyle = open ? '#f8fafc' : '#64748b';
    ctx.fillText(q.n, tx, r.y + r.h * 0.44);
    ctx.letterSpacing = '0'; fitFont(q.d, tw, '500', 10.5, FACE, 8); ctx.fillStyle = open ? '#94a3b8' : '#475569';
    ctx.fillText(q.d, tx, r.y + r.h * 0.44 + 15);
    // the bar, with snow on it as it fills
    rr(bx, by, bw, 9, 4.5); ctx.fillStyle = 'rgba(2,6,23,0.85)'; ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.15)'; ctx.stroke();
    if (u > 0) {
      const fw = Math.max(9, bw * u);
      const g = ctx.createLinearGradient(bx, 0, bx + fw, 0); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, col);
      rr(bx, by, fw, 9, 4.5); ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = 'rgba(241,247,255,0.9)'; ctx.beginPath(); ctx.moveTo(bx + 3, by + 1);
      for (let i = 0; i <= 10; i++) ctx.lineTo(bx + 3 + (fw - 6) * i / 10, by - 0.5 - 1.6 * Hh(i + 31));
      ctx.lineTo(bx + fw - 3, by + 2); ctx.closePath(); ctx.fill();
      if (!done && open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(bx + fw, by + 4.5, 12, col, 0.35 + 0.15 * Math.sin(t * 4)); ctx.restore(); }
    }
    ctx.textAlign = 'center'; ctx.font = '700 10px ' + MONO; ctx.fillStyle = open ? '#e2e8f0' : '#475569';
    ctx.fillText(open ? q.have.toLocaleString() + ' / ' + q.target.toLocaleString() : 'OPENS ' + (typeof fsDayName === 'function' ? fsDayName(q.opens) : q.opens), bx + bw / 2, by - 5);
    // what it pays: a little CELEBRATION pack, or a stamp once given
    const px = r.x + r.w - 104, py = r.y + r.h / 2;
    if (done) {
      ctx.save(); ctx.translate(px + 44, py); ctx.rotate(-0.12);
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.6; rr(-40, -10, 80, 20, 3); ctx.stroke();
      ctx.font = '800 9.5px ' + MONO; ctx.fillStyle = '#86efac'; ctx.letterSpacing = '0.12em'; ctx.fillText('PACK GIVEN', 0, 3.5);
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(px + 10, py);
      const g = ctx.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#dbeafe'); g.addColorStop(1, '#93c5fd');
      ctx.fillStyle = open ? g : '#1e293b'; rr(-8, -12, 16, 24, 2); ctx.fill();
      ctx.fillStyle = open ? '#eab308' : '#334155'; ctx.fillRect(-8, -5, 16, 2.5); ctx.fillRect(-1.2, -12, 2.4, 24);
      ctx.restore();
      ctx.textAlign = 'left'; ctx.font = '700 9px ' + MONO; ctx.letterSpacing = '0.1em';
      ctx.fillStyle = open ? '#fde68a' : '#475569';
      ctx.fillText('CELEBRATION', px + 24, py - 1); ctx.fillText('PACK', px + 24, py + 10);
    }
    ctx.restore();
  };
})();

/* ---------------- fs-twelve.js ---------------- */
/* THE FIRST SNOW: THE TWELVE DAYS (batch 6 of the art drop).
     fsArtBoss(e, ea)   each of THE TWELVE, every state its fight sets; true = drawn
     fsArtEgg(e, ea)    a golden egg (THE GOOSE's) or a white one (THE HENS')
     fsArtHaz(h)        what a boss sets on the floor: its tell (filling), then its blow
     fsArtShot(b)       a round: feather, coo, milk, snowflake, note
     fsArtLake(t)       THE SWANS' floor, frozen over
   The Frost Legion's carol: white fur and feather, blue in the shadows, each one's own colour on its rim and
   in its eyes. World space; +x is a body's front. Load after fs-horde.js. */
(function () {
  const TAUx = Math.PI * 2, Hh = i => hlHash(i);
  const FUR = '#f1f7ff', FUR2 = '#dbe8f6', SHADE = '#9cc0e6', INK = '#0b1220', GOLD = '#fbbf24';

  // ---------------------------------------------------------------- helpers
  function fur(rx, ry, n, jag, seed, t, wob) {
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAUx, k = 1 + Math.sin(a * 3 + t * 2 + seed) * (wob || 0.025) + (Hh(seed + i) - 0.5) * jag * 0.4;
      P.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k, a]);
    }
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], am = (p[2] + (i === n - 1 ? q[2] + TAUx : q[2])) / 2, b = 1 + jag * (0.75 + 0.5 * Hh(seed * 3 + i));
      ctx.quadraticCurveTo(Math.cos(am) * rx * b, Math.sin(am) * ry * b, q[0], q[1]);
    }
    ctx.closePath();
  }
  function coat(rx, ry, n, jag, seed, t, col, flash, rimW) {
    fur(rx, ry, n, jag, seed, t);
    ctx.fillStyle = flash ? '#ffffff' : FUR; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = flash ? 'rgba(255,255,255,0)' : rgba(SHADE, 0.5);
    ctx.beginPath(); ctx.ellipse(-rx * 0.45, ry * 0.2, rx * 0.85, ry * 0.95, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(rx * 0.25, -ry * 0.38, rx * 0.45, ry * 0.28, 0, 0, TAUx); ctx.fill();
    ctx.restore();
    fur(rx, ry, n, jag, seed, t); ctx.lineWidth = rimW || 2; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function glowEye(x, y, r, col, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(x, y, r * 4.5, col, 0.5 * (a == null ? 1 : a)); ctx.restore();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.75, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.25, y - r * 0.15, r * 0.35, 0, TAUx); ctx.fill();
  }
  function shadow(x, y, rx, ry, z) {
    const k = 1 - Math.min(0.65, (z || 0) / 300);
    ctx.fillStyle = `rgba(2,6,23,${0.38 * k})`; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, rx * k, ry * k, 0, 0, TAUx); ctx.fill();
  }
  function stars(r, t, n) {
    for (let i = 0; i < (n || 3); i++) {
      const a = t * 4 + i * TAUx / (n || 3), x = Math.cos(a) * r * 0.9, y = Math.sin(a) * r * 0.42 - r * 0.25;
      ctx.fillStyle = '#fde68a'; ctx.beginPath();
      for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, rd = k % 2 ? 1.6 : 4; ctx.lineTo(x + Math.cos(q) * rd, y + Math.sin(q) * rd); }
      ctx.fill();
    }
  }
  function badge(x, y, text, col) {
    ctx.save(); ctx.font = "700 12px 'JetBrains Mono', monospace"; ctx.letterSpacing = '0.12em'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(5,7,12,0.82)'; ctx.beginPath(); roundRect(x - w / 2, y - 10, w, 20, 4); ctx.fill();
    ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1; ctx.beginPath(); roundRect(x - w / 2, y - 10, w, 20, 4); ctx.stroke();
    ctx.fillStyle = col; ctx.fillText(text, x, y + 1); ctx.restore();
  }
  // a feathered wing, from the shoulder out along +y (s = side): a clean blade, its feathers scalloped
  // along the trailing edge from the tip back to the root; spread opens it, sweep lays it back, flap beats it
  function wing(s, r, spread, flap, col, flash, sweep) {
    const span = r * (0.75 + spread * 1.45) * (1 + flap * 0.22), sw = sweep || 0;
    const sx = r * 0.28, sy = r * 0.42, rx = -r * 0.62, ry = r * 0.4;          // shoulder, root
    const tx = -r * (0.15 + sw * 1.1) - span * 0.18 * (1 - spread), ty = r * 0.42 + span * (1 - sw * 0.35);   // tip
    const n = 7;
    const edge = [];
    for (let i = 0; i <= n; i++) { const u = i / n; edge.push([tx + (rx - tx) * u - Math.sin(u * Math.PI) * r * 0.28, ty + (ry - ty) * u]); }
    const path = () => {
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(sx + r * 0.15, sy + span * 0.45, tx + r * 0.35, ty - r * 0.05, tx, ty);
      for (let i = 1; i <= n; i++) { const a = edge[i - 1], b = edge[i]; ctx.quadraticCurveTo((a[0] + b[0]) / 2 - r * 0.14, (a[1] + b[1]) / 2 + r * 0.04, b[0], b[1]); }
      ctx.closePath();
    };
    ctx.save(); ctx.scale(1, s);
    path(); ctx.fillStyle = flash ? '#ffffff' : FUR2; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = rgba(col, 0.28);                                            // its colour on the flight feathers
    ctx.beginPath(); ctx.moveTo(tx, ty); for (let i = 1; i <= n; i++) ctx.lineTo(edge[i][0], edge[i][1]);
    ctx.lineTo(rx + r * 0.25, ry + r * 0.15); ctx.lineTo(tx + r * 0.25, ty - span * 0.25); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(SHADE, 0.75); ctx.lineWidth = 1.1;                   // the feathers' quills
    for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(sx * 0.4 + rx * 0.6, sy + (ry - sy) * 0.5 + r * 0.05); ctx.lineTo(edge[i][0], edge[i][1]); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse((sx + tx) / 2 + r * 0.1, (sy + ty) / 2 - r * 0.05, r * 0.12, span * 0.3, -0.25, 0, TAUx); ctx.fill();
    ctx.restore();
    path(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }
  function tail(r, fan, col, flash) {
    const n = 7;
    ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.25);
    for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n - 0.5) * fan, x = -r * 0.8 + Math.cos(a) * r * 1.05, y = Math.sin(a) * r * 1.05; ctx.quadraticCurveTo(x + r * 0.1, y * 1.1, x, y); }
    ctx.lineTo(-r * 0.7, r * 0.25); ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : FUR2; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.stroke();
  }
  function head(r, x, col, beak, open, flash, eyeCol) {
    ctx.fillStyle = flash ? '#ffffff' : FUR; ctx.beginPath(); ctx.arc(x, 0, r, 0, TAUx); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = beak;
    ctx.beginPath(); ctx.moveTo(x + r * 0.75, -r * (0.3 + open * 0.3)); ctx.lineTo(x + r * 1.75, -open * r * 0.35); ctx.lineTo(x + r * 0.85, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + r * 0.75, r * (0.3 + open * 0.3)); ctx.lineTo(x + r * 1.6, open * r * 0.45); ctx.lineTo(x + r * 0.85, 0); ctx.closePath(); ctx.fill();
    if (open > 0.2) { ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(x + r * 0.9, 0); ctx.lineTo(x + r * 1.5, -open * r * 0.25); ctx.lineTo(x + r * 1.45, open * r * 0.3); ctx.closePath(); ctx.fill(); }
    for (const s of [-1, 1]) {
      if (eyeCol) glowEye(x + r * 0.35, s * r * 0.5, Math.max(2, r * 0.17), eyeCol, 0.8);
      else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + r * 0.35, s * r * 0.5, Math.max(1.6, r * 0.15), 0, TAUx); ctx.fill(); }
    }
  }
  function speed(r, n, col) {
    ctx.strokeStyle = rgba(col || '#e0f2fe', 0.5); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const y = (i / (n - 1) - 0.5) * r * 1.6; ctx.beginPath(); ctx.moveTo(-r * 1.3, y); ctx.lineTo(-r * (2 + Hh(i + 3) * 1.4), y); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // a bird of the Legion, top-down. o: spread 0..1, flap, sweep, fan, beak, open, crest, eye, body (sx, sy)
  function bird(e, t, o) {
    const r = e.r, col = o.col || e.col, flash = e.flash > 0.5;
    const flap = o.flap || 0;
    if (o.fan) tail(r, o.fan, col, flash);
    for (const s of [-1, 1]) wing(s, r, o.spread || 0, flap * (s > 0 ? 1 : 1), col, flash, o.sweep);
    coat(r * (o.sx || 1), r * (o.sy || 0.74), 22, 0.1, e.id * 7 + 3, t, col, flash, 2);
    if (o.speckle) {                               // its own colour, speckled down its back
      ctx.fillStyle = rgba(col, 0.75);
      for (let i = 0; i < 14; i++) { const a = Hh(e.id + i) * TAUx, d = Hh(e.id * 3 + i) * 0.7; ctx.beginPath(); ctx.arc(-r * 0.15 + Math.cos(a) * r * d * 0.8, Math.sin(a) * r * d * 0.55, 1.8 + Hh(i) * 1.4, 0, TAUx); ctx.fill(); }
    }
    if (o.crest) {
      ctx.fillStyle = o.crest; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(r * (0.55 - i * 0.16), -r * 0.02, r * 0.2, r * 0.08, -0.4 + i * 0.4, 0, TAUx); ctx.fill(); }
    }
    head(r * (o.hr || 0.42), r * (o.hx || 0.92), col, o.beak || '#fb923c', o.open || 0, flash, o.eye);
  }

  // ------------------------------------------------------------- THE TWELVE
  const ART = {
    // ONE: a great frost partridge in the pear tree; perches, circles high, dives, sticks in the snow
    fs_partridge(e, t) {
      const st = e.fsSt || 'perch', z = e.fsZ || 0, r = e.r;
      shadow(e.x, e.y, r * 1.2, r * 0.6, z);
      if (st === 'aim') {                          // its shadow below is the warning; it hangs, beating, high
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(e.x, e.y, r * 1.6, e.col, 0.12); ctx.restore();
      }
      ctx.save(); ctx.translate(e.x, e.y - z); ctx.rotate(e.ang || 0);
      const sc = 1 + Math.min(0.25, z / 500); ctx.scale(sc, sc);
      if (st === 'fly') { speed(r, 6, '#fecdd3'); bird(e, t, { spread: 0.1, sweep: 1, fan: 0.6, beak: '#fb923c', crest: '#fda4af', speckle: 1, sx: 1.2, sy: 0.6, eye: '#fda4af' }); }
      else if (st === 'ground') {
        ctx.fillStyle = 'rgba(241,247,255,0.9)';   // snow thrown up round it
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAUx + 0.3; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.1, r * 0.32, r * 0.18, a, 0, TAUx); ctx.fill(); }
        bird(e, t, { spread: 0.55, flap: 0.1, fan: 1.1, beak: '#fb923c', crest: '#fda4af', speckle: 1, sy: 0.82, open: 0.4 });
        stars(r, t, 3);
      } else {
        const beat = st === 'perch' ? 0 : Math.sin(t * (st === 'rise' ? 16 : 9));
        bird(e, t, { spread: st === 'perch' ? 0 : 0.9, flap: beat, fan: st === 'perch' ? 0.7 : 1.3, beak: '#fb923c', crest: '#fda4af', speckle: 1, eye: st === 'aim' ? '#fda4af' : null });
      }
      ctx.restore();
      if (st === 'ground') {                       // stuck: open, and the place to hit it
        ctx.save(); ctx.strokeStyle = rgba('#fde68a', 0.55 + 0.35 * Math.sin(t * 10)); ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.75, 0, TAUx); ctx.stroke(); ctx.restore();
      }
    },
    // TWO: doves, wheeling on a tether; one felled, the other mourns, then rages
    fs_doves(e, t) {
      const st = e.fsSt || 'wheel', r = e.r, rage = !!e.fsRage, mourn = (e.fsMourn || 0) > 0 && !rage;
      const col = rage ? '#f87171' : e.col;
      ctx.save(); shadow(e.x, e.y, r, r * 0.5, 30); ctx.translate(e.x, e.y); ctx.rotate(e.ang || 0);
      if (rage) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 2.4, '#f87171', 0.25 + 0.1 * Math.sin(t * 12)); ctx.restore(); }
      if (st === 'swoop') { speed(r, 5, rage ? '#fecaca' : '#e0e7ff'); bird(e, t, { col, spread: 0.15, sweep: 1, fan: 0.4, beak: '#fda4af', sx: 1.2, sy: 0.55, eye: col }); }
      else if (st === 'low') bird(e, t, { col, spread: 1.15, flap: -0.6, fan: 0.9, beak: '#fda4af', eye: col });
      else bird(e, t, { col, spread: mourn ? 0.35 : 1, flap: Math.sin(t * (rage ? 9 : 5)) * 0.5, fan: 0.8, beak: '#fda4af', hx: mourn ? 0.78 : 0.92, eye: rage ? col : null });
      if (rage) { ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const a = Math.PI * 0.6 + i / 6 * Math.PI * 0.8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.55); ctx.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.75); ctx.stroke(); } }
      ctx.restore();
      if (mourn) {                                // a tear of ice, falling
        const k = (t * 0.8) % 1; ctx.fillStyle = rgba('#bae6fd', 1 - k);
        ctx.beginPath(); ctx.ellipse(e.x + e.r * 0.4, e.y + e.r * 0.2 + k * 26, 3, 4.5, 0, 0, TAUx); ctx.fill();
      }
    },
    // THREE: three hens, three jobs: one shields, one charges, one lays
    fs_hens(e, t) {
      const r = e.r, role = e.fsRole, st = e.fsSt, others = fsFightBodies().filter(h => h !== e);
      const shielded = role !== 'shield' && others.some(h => h.fsRole === 'shield');
      ctx.save(); shadow(e.x, e.y, r * 1.1, r * 0.55, 0); ctx.translate(e.x, e.y);
      if (role === 'shield') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 2.4, '#a5f3fc', 0.3 + 0.12 * Math.sin(t * 6)); ctx.restore(); }
      ctx.rotate(e.ang || 0);
      if (st === 'go') speed(r, 5, '#fde68a');
      if (st === 'wind') { ctx.fillStyle = 'rgba(241,247,255,0.8)'; for (let i = 0; i < 6; i++) { const k = (t * 3 + i / 6) % 1; ctx.beginPath(); ctx.arc(-r * (1 + k * 1.2), (Hh(i) - 0.5) * r * 1.4, 3 * (1 - k) + 1, 0, TAUx); ctx.fill(); } }
      const sit = role === 'lay';
      bird(e, t, { spread: st === 'go' ? 0.25 : 0.05, sweep: st === 'go' ? 0.8 : 0, fan: 1.4, beak: '#f59e0b', sx: sit ? 1.08 : 1, sy: sit ? 0.88 : 0.76, hr: 0.4, hx: 0.85, eye: role === 'charge' ? '#f87171' : null });
      ctx.fillStyle = '#ef4444';                    // comb and wattle
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(r * (0.7 + i * 0.12), 0, r * 0.11, 0, TAUx); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(r * 1.18, r * 0.1, r * 0.07, r * 0.12, 0, 0, TAUx); ctx.fill();
      ctx.restore();
      if (shielded) {                               // under the shield's dome: a blow hardly lands
        ctx.save(); ctx.globalAlpha *= 0.85;
        const g = ctx.createRadialGradient(e.x - r * 0.4, e.y - r * 0.5, r * 0.2, e.x, e.y, r * 1.5);
        g.addColorStop(0, 'rgba(224,242,254,0.25)'); g.addColorStop(0.8, 'rgba(165,243,252,0.1)'); g.addColorStop(1, 'rgba(165,243,252,0.35)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.5, 0, TAUx); ctx.fill();
        ctx.strokeStyle = rgba('#a5f3fc', 0.6); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.3, -2.6, -1.8); ctx.stroke(); ctx.restore();
      }
      // its job, over its head
      const y = e.y - r * 1.95, x = e.x;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(5,7,12,0.8)'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAUx); ctx.fill();
      const jc = role === 'shield' ? '#a5f3fc' : role === 'charge' ? '#f87171' : '#fde68a';
      ctx.strokeStyle = jc; ctx.fillStyle = jc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAUx); ctx.stroke();
      if (role === 'shield') { ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(6, -4); ctx.lineTo(5, 3); ctx.lineTo(0, 7); ctx.lineTo(-5, 3); ctx.lineTo(-6, -4); ctx.closePath(); ctx.stroke(); }
      else if (role === 'charge') { ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(2, -4); ctx.lineTo(6, 0); ctx.lineTo(2, 4); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 6, 0, 0, TAUx); ctx.fill(); }
      ctx.restore();
    },
    // FOUR: songbirds on the walls; they sing the song, then call it; only the one calling can be hit
    fs_callers(e, t) {
      const F = FsRun.fight || {}, lit = F.mode === 'show' && F.lit === e.fsIdx, open = F.open === e.fsIdx, r = e.r;
      ctx.save(); ctx.translate(e.x, e.y);
      if (lit || open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 2.8, open ? '#f8fafc' : e.col, open ? 0.55 : 0.4); ctx.restore(); }
      ctx.fillStyle = '#3b2a1c'; ctx.fillRect(-r * 1.3, r * 0.55, r * 2.6, 5);   // its perch
      ctx.fillStyle = 'rgba(241,247,255,0.85)'; ctx.fillRect(-r * 1.3, r * 0.5, r * 2.6, 3);
      ctx.rotate(e.ang || 0);
      bird(e, t, { spread: lit || open ? 0.35 : 0, flap: lit ? Math.sin(t * 14) * 0.4 : 0, fan: 0.9, beak: '#38bdf8', open: open ? 0.9 : lit ? 0.6 : 0, crest: e.col, eye: open ? '#ffffff' : lit ? e.col : null });
      ctx.restore();
      if (lit) {                                   // the song, rising off it
        for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.translate(e.x + Math.sin(k * 6 + i) * 12, e.y - r - k * 46); noteGlyph(6, e.col); ctx.restore(); }
      }
      if (!open) {                                 // shut in frost while it is not its turn
        ctx.save(); ctx.strokeStyle = rgba('#e0f2fe', 0.35); ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.35, 0, TAUx); ctx.stroke(); ctx.restore();
      }
    },
    // FIVE: a core in five golden rings; it throws them; with all five thrown it is open
    fs_rings(e, t) {
      const r = e.r, open = (e.fsOpenT || 0) > 0, back = e.fsBack || 0;
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 2.4, GOLD, open ? 0.55 + 0.15 * Math.sin(t * 9) : 0.22); ctx.globalCompositeOperation = 'source-over';
      const n = back > 0 ? 5 : (e.fsRings | 0);
      const ringAt = i => { const a = t * 0.9 + i * TAUx / 5, k = back > 0 ? 1 + back * 2.6 : 1; return [Math.cos(a) * r * 1.45 * k, Math.sin(a) * r * 0.78 * k, a]; };
      const drawRing = i => { const [x, y, a] = ringAt(i);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(0, 0, 26, 11, 0, 0, TAUx); ctx.stroke();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.stroke();
        ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 26, 11, 0, -2.6, -1.2); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, 32, GOLD, 0.3); ctx.restore(); };
      for (let i = 0; i < n; i++) if (ringAt(i)[1] < 0) drawRing(i);   // the rings behind the core
      // the core: a ball of frost fur with one great eye
      coat(r * 0.78, r * 0.78, 24, 0.14, e.id * 5, t, open ? '#fde68a' : e.col, e.flash > 0.5, 2.5);
      if (open) { ctx.save(); fur(r * 0.78, r * 0.78, 24, 0.14, e.id * 5, t); ctx.clip(); ctx.strokeStyle = rgba('#fde68a', 0.9); ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAUx + 0.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4); ctx.lineTo(Math.cos(a + 0.3) * r * 0.8, Math.sin(a + 0.3) * r * 0.8); ctx.stroke(); }
        ctx.restore(); }
      glowEye(r * 0.12, 0, r * 0.24, open ? '#fde68a' : '#38bdf8', open ? 1 : 0.7);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(r * 0.16, 0, r * 0.07, r * 0.15, 0, 0, TAUx); ctx.fill();
      for (let i = 0; i < n; i++) if (ringAt(i)[1] >= 0) drawRing(i);  // and in front
      ctx.restore();
      if (open) badge(e.x, e.y - r * 1.6, 'OPEN', '#fde68a');
    },
    // SIX: the goose: lays golden eggs that hatch into charging goslings, and honks
    fs_goose(e, t) {
      const r = e.r, honk = (e.fsHonkT || 9) < 0.65, lay = (e.fsLayT || 9) < 0.6;
      ctx.save(); shadow(e.x, e.y, r * 1.3, r * 0.6, 0); ctx.translate(e.x, e.y); ctx.rotate(e.ang || 0);
      ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 1.8, '#fef08a', lay ? 0.4 : 0.16); ctx.globalCompositeOperation = 'source-over';
      for (const s of [-1, 1]) wing(s, r, honk ? 0.7 : 0.08, honk ? Math.sin(t * 20) * 0.3 : 0, '#facc15', e.flash > 0.5, 0.4);
      tail(r * 0.9, 0.9, '#facc15', e.flash > 0.5);
      coat(r * 1.12, r * (lay ? 0.86 : 0.74), 24, 0.08, e.id * 9, t, '#facc15', e.flash > 0.5, 2.2);
      ctx.save(); fur(r * 1.12, r * 0.74, 24, 0.08, e.id * 9, t); ctx.clip();      // a golden sheen down its back
      ctx.fillStyle = 'rgba(254,240,138,0.28)'; ctx.beginPath(); ctx.ellipse(-r * 0.2, 0, r * 0.8, r * 0.18, 0, 0, TAUx); ctx.fill(); ctx.restore();
      const bob = Math.sin(t * 5) * 0.15 + (honk ? 0.25 : 0);   // the long neck
      ctx.strokeStyle = e.flash > 0.5 ? '#fff' : FUR; ctx.lineCap = 'round'; ctx.lineWidth = r * 0.34;
      ctx.beginPath(); ctx.moveTo(r * 0.7, 0); ctx.quadraticCurveTo(r * 1.3, r * bob, r * 1.75, r * bob * 0.4); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4; ctx.lineCap = 'butt';
      ctx.save(); ctx.translate(r * 1.75, r * bob * 0.4); head(r * 0.27, 0, '#facc15', '#f97316', honk ? 0.9 : 0, e.flash > 0.5, honk ? '#fef08a' : null); ctx.restore();
      ctx.restore();
      if (honk) {                                  // the honk, in rings
        ctx.save(); ctx.strokeStyle = rgba('#fef08a', 0.6); ctx.lineWidth = 2.5; const a = e.ang || 0;
        for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; ctx.globalAlpha = (1 - k) * 0.8; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r * 2.2, e.y + Math.sin(a) * r * 2.2, 12 + k * 44, a - 0.6, a + 0.6); ctx.stroke(); }
        ctx.restore();
      }
    },
    // SEVEN: the swans: under the ice, cracking it, and up through it, open
    fs_swans(e, t) {
      const st = e.fsSt || 'under', r = e.r;
      if (st === 'under' || st === 'crack') {
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang || 0);
        ctx.strokeStyle = rgba('#e0f2fe', 0.35); ctx.lineWidth = 1.4;            // its wake, under the ice
        for (let i = 0; i < 4; i++) { const k = ((t * 0.9 + i / 4) % 1); ctx.globalAlpha = 0.7 * (1 - k); ctx.beginPath(); ctx.ellipse(-r * (0.4 + k * 1.6), 0, r * (0.8 + k * 1.2), r * (0.5 + k * 0.8), 0, -1.2, 1.2); ctx.stroke(); }
        ctx.globalAlpha = st === 'crack' ? 0.6 : 0.42;
        ctx.fillStyle = '#082f49';                                               // the shape itself, dark through the ice
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r * 0.6, 0, 0, TAUx); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * 1.25, 0, r * 0.5, r * 0.16, 0, 0, TAUx); ctx.fill();
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-r * 0.2, s * r * 0.55, r * 0.9, r * 0.28, s * 0.2, 0, TAUx); ctx.fill(); }
        if (st === 'crack') { ctx.globalAlpha = 0.9; ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 1.6, '#7dd3fc', 0.35 + 0.25 * Math.sin(t * 16)); }
        ctx.restore();
        return;
      }
      // surfaced: open water round it, and the swan, wings raised
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.fillStyle = 'rgba(8,47,73,0.65)'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 1.35, 0, 0, TAUx); ctx.fill();
      ctx.strokeStyle = rgba('#bae6fd', 0.5); ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) { const k = (t * 0.8 + i / 2) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.3 + k * 0.8), r * (0.9 + k * 0.6), 0, 0, TAUx); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(241,247,255,0.75)';                                  // broken ice at the hole's edge
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAUx + Hh(e.id + i); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 1.85, Math.sin(a) * r * 1.3); ctx.lineTo(Math.cos(a + 0.18) * r * 2.25, Math.sin(a + 0.18) * r * 1.62); ctx.lineTo(Math.cos(a + 0.32) * r * 1.9, Math.sin(a + 0.32) * r * 1.34); ctx.closePath(); ctx.fill(); }
      ctx.rotate(e.ang || 0);
      for (const s of [-1, 1]) wing(s, r * 0.95, 0.55, Math.sin(t * 3) * 0.15, e.col, e.flash > 0.5, 0.5);
      coat(r * 1.15, r * 0.72, 24, 0.06, e.id * 11, t, '#7dd3fc', e.flash > 0.5, 2);
      ctx.strokeStyle = e.flash > 0.5 ? '#fff' : FUR; ctx.lineCap = 'round'; ctx.lineWidth = r * 0.24;    // the S of its neck
      ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.bezierCurveTo(r * 1.35, -r * 0.75, r * 1.0, r * 0.55, r * 1.55, r * 0.15); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.save(); ctx.translate(r * 1.6, r * 0.15); head(r * 0.2, 0, '#7dd3fc', '#fb923c', 0, e.flash > 0.5, '#bae6fd');
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.08); ctx.lineTo(r * 0.24, 0); ctx.lineTo(r * 0.12, r * 0.08); ctx.fill(); ctx.restore();
      ctx.restore();
      badge(e.x, e.y - r * 1.9, 'SURFACED', '#bae6fd');
    },
    // EIGHT: a churn on eight arms, each with a pail; it pours, and spins
    fs_maids(e, t) {
      const r = e.r, spin = (e.fsSpin || 0) > 0, A = e.fsArmA || 0, n = (typeof FS_MAID !== 'undefined' ? FS_MAID.arms : 8);
      ctx.save(); shadow(e.x, e.y, r * 1.6, r * 0.8, 0); ctx.translate(e.x, e.y);
      if (spin) { ctx.save(); ctx.globalAlpha *= 0.35; ctx.strokeStyle = '#e7e5e4'; ctx.lineWidth = r * 0.5; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, A - 1.2, A); ctx.stroke(); ctx.restore(); }
      for (let i = 0; i < n; i++) {
        const a = A + i * TAUx / n, cx = Math.cos(a), sy = Math.sin(a);
        ctx.strokeStyle = FUR2; ctx.lineWidth = 9; ctx.lineCap = 'round';      // a furry arm
        ctx.beginPath(); ctx.moveTo(cx * r * 0.75, sy * r * 0.75); ctx.lineTo(cx * r * 1.55, sy * r * 1.55); ctx.stroke();
        ctx.strokeStyle = rgba(SHADE, 0.9); ctx.lineWidth = 2; ctx.stroke();
        const px = cx * r * 1.72, py = sy * r * 1.72;                            // its pail, milk to the brim
        ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(px, py, 10, 0, TAUx); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(px, py, 7.5, 0, TAUx); ctx.fill();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(px, py, 10, 0, TAUx); ctx.stroke();
        ctx.beginPath(); ctx.arc(px, py, 12.5, a - 0.9, a + 0.9); ctx.stroke();   // the handle
      }
      ctx.lineCap = 'butt';
      // the churn: staves from above, iron hoops, the lid, the dasher's handle
      ctx.fillStyle = '#7c5a3a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, TAUx); ctx.fill();
      ctx.strokeStyle = '#4a321f'; ctx.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAUx; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); ctx.stroke(); }
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, TAUx); ctx.stroke();
      ctx.fillStyle = 'rgba(241,247,255,0.92)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.52, 0, TAUx); ctx.fill();   // snow on the lid
      ctx.fillStyle = '#5b3d25'; ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, TAUx); ctx.fill();
      ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.3, 0); ctx.lineTo(r * 0.3, 0); ctx.stroke(); ctx.lineCap = 'butt';
      for (const s of [-1, 1]) glowEye(s * r * 0.26, -r * 0.3, 3.4, '#38bdf8', 0.8);   // something looks out from under the lid
      ctx.restore();
    },
    // NINE: nine dancers in a ring; only one is there, the one with a shadow
    fs_dancers(e, t) {
      const F = FsRun.fight || {}, blur = (F.blur || 0) > 0, n = typeof FS_DANCE !== 'undefined' ? FS_DANCE.n : 9;
      for (let k = 0; k < n; k++) {
        const p = fsDancerAt(F, k), real = k === F.real, r = e.r;
        ctx.save();
        if (real && !blur) { ctx.fillStyle = 'rgba(2,6,23,0.6)'; ctx.beginPath(); ctx.ellipse(p.x + 7, p.y + r * 0.95, r * 0.95, r * 0.34, 0, 0, TAUx); ctx.fill(); }
        ctx.globalAlpha *= blur ? 0.3 + 0.3 * Math.sin(t * 30 + k) : real ? 1 : 0.82;
        ctx.translate(p.x, p.y); ctx.rotate(p.a + Math.PI / 2 + t * 3 + k);
        ctx.fillStyle = rgba(e.col, real ? 0.55 : 0.38);                       // the tutu, petal by petal, turning
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAUx; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.55, r * 0.26, a, 0, TAUx); ctx.fill(); }
        ctx.strokeStyle = rgba(e.col, 0.9); ctx.lineWidth = 1; for (let i = 0; i < 10; i++) { const a = i / 10 * TAUx; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.55, r * 0.26, a, 0, TAUx); ctx.stroke(); }
        coat(r * 0.5, r * 0.5, 14, 0.12, e.id + k * 3, t + k, e.col, real && e.flash > 0.5, 1.6);
        for (const s of [-1, 1]) { ctx.strokeStyle = FUR2; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, s * r * 0.35); ctx.quadraticCurveTo(r * 0.5, s * r * 0.8, r * 0.1, s * r * 1.05); ctx.stroke(); }
        ctx.lineCap = 'butt';
        if (real) glowEye(r * 0.18, 0, 2.6, '#c4b5fd', 0.7);
        ctx.restore();
      }
    },
    // TEN: a leaper grown huge, with a crown: ten leaps in a chain, then spent
    fs_lords(e, t) {
      const st = e.fsSt || 'rest', z = e.fsZ || 0, r = e.r;
      shadow(e.x, e.y, r * 1.1, r * 0.55, z);
      ctx.save(); ctx.translate(e.x, e.y - z); ctx.rotate(e.ang || 0);
      const L = st === 'crouch' ? 0.82 : st === 'fly' ? 1.3 : st === 'open' ? 1.15 : 1, Wd = st === 'crouch' ? 1.15 : st === 'fly' ? 0.82 : 1.05;
      ctx.fillStyle = e.flash > 0.5 ? '#fff' : FUR2;                         // the great hind feet
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-r * 0.55 * L - (st === 'fly' ? r * 0.4 : 0), s * r * 0.62 * Wd, r * 0.55, r * 0.2, s * 0.25, 0, TAUx); ctx.fill(); }
      coat(r * L, r * 0.72 * Wd, 26, st === 'crouch' ? 0.22 : 0.12, e.id * 13, t, e.col, e.flash > 0.5, 2.5);
      const ear = st === 'open' ? 1 : st === 'crouch' ? 0.6 : 0;                // ears: up, laid back, or flopped
      for (const s of [-1, 1]) { ctx.fillStyle = FUR; ctx.beginPath(); ctx.ellipse(r * (0.35 - ear * 0.3), s * r * (0.42 + ear * 0.3), r * 0.62, r * 0.17, s * (0.35 + ear * 0.9), 0, TAUx); ctx.fill();
        ctx.fillStyle = rgba(e.col, 0.6); ctx.beginPath(); ctx.ellipse(r * (0.32 - ear * 0.3), s * r * (0.42 + ear * 0.3), r * 0.42, r * 0.07, s * (0.35 + ear * 0.9), 0, TAUx); ctx.fill(); }
      ctx.save(); ctx.translate(r * 0.62, 0);                                    // the crown
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.18); for (let i = 0; i < 5; i++) { const y = -r * 0.18 + i * r * 0.09; ctx.lineTo(i % 2 ? -r * 0.08 : -r * 0.32, y + r * 0.045); ctx.lineTo(-r * 0.2, y + r * 0.09); } ctx.lineTo(r * 0.02, r * 0.18); ctx.lineTo(r * 0.02, -r * 0.18); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; drawGlow(-r * 0.1, 0, r * 0.4, GOLD, 0.25); ctx.restore();
      if (st === 'open') { for (const s of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 2.4; const x = r * 0.82, y = s * r * 0.24; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke(); }
        ctx.fillStyle = '#fda4af'; ctx.beginPath(); ctx.ellipse(r * 1.08, r * 0.12, r * 0.12, r * 0.06, 0.3, 0, TAUx); ctx.fill(); }
      else for (const s of [-1, 1]) glowEye(r * 0.82, s * r * 0.24, 4, st === 'crouch' ? '#f0f9ff' : e.col, st === 'crouch' ? 1 : 0.7);
      if (st === 'open') stars(r, t, 4);
      ctx.restore();
      if (st === 'fly') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(e.x, e.y - z, r * 1.6, e.col, 0.15); ctx.restore(); }
      if (st !== 'rest') badge(e.x, e.y - z - r - 22, st === 'open' ? 'SPENT' : (e.fsN | 0) + ' / ' + (typeof FS_LORD !== 'undefined' ? FS_LORD.chain : 10), st === 'open' ? '#fde68a' : '#e0f2fe');
    },
    // ELEVEN: the piper: its tune marches the puffs; shoot the pipe on the high note and it chokes
    fs_piper(e, t) {
      const r = e.r, high = (e.fsHigh || 0) > 0, stun = (e.fsStun || 0) > 0;
      const glow = high ? 1 - e.fsHigh / (typeof FS_PIPE !== 'undefined' ? FS_PIPE.high : 1.15) : 0;
      ctx.save(); shadow(e.x, e.y, r * 1.1, r * 0.55, 0); ctx.translate(e.x, e.y); ctx.rotate(e.ang || 0);
      ctx.strokeStyle = FUR2; ctx.lineWidth = r * 0.36; ctx.lineCap = 'round';      // a long brush of a tail, swinging to the tune
      const sw = Math.sin(t * 6) * 0.5;
      ctx.beginPath(); ctx.moveTo(-r * 0.7, 0); ctx.quadraticCurveTo(-r * 1.4, sw * r, -r * 2.0, sw * r * 0.5); ctx.stroke();
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.moveTo(-r * 1.75, sw * r * 0.62); ctx.lineTo(-r * 2.05, sw * r * 0.45); ctx.stroke(); ctx.lineCap = 'butt';
      coat(r * 0.95, r * 0.75, 22, 0.14, e.id * 17, t, e.col, e.flash > 0.5, 2.2);
      for (const s of [-1, 1]) { ctx.fillStyle = FUR; ctx.beginPath(); ctx.moveTo(r * 0.45, s * r * 0.2); ctx.lineTo(r * 0.15, s * r * 0.85); ctx.lineTo(r * 0.75, s * r * 0.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = e.col; ctx.lineWidth = 1.4; ctx.stroke(); }
      // the pipe, held out front: a long flute, its holes, its bell
      const pa = stun ? 0.5 : 0, pl = r * 1.6;
      ctx.save(); ctx.rotate(pa);
      ctx.strokeStyle = '#7c4a1d'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 0.5 + pl, 0); ctx.stroke();
      ctx.strokeStyle = glow ? rgba('#fde68a', 0.5 + glow * 0.5) : '#b7791f'; ctx.lineWidth = 4; ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#3b1f0a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(r * 0.9 + i * pl * 0.17, 0, 1.6, 0, TAUx); ctx.fill(); }
      ctx.fillStyle = glow ? '#fde68a' : '#b7791f'; ctx.beginPath(); ctx.moveTo(r * 0.5 + pl, -3); ctx.lineTo(r * 0.5 + pl + 10, -8); ctx.lineTo(r * 0.5 + pl + 10, 8); ctx.lineTo(r * 0.5 + pl, 3); ctx.closePath(); ctx.fill();
      if (glow) { ctx.globalCompositeOperation = 'lighter'; drawGlow(r * 0.5 + pl + 6, 0, 18 + glow * 30, '#fde68a', 0.45 + glow * 0.45); }
      ctx.restore();
      if (stun) { for (const s of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 2; const x = r * 0.62, y = s * r * 0.22; ctx.beginPath(); ctx.moveTo(x - 3.5, y - 3.5); ctx.lineTo(x + 3.5, y + 3.5); ctx.moveTo(x + 3.5, y - 3.5); ctx.lineTo(x - 3.5, y + 3.5); ctx.stroke(); } stars(r, t, 3); }
      else for (const s of [-1, 1]) glowEye(r * 0.62, s * r * 0.22, 3, '#86efac', 0.7);
      ctx.restore();
      if (high) badge(e.x, e.y - r * 1.8, 'THE HIGH NOTE', '#fde68a');
      else if (!stun) { for (let i = 0; i < 2; i++) { const k = (t * 0.9 + i / 2) % 1; ctx.save(); ctx.globalAlpha *= (1 - k) * 0.85; ctx.translate(e.x + Math.cos(e.ang || 0) * r * 2.2 + Math.sin(k * 7 + i) * 10, e.y + Math.sin(e.ang || 0) * r * 2.2 - k * 40); noteGlyph(5.5, '#86efac'); ctx.restore(); } }
    },
    // TWELVE: the giant from the rift, drumming on THE GRID
    fs_giant(e, t) {
      const r = e.r, hand = typeof FS_GIANT !== 'undefined' ? FS_GIANT.hand : 160;
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, r * 2.6, '#38bdf8', 0.16 + 0.05 * Math.sin(t * 1.5)); ctx.globalCompositeOperation = 'source-over';
      for (const s of [-1, 1]) {                    // the drums, and the skins rippling where a hand came down
        const down = e.fsHand === s && (e.fsSlam || 0) > 0, k = down ? e.fsSlam / 0.35 : 0;
        ctx.save(); ctx.translate(s * hand, 118);
        ctx.fillStyle = '#5b3417'; ctx.beginPath(); ctx.ellipse(0, 6, 56, 22, 0, 0, TAUx); ctx.fill();
        ctx.fillStyle = '#e7dcc4'; ctx.beginPath(); ctx.ellipse(0, 0, 52, 19, 0, 0, TAUx); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, 53, 20, 0, 0, TAUx); ctx.stroke();
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const a = i / 10 * TAUx; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 53, Math.sin(a) * 20); ctx.lineTo(Math.cos(a + 0.3) * 55, Math.sin(a + 0.3) * 20 + 9); ctx.stroke(); }
        if (down) { ctx.strokeStyle = rgba('#7dd3fc', k); ctx.lineWidth = 2; for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 14 * i * (1.6 - k), 5 * i * (1.6 - k), 0, 0, TAUx); ctx.stroke(); } }
        ctx.restore();
      }
      for (const s of [-1, 1]) {                    // the arms, reaching down to them
        const down = e.fsHand === s && (e.fsSlam || 0) > 0, hy = down ? 112 : 86, hx = s * hand;
        ctx.strokeStyle = FUR2; ctx.lineWidth = 44; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * r * 0.7, r * 0.2); ctx.quadraticCurveTo(s * (hand + 20), 20, hx, hy - 20); ctx.stroke();
        ctx.strokeStyle = rgba(SHADE, 0.6); ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'butt';
        ctx.save(); ctx.translate(hx, hy); coat(34, 28, 14, 0.25, e.id + s * 5, t, e.col, false, 2); ctx.restore();
      }
      // the head and shoulders: long fur, a heavy brow, the eyes from the rift
      coat(r * 1.05, r * 0.88, 40, 0.2, e.id * 19, t, e.col, e.flash > 0.5, 3);
      ctx.save(); fur(r * 1.05, r * 0.88, 40, 0.2, e.id * 19, t); ctx.clip();
      ctx.strokeStyle = rgba(SHADE, 0.55); ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) { const a = Hh(i + 40) * TAUx, d = 0.3 + Hh(i + 80) * 0.6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * d, Math.sin(a) * r * d * 0.85); ctx.lineTo(Math.cos(a) * r * (d + 0.18), Math.sin(a) * r * (d + 0.18) * 0.85 + 6); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = rgba('#0b1a2e', 0.85); ctx.beginPath(); ctx.ellipse(0, -r * 0.18, r * 0.55, r * 0.2, 0, 0, TAUx); ctx.fill();   // the shadow under its brow
      const blink = (t % 6) > 5.85 ? 0.15 : 1;
      for (const s of [-1, 1]) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(s * r * 0.27, -r * 0.16, 40, '#7dd3fc', 0.6 * blink); ctx.restore();
        ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.ellipse(s * r * 0.27, -r * 0.16, 11, 7 * blink, s * -0.15, 0, TAUx); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(s * r * 0.27 + 2, -r * 0.17, 4, 3 * blink, 0, 0, TAUx); ctx.fill();
      }
      const br = (t * 0.6) % 1;                     // its breath, in the cold
      ctx.fillStyle = `rgba(226,240,255,${0.25 * (1 - br)})`; ctx.beginPath(); ctx.ellipse(0, r * 0.25 + br * 40, 20 + br * 40, 10 + br * 18, 0, 0, TAUx); ctx.fill();
      ctx.restore();
    },
  };
  function noteGlyph(s, col) {
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.72, -0.4, 0, TAUx); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.85, -s * 0.2); ctx.lineTo(s * 0.85, -s * 3); ctx.quadraticCurveTo(s * 1.8, -s * 2.6, s * 1.7, -s * 1.7); ctx.stroke();
  }

  window.fsArtBoss = function (e, ea) {
    const f = ART[e.boss];
    if (!f) return false;
    ctx.save(); ctx.globalAlpha = ea;
    f(e, uiTime + e.id * 0.31);
    ctx.restore();
    if (e.boss === 'fs_doves' || e.boss === 'fs_hens' || e.boss === 'fs_callers') {   // a fight of several: each its own bar
      const w = e.r * 2.2, u = clamp(e.hp / e.maxHp, 0, 1);
      ctx.save(); ctx.globalAlpha = ea * 0.95;
      ctx.fillStyle = 'rgba(5,7,12,0.85)'; ctx.beginPath(); roundRect(e.x - w / 2 - 1, e.y + e.r + 12, w + 2, 6, 3); ctx.fill();
      ctx.fillStyle = e.fsRage ? '#f87171' : e.col; ctx.beginPath(); roundRect(e.x - w / 2, e.y + e.r + 13, Math.max(4, w * u), 4, 2); ctx.fill();
      ctx.restore();
    }
    return true;
  };

  // --------------------------------------------------------------- the eggs
  window.fsArtEgg = function (e, ea) {
    const gold = e.fsHatch === 'gosling', hatchT = e.fsHatchT == null ? 9 : e.fsHatchT, near = hatchT < 1.6;
    const wob = hatchT < 1.2 ? Math.sin(uiTime * 30) * 0.22 : 0;
    ctx.save(); ctx.globalAlpha = ea;
    ctx.fillStyle = 'rgba(2,6,23,0.35)'; ctx.beginPath(); ctx.ellipse(e.x + 2, e.y + e.r * 0.8, e.r * 0.8, e.r * 0.32, 0, 0, TAUx); ctx.fill();
    ctx.translate(e.x, e.y); ctx.rotate(wob);
    if (gold) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, e.r * 2.4, '#fde047', 0.35 + 0.1 * Math.sin(uiTime * 4)); ctx.restore(); }
    const g = ctx.createRadialGradient(-e.r * 0.3, -e.r * 0.4, e.r * 0.1, 0, 0, e.r * 1.1);
    if (gold) { g.addColorStop(0, '#fff7c2'); g.addColorStop(0.5, '#facc15'); g.addColorStop(1, '#a16207'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#e2e8f0'); g.addColorStop(1, '#94a3b8'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, e.r * 0.78, e.r, 0, 0, TAUx); ctx.fill();
    ctx.strokeStyle = gold ? '#854d0e' : '#64748b'; ctx.lineWidth = 1.4; ctx.stroke();
    if (gold) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-e.r * 0.28, -e.r * 0.45, e.r * 0.14, e.r * 0.24, -0.4, 0, TAUx); ctx.fill(); }
    if (near) {                                     // cracks, spreading as it gets ready to hatch
      const k = clamp(1 - hatchT / 1.6, 0, 1);
      ctx.strokeStyle = gold ? '#713f12' : '#334155'; ctx.lineWidth = 1.4; ctx.beginPath();
      ctx.moveTo(-e.r * 0.7 * k, -e.r * 0.05); ctx.lineTo(-e.r * 0.3, -e.r * 0.2); ctx.lineTo(-e.r * 0.05, e.r * 0.08); ctx.lineTo(e.r * 0.25, -e.r * 0.15); ctx.lineTo(e.r * 0.65 * k, e.r * 0.05); ctx.stroke();
      if (k > 0.6) { ctx.fillStyle = gold ? '#fef9c3' : '#f1f5f9'; ctx.beginPath(); ctx.arc(e.r * 0.05, -e.r * 0.1, e.r * 0.1 * k, 0, TAUx); ctx.fill(); }
    }
    ctx.restore();
    return true;
  };

  // ---------------------------------------------------- what a boss sets on the floor
  function crackPath(x0, y0, x1, y1, n, amp, seed) {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (let i = 1; i <= n; i++) { const u = i / n, o = i === n ? 0 : (Hh(seed + i) - 0.5) * amp; ctx.lineTo(x0 + dx * u + nx * o, y0 + dy * u + ny * o); }
  }
  window.fsArtHaz = function (h) {
    const tell = h.t < h.tell, u = h.tell > 0 ? clamp(h.t / h.tell, 0, 1) : 1, col = h.col || '#a5f3fc', t = uiTime;
    ctx.save();
    switch (h.k) {
      case 'blast': {
        const art = h.art;
        if (tell) {
          // where it will land: a shadow that darkens and a ring that closes in; a pear falls into a dive's
          ctx.fillStyle = rgba(art === 'pear' ? '#1a2e05' : '#020617', 0.15 + 0.35 * u);
          ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (art === 'dive' ? 1 : 0.3 + 0.7 * u), 0, TAUx); ctx.fill();
          ctx.strokeStyle = rgba(col, 0.3 + 0.5 * u); ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 40;
          ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAUx); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(2, h.r * (1 - u)), 0, TAUx); ctx.stroke();
          if (art === 'dive') {                      // cross-hairs: it is coming here
            ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 1.5;
            for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t; ctx.beginPath(); ctx.moveTo(h.x + Math.cos(a) * h.r * 0.55, h.y + Math.sin(a) * h.r * 0.55); ctx.lineTo(h.x + Math.cos(a) * h.r * 0.85, h.y + Math.sin(a) * h.r * 0.85); ctx.stroke(); }
          }
          if (art === 'pear') {                      // a frozen pear, falling
            const py = h.y - (1 - u) * 280;
            ctx.fillStyle = '#d9f99d'; ctx.beginPath(); ctx.ellipse(h.x, py, 8, 10, 0, 0, TAUx); ctx.fill();
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(h.x, py + 4, 7, 0, TAUx); ctx.fill();
            ctx.strokeStyle = '#3f2a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(h.x, py - 9); ctx.lineTo(h.x + 2, py - 14); ctx.stroke();
            ctx.fillStyle = 'rgba(224,242,254,0.7)'; ctx.beginPath(); ctx.ellipse(h.x - 3, py - 2, 2, 4, 0, 0, TAUx); ctx.fill();
          }
          if (h.n) badge(h.x, h.y, String(h.n), col);
        } else {
          ctx.globalCompositeOperation = 'lighter'; drawGlow(h.x, h.y, h.r * 1.4, col, 0.8);
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = 'rgba(241,247,255,0.85)';  // snow thrown up where it hit
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAUx + Hh(i + (h.x | 0)); ctx.beginPath(); ctx.ellipse(h.x + Math.cos(a) * h.r * 0.9, h.y + Math.sin(a) * h.r * 0.7, h.r * 0.16, h.r * 0.09, a, 0, TAUx); ctx.fill(); }
        }
        break;
      }
      case 'cone': {
        // a call (the songbirds') or a honk: sound in arcs, filling the cone
        ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.arc(h.x, h.y, h.reach, h.ang - h.half, h.ang + h.half); ctx.closePath();
        const g = ctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.reach);
        g.addColorStop(0, rgba(col, tell ? 0.06 + 0.18 * u : 0.5)); g.addColorStop(1, rgba(col, tell ? 0.02 : 0.12));
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = rgba(col, tell ? 0.3 + 0.4 * u : 0.9); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 5; i++) {
          const k = ((t * (tell ? 0.8 : 2.4) + i / 5) % 1);
          ctx.strokeStyle = rgba(col, (tell ? 0.35 * u : 0.8) * (1 - k));
          ctx.beginPath(); ctx.arc(h.x, h.y, 30 + k * (h.reach - 30), h.ang - h.half * 0.9, h.ang + h.half * 0.9); ctx.stroke();
        }
        if (!tell) { ctx.globalCompositeOperation = 'lighter'; drawGlow(h.x + Math.cos(h.ang) * 40, h.y + Math.sin(h.ang) * 40, 60, col, 0.4); }
        break;
      }
      case 'line': case 'ridge': case 'tether': {
        const live = !tell;
        if (h.art === 'crack') {                      // the ice cracking, branch by branch, then giving way
          const seed = (h.x0 | 0) + (h.y1 | 0);
          ctx.strokeStyle = rgba('#e0f2fe', live ? 0.95 : 0.35 + 0.55 * u); ctx.lineWidth = live ? h.w * 0.9 : 2.2; ctx.lineCap = 'round';
          const reach = live ? 1 : u;
          crackPath(h.x0, h.y0, lerp(h.x0, h.x1, reach), lerp(h.y0, h.y1, reach), 12, 26, seed); ctx.stroke();
          ctx.lineWidth = 1.2;
          for (let i = 1; i < 7; i++) { const v = i / 7; if (v > reach) break;
            const x = lerp(h.x0, h.x1, v), y = lerp(h.y0, h.y1, v), a = Math.atan2(h.y1 - h.y0, h.x1 - h.x0) + (i % 2 ? 1 : -1) * (0.7 + Hh(seed + i) * 0.5);
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); ctx.stroke(); }
          if (live) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba('#7dd3fc', 0.5); ctx.lineWidth = h.w * 2; crackPath(h.x0, h.y0, h.x1, h.y1, 12, 26, seed); ctx.stroke(); }
        } else if (h.k === 'ridge') {                 // milk, poured, setting into a ridge of ice
          ctx.lineCap = 'round';
          if (tell) { ctx.strokeStyle = rgba('#f8fafc', 0.25 + 0.55 * u); ctx.lineWidth = h.w * 0.8 * u + 2; ctx.beginPath(); ctx.moveTo(h.x0, h.y0); ctx.lineTo(lerp(h.x0, h.x1, u), lerp(h.y0, h.y1, u)); ctx.stroke(); }
          else { const fade = clamp((h.tell + h.live - h.t) / 1.2, 0, 1);
            ctx.strokeStyle = rgba('#94a3b8', 0.6 * fade); ctx.lineWidth = h.w * 2.4; ctx.beginPath(); ctx.moveTo(h.x0 + 4, h.y0 + 5); ctx.lineTo(h.x1 + 4, h.y1 + 5); ctx.stroke();
            ctx.strokeStyle = rgba('#e0f2fe', 0.92 * fade); ctx.lineWidth = h.w * 2; ctx.beginPath(); ctx.moveTo(h.x0, h.y0); ctx.lineTo(h.x1, h.y1); ctx.stroke();
            ctx.strokeStyle = rgba('#ffffff', 0.85 * fade); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.x0 - 3, h.y0 - 4); ctx.lineTo(h.x1 - 3, h.y1 - 4); ctx.stroke(); }
        } else if (h.art === 'tether') {              // the doves' frost chain: beads of ice on a line of light
          const a0 = live ? 1 : u;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = rgba(col, 0.25 * a0); ctx.lineWidth = h.w * 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h.x0, h.y0); ctx.lineTo(h.x1, h.y1); ctx.stroke();
          ctx.strokeStyle = rgba('#ffffff', 0.85 * a0); ctx.lineWidth = 2; ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
          const L = Math.hypot(h.x1 - h.x0, h.y1 - h.y0), n = Math.max(3, Math.floor(L / 34));
          for (let i = 1; i < n; i++) { const v = (i + (t * 1.5) % 1) / n; if (v >= 1) continue; const x = lerp(h.x0, h.x1, v), y = lerp(h.y0, h.y1, v);
            ctx.fillStyle = rgba('#e0f2fe', 0.9 * a0); ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 3.5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 3.5, y); ctx.closePath(); ctx.fill(); }
        } else if (h.art === 'path') {                // a dove's line, before it swoops
          ctx.strokeStyle = rgba(col, live ? 0 : 0.25 + 0.55 * u); ctx.lineWidth = 2; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -t * 60;
          ctx.beginPath(); ctx.moveTo(h.x0, h.y0); ctx.lineTo(h.x1, h.y1); ctx.stroke(); ctx.setLineDash([]);
          if (!live) { const a = Math.atan2(h.y1 - h.y0, h.x1 - h.x0); ctx.fillStyle = rgba(col, 0.4 + 0.5 * u); ctx.beginPath(); ctx.moveTo(h.x1 + Math.cos(a) * 12, h.y1 + Math.sin(a) * 12); ctx.lineTo(h.x1 + Math.cos(a + 2.5) * 12, h.y1 + Math.sin(a + 2.5) * 12); ctx.lineTo(h.x1 + Math.cos(a - 2.5) * 12, h.y1 + Math.sin(a - 2.5) * 12); ctx.closePath(); ctx.fill(); }
        } else {                                       // a charge's line (the hens'), a giant's slam
          const w = h.w || 20, a = Math.atan2(h.y1 - h.y0, h.x1 - h.x0), L = Math.hypot(h.x1 - h.x0, h.y1 - h.y0);
          ctx.translate(h.x0, h.y0); ctx.rotate(a);
          ctx.fillStyle = rgba(col, live ? 0.5 : 0.06 + 0.2 * u); ctx.fillRect(0, -w / 2, live ? L : L * u, w);
          ctx.strokeStyle = rgba(col, live ? 0.95 : 0.35 + 0.4 * u); ctx.lineWidth = 1.5; ctx.strokeRect(0, -w / 2, L, w);
          if (!live) { ctx.fillStyle = rgba(col, 0.5 * u); for (let x = 20; x < L * u; x += 34) { ctx.beginPath(); ctx.moveTo(x, -w * 0.3); ctx.lineTo(x + 12, 0); ctx.lineTo(x, w * 0.3); ctx.closePath(); ctx.fill(); } }
          else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba('#ffffff', 0.35); ctx.fillRect(0, -w / 6, L, w / 3); }
        }
        break;
      }
      case 'patch': {                                  // open water where the ice broke: it slows
        const a = clamp((h.tell + h.live - h.t) / 1, 0, 1);
        ctx.fillStyle = rgba('#082f49', 0.75 * a); ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.75, 0, 0, TAUx); ctx.fill();
        ctx.strokeStyle = rgba('#7dd3fc', 0.5 * a); ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * (0.3 + k * 0.65), h.r * 0.75 * (0.3 + k * 0.65), 0, 0, TAUx); ctx.stroke(); }
        ctx.fillStyle = rgba('#f1f7ff', 0.8 * a);
        for (let i = 0; i < 9; i++) { const q = i / 9 * TAUx; ctx.beginPath(); ctx.moveTo(h.x + Math.cos(q) * h.r, h.y + Math.sin(q) * h.r * 0.75); ctx.lineTo(h.x + Math.cos(q + 0.2) * h.r * 1.18, h.y + Math.sin(q + 0.2) * h.r * 0.88); ctx.lineTo(h.x + Math.cos(q + 0.35) * h.r, h.y + Math.sin(q + 0.35) * h.r * 0.75); ctx.closePath(); ctx.fill(); }
        break;
      }
      case 'ring': case 'shock': {
        const r = tell && h.k === 'shock' ? h.r0 : fsHazR(h);
        const a0 = (h.gap || 0) + (h.gapW || 0) / 2, a1 = (h.gap || 0) - (h.gapW || 0) / 2 + TAUx;
        const gold = h.k === 'ring';
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(col, tell ? 0.12 + 0.25 * u : 0.3); ctx.lineWidth = h.w * 2.6;
        ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(1, r), a0, a1); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        if (gold) {                                    // a golden ring of THE RING's, closing: band, sheen, glints
          ctx.strokeStyle = rgba('#a16207', tell ? 0.4 : 1); ctx.lineWidth = h.w * 1.1; ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(1, r), a0, a1); ctx.stroke();
          ctx.strokeStyle = rgba(GOLD, tell ? 0.5 : 1); ctx.lineWidth = h.w * 0.7; ctx.stroke();
          ctx.strokeStyle = rgba('#fff7d6', tell ? 0.3 : 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(1, r - h.w * 0.2), a0, a1); ctx.stroke();
          if (!tell) for (let i = 0; i < 6; i++) { const q = a0 + (a1 - a0) * ((i / 6 + t * 0.15) % 1); ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(h.x + Math.cos(q) * r, h.y + Math.sin(q) * r, 14, '#fff7d6', 0.6); ctx.restore(); }
        } else {                                       // a shockwave off the drum or the lords' landing: ice, splintering
          ctx.strokeStyle = rgba('#e0f2fe', tell ? 0.4 : 0.95); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(1, r), a0, a1); ctx.stroke();
          if (!tell) { ctx.strokeStyle = rgba('#e0f2fe', 0.6); ctx.lineWidth = 1.5; for (let i = 0; i < 18; i++) { const q = a0 + (a1 - a0) * i / 18; if (q > a1) break; ctx.beginPath(); ctx.moveTo(h.x + Math.cos(q) * r, h.y + Math.sin(q) * r); ctx.lineTo(h.x + Math.cos(q) * (r - 14 - Hh(i) * 10), h.y + Math.sin(q) * (r - 14 - Hh(i) * 10)); ctx.stroke(); } }
        }
        // the gap, marked: that is the way out
        if (h.gapW) { const g0 = (h.gap || 0); ctx.fillStyle = rgba('#86efac', tell ? 0.4 : 0.85);
          for (const s of [-1, 1]) { const q = g0 + s * h.gapW / 2; ctx.beginPath(); ctx.arc(h.x + Math.cos(q) * r, h.y + Math.sin(q) * r, 4, 0, TAUx); ctx.fill(); } }
        break;
      }
      case 'sweep': {                                   // a beam of frost, sweeping round
        const sw = fsSweepAt(h);
        ctx.lineCap = 'round';
        if (tell) { ctx.strokeStyle = rgba(col, 0.2 + 0.4 * u); ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(sw.x0, sw.y0); ctx.lineTo(sw.x1, sw.y1); ctx.stroke(); ctx.setLineDash([]); }
        else { ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = rgba(col, 0.25); ctx.lineWidth = h.width * 4; ctx.beginPath(); ctx.moveTo(sw.x0, sw.y0); ctx.lineTo(sw.x1, sw.y1); ctx.stroke();
          ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = h.width * 1.4; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.stroke(); }
        break;
      }
    }
    ctx.restore();
  };

  // -------------------------------------------------------------- the rounds
  window.fsArtShot = function (b) {
    const k = b.fsKind, a = Math.atan2(b.vy, b.vx), t = uiTime;
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, b.r * 2.6, b.col, 0.4); ctx.globalCompositeOperation = 'source-over';
    if (k === 'feather') {                       // a feather, tumbling quill-first
      ctx.rotate(a + Math.sin(t * 9 + b.x * 0.01) * 0.4);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(b.r * 1.9, 0); ctx.quadraticCurveTo(b.r * 0.4, -b.r * 1.0, -b.r * 1.6, -b.r * 0.2); ctx.lineTo(-b.r * 1.6, b.r * 0.2); ctx.quadraticCurveTo(b.r * 0.4, b.r * 1.0, b.r * 1.9, 0); ctx.fill();
      ctx.strokeStyle = b.col; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = rgba(b.col, 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-b.r * 2.1, 0); ctx.lineTo(b.r * 1.7, 0); ctx.stroke();
      ctx.lineWidth = 0.8; for (let i = -2; i <= 2; i++) { const x = i * b.r * 0.55; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - b.r * 0.35, -b.r * 0.55); ctx.moveTo(x, 0); ctx.lineTo(x - b.r * 0.35, b.r * 0.55); ctx.stroke(); }
    } else if (k === 'coo') {                    // a coo: a soft ring of sound with a heart of light
      ctx.rotate(a);
      ctx.strokeStyle = rgba(b.col, 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, b.r * 1.2 + Math.sin(t * 12) * 1.5, 0, TAUx); ctx.stroke();
      ctx.fillStyle = '#fdf2f8'; ctx.beginPath(); ctx.moveTo(0, b.r * 0.6); ctx.bezierCurveTo(-b.r * 1.1, -b.r * 0.1, -b.r * 0.5, -b.r * 0.9, 0, -b.r * 0.35); ctx.bezierCurveTo(b.r * 0.5, -b.r * 0.9, b.r * 1.1, -b.r * 0.1, 0, b.r * 0.6); ctx.fill();
    } else if (k === 'milk') {                   // a drop of milk, its tail behind it
      ctx.rotate(a);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(-b.r * 2.2, 0); ctx.quadraticCurveTo(-b.r * 0.4, -b.r * 1.05, b.r, 0); ctx.quadraticCurveTo(-b.r * 0.4, b.r * 1.05, -b.r * 2.2, 0); ctx.fill();
      ctx.strokeStyle = rgba('#cbd5e1', 0.9); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(b.r * 0.1, -b.r * 0.35, b.r * 0.25, 0, TAUx); ctx.fill();
    } else if (k === 'snowflake') {               // a snowflake, spinning, every arm branched
      ctx.rotate((b.spin || 0) + t * 3);
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const q = i * TAUx / 6, c = Math.cos(q), s = Math.sin(q), L = b.r * 1.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(c * L, s * L);
        for (const f of [0.45, 0.72]) for (const sd of [-1, 1]) { const q2 = q + sd * 0.7; ctx.moveTo(c * L * f, s * L * f); ctx.lineTo(c * L * f + Math.cos(q2) * L * 0.3, s * L * f + Math.sin(q2) * L * 0.3); }
        ctx.stroke(); }
      ctx.strokeStyle = rgba(b.col, 0.8); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.4, 0, TAUx); ctx.stroke();
    } else if (k === 'note') {                    // a note off the pipe or the drum
      ctx.rotate(Math.sin(t * 6 + b.x * 0.02) * 0.25);
      noteGlyph(b.r * 0.8, '#f8fafc');
      ctx.strokeStyle = rgba(b.col, 0.9); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, b.r * 0.8, b.r * 0.58, -0.4, 0, TAUx); ctx.stroke();
    } else { ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAUx); ctx.fill(); ctx.strokeStyle = b.col; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore();
  };

  // ------------------------------------------------------------- the frozen lake
  let LAKE = null, LAKE_K = '';
  function bakeLake(x0, y0, w, h) {
    const k = 0.5, c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d'); g.scale(k, k);
    const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.62);
    gr.addColorStop(0, 'rgba(14,90,140,0.5)'); gr.addColorStop(0.6, 'rgba(25,110,160,0.32)'); gr.addColorStop(1, 'rgba(200,230,250,0.2)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {                 // deep patches: darker, where it is thickest under
      const x = Hh(i + 900) * w, y = Hh(i + 940) * h, r = 60 + Hh(i + 980) * 200;
      const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(3,40,70,0.22)'); d.addColorStop(1, 'rgba(3,40,70,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.strokeStyle = 'rgba(224,242,254,0.22)'; g.lineWidth = 1.4; g.lineCap = 'round';   // old cracks in the ice
    for (let i = 0; i < 30; i++) {
      let x = Hh(i + 600) * w, y = Hh(i + 640) * h, a = Hh(i + 680) * TAUx;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { a += (Hh(i * 7 + s) - 0.5) * 1.2; x += Math.cos(a) * 40; y += Math.sin(a) * 40; g.lineTo(x, y); if (s === 3) { g.moveTo(x, y); g.lineTo(x + Math.cos(a + 1.2) * 30, y + Math.sin(a + 1.2) * 30); g.moveTo(x, y); } }
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 6;                       // long sheens, as if a light were low across it
    for (let i = 0; i < 9; i++) { const x = Hh(i + 300) * w, y = Hh(i + 330) * h; g.beginPath(); g.moveTo(x - 140, y + 40); g.lineTo(x + 140, y - 40); g.stroke(); }
    g.fillStyle = 'rgba(241,247,255,0.85)';                                          // snow drifted in along the shore
    for (let i = 0; i < 160; i++) { const side = i % 4, u = Hh(i + 1200), d = Hh(i + 1300) * 40, rr = 20 + Hh(i + 1400) * 46;
      const [x, y] = side === 0 ? [u * w, d] : side === 1 ? [u * w, h - d] : side === 2 ? [d, u * h] : [w - d, u * h];
      g.beginPath(); g.ellipse(x, y, rr, rr * 0.55, 0, 0, TAUx); g.fill(); }
    LAKE = c;
  }
  window.fsArtLake = function (t) {
    const x0 = arena.x0, y0 = arena.y0, w = arena.x1 - arena.x0, h = arena.y1 - arena.y0, key = w + 'x' + h;
    if (LAKE_K !== key) { bakeLake(x0, y0, w, h); LAKE_K = key; }
    ctx.save(); ctx.drawImage(LAKE, x0, y0, w, h);
    ctx.globalCompositeOperation = 'lighter';           // glints that wander across the ice
    for (let i = 0; i < 36; i++) { const x = x0 + Hh(i + 50) * w, y = y0 + Hh(i + 90) * h, tw = Math.max(0, Math.sin(t * 1.3 + i * 2.1)); if (tw < 0.7) continue;
      ctx.fillStyle = `rgba(255,255,255,${(tw - 0.7) * 2.6})`; ctx.fillRect(x - 1, y - 1, 2, 2); }
    ctx.restore();
  };
})();

/* ---------------- fs-haul.js ---------------- */
/* THE FIRST SNOW: THE HAUL (batch 7 of the art drop).
     fsArtGift(d)              a present (THE FAITHFUL's) or kindling (THE THAW's) on the floor
     fsArtCargo(kindling, s)   one piece of cargo, at the origin, scale s (the line and the floor use it)
     fsArtLine(L, t)           the line behind the hull: a tinsel rope, the cargo strung along it
     fsArtChimney(C, t, warn)  where it goes: the Legion's tree for presents, a fire for kindling
     fsArtHaulHud(t)           the line's worth, and a pointer to the chimney (screen space)
   World space unless it says otherwise. */
(function () {
  const TAUx = Math.PI * 2, Hh = i => hlHash(i);
  const PAPERS = [['#b91c1c', '#fde68a'], ['#15803d', '#f8fafc'], ['#1d4ed8', '#e2e8f0'], ['#7e22ce', '#fbbf24'], ['#0f766e', '#fecaca'], ['#c2410c', '#fef3c7']];
  const kindlingNow = () => typeof Haul !== 'undefined' && Haul.cargo === 'kindling';

  // ------------------------------------------------------------- one piece
  function present(s, seed) {
    const [paper, rib] = PAPERS[Math.abs(seed | 0) % PAPERS.length];
    ctx.save(); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-9, 4, 18, 5);                         // its side, in shadow
    ctx.fillStyle = paper; ctx.fillRect(-9, -8, 18, 13);                                    // its top
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(-9, -8, 18, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-9, 5, 18, 4);
    ctx.fillStyle = rib; ctx.fillRect(-1.8, -8, 3.6, 17); ctx.fillRect(-9, -3, 18, 3.4);
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-1.8, -8, 1, 17);
    ctx.fillStyle = rib;                                                                     // the bow
    ctx.beginPath(); ctx.ellipse(-3.6, -2.6, 3.8, 2.3, -0.5, 0, TAUx); ctx.ellipse(3.6, -2.6, 3.8, 2.3, 0.5, 0, TAUx); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(-3.2, -2.4, 1.5, 0.9, -0.5, 0, TAUx); ctx.ellipse(3.2, -2.4, 1.5, 0.9, 0.5, 0, TAUx); ctx.fill();
    ctx.fillStyle = 'rgba(241,247,255,0.85)'; ctx.beginPath(); ctx.ellipse(5, -7.4, 3.2, 1.3, 0, 0, TAUx); ctx.fill();   // a little snow on its lid
    ctx.strokeStyle = 'rgba(2,6,23,0.75)'; ctx.lineWidth = 0.8; ctx.strokeRect(-9, -8, 18, 17); ctx.beginPath(); ctx.moveTo(-9, 5); ctx.lineTo(9, 5); ctx.stroke();
    ctx.restore();
  }
  function kindling(s, seed, t) {
    ctx.save(); ctx.scale(s, s); ctx.rotate(((seed | 0) % 5 - 2) * 0.12);
    ctx.lineCap = 'round';
    for (const [o, a, c] of [[-4.2, -0.18, '#78350f'], [0, 0.06, '#92400e'], [4.2, -0.08, '#7c2d12'], [-1.6, 0.25, '#a16207']]) {
      ctx.save(); ctx.rotate(a);
      ctx.strokeStyle = c; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-10, o); ctx.lineTo(10, o); ctx.stroke();
      ctx.strokeStyle = 'rgba(253,230,138,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-9, o - 1); ctx.lineTo(9, o - 1); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(10, o, 1.4, 0, TAUx); ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = '#d6b98a'; ctx.lineWidth = 1.6;                                        // the twine round its middle
    ctx.beginPath(); ctx.moveTo(-1, -7); ctx.lineTo(1, 7); ctx.moveTo(1.5, -7); ctx.lineTo(3.5, 7); ctx.stroke();
    const ember = 0.6 + 0.4 * Math.sin((t || uiTime) * 6 + seed);                          // a glowing end
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(10, 0, 9, '#fb923c', 0.4 * ember); ctx.restore();
    ctx.lineCap = 'butt'; ctx.restore();
  }
  window.fsArtCargo = function (k, s, seed) { if (k) kindling(s, seed || 0, uiTime); else present(s, seed || 0); };

  // ---------------------------------------------------------- on the floor
  window.fsArtGift = function (d) {
    const k = kindlingNow(), seed = Math.floor((d.x * 7 + d.y * 13) % 997), hop = Math.max(0, Math.sin(d.t * 2.2)) * 3;
    ctx.save(); ctx.translate(d.x, d.y);
    ctx.fillStyle = 'rgba(2,6,23,0.38)'; ctx.beginPath(); ctx.ellipse(1.5, 10, 11 - hop, 3.4, 0, 0, TAUx); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    drawGlow(0, 2, 26, k ? '#fb923c' : '#fde68a', 0.22 + 0.08 * Math.sin(d.t * 3)); ctx.restore();
    ctx.globalAlpha *= d.loose ? 0.5 + 0.5 * Math.abs(Math.sin(d.t * 8)) : 1;              // knocked loose: blinking, to be caught up again
    ctx.translate(0, -hop); ctx.rotate(Math.sin(d.t * 2) * 0.1);
    fsArtCargo(k, 1.05, seed);
    if (d.loose) { ctx.strokeStyle = rgba(k ? '#fb923c' : '#fde68a', 0.8); ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -d.t * 20; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAUx); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  };

  // ------------------------------------------------------------- the line
  window.fsArtLine = function (L, t) {
    if (!L.length) return;
    const k = kindlingNow(), col = k ? '#fb923c' : '#fde68a';
    ctx.save();
    // the rope: a sagging tinsel line from the hull through each piece, sparkling along its length
    const pts = [[P.x, P.y]].concat(L.map(s => [s.x, s.y]));
    const rope = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + 5 + Math.sin(t * 3 + i) * 1.5; ctx.quadraticCurveTo(mx, my, b[0], b[1]); } };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    rope(); ctx.strokeStyle = 'rgba(2,6,23,0.35)'; ctx.lineWidth = 4; ctx.translate(2, 3); ctx.stroke(); ctx.translate(-2, -3);
    rope(); ctx.strokeStyle = rgba(col, 0.55); ctx.lineWidth = 2.6; ctx.stroke();
    rope(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]); ctx.lineDashOffset = -t * 30; ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < pts.length; i++) { const tw = Math.max(0, Math.sin(t * 5 + i * 1.7)); if (tw > 0.6) drawGlow((pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2 + 5, 9, '#ffffff', (tw - 0.6) * 1.5); }
    ctx.restore();
    // the cargo, last first so the nearest sits on top; each sways on the rope
    for (let i = L.length - 1; i >= 0; i--) {
      const s = L[i];
      ctx.save(); ctx.translate(s.x, s.y);
      ctx.fillStyle = 'rgba(2,6,23,0.3)'; ctx.beginPath(); ctx.ellipse(1.5, 8, 9, 3, 0, 0, TAUx); ctx.fill();
      ctx.rotate(Math.sin(t * 3 + i * 0.7) * 0.22);
      fsArtCargo(k, 0.85 + 0.08 * Math.sin(i * 1.3), i * 3 + 1);
      ctx.restore();
    }
    ctx.restore();
  };

  // ----------------------------------------------------------- the chimney
  function legionTree(t, on) {
    // a snowy fir from above: tiers of boughs, snow on them, lights, the star at its crown
    ctx.fillStyle = 'rgba(2,6,23,0.4)'; ctx.beginPath(); ctx.ellipse(6, 8, 50, 44, 0, 0, TAUx); ctx.fill();
    for (let tier = 0; tier < 4; tier++) {
      const R = 46 - tier * 10, n = 9 + (3 - tier) * 2, rot = tier * 0.35;
      ctx.fillStyle = ['#0b3b24', '#0f4a2c', '#14583a', '#196b45'][tier];
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAUx, rr = i % 2 ? R * 0.72 : R; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(241,247,255,0.85)';                                            // snow along the bough tips
      for (let i = 0; i < n; i++) { const a = rot + i / n * TAUx; ctx.beginPath(); ctx.ellipse(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, R * 0.14, R * 0.06, a, 0, TAUx); ctx.fill(); }
    }
    const bc = ['#ef4444', '#fde68a', '#38bdf8', '#a3e635'];                                // its lights, chasing round
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAUx * 2.1, rr = 8 + (i / 18) * 34, on2 = 0.4 + 0.6 * Math.max(0, Math.sin(t * 4 - i * 0.6)), c = bc[i % 4];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(Math.cos(a) * rr, Math.sin(a) * rr, 7, c, 0.5 * on2); ctx.restore();
      ctx.fillStyle = rgba(c, 0.6 + 0.4 * on2); ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.8, 0, TAUx); ctx.fill(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, on ? 34 : 22, '#fde68a', on ? 0.7 : 0.4); ctx.restore();
    ctx.fillStyle = '#fde68a'; ctx.beginPath();                                             // the star
    for (let k = 0; k < 10; k++) { const q = -Math.PI / 2 + t * 0.6 + k * Math.PI / 5, rd = k % 2 ? 3.4 : 8.5; ctx.lineTo(Math.cos(q) * rd, Math.sin(q) * rd); }
    ctx.closePath(); ctx.fill();
  }
  function hearth(t, on) {
    // a fire in a ring of stones, waiting for wood: low when empty, roaring when the line comes in
    ctx.fillStyle = 'rgba(2,6,23,0.45)'; ctx.beginPath(); ctx.ellipse(4, 6, 44, 36, 0, 0, TAUx); ctx.fill();
    ctx.fillStyle = '#1c130c'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAUx); ctx.fill();
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAUx; ctx.fillStyle = ['#64748b', '#475569', '#94a3b8'][i % 3];
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 33, Math.sin(a) * 33, 7.5, 5.5, a, 0, TAUx); ctx.fill();
      ctx.fillStyle = 'rgba(241,247,255,0.8)'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 33 - 1, Math.sin(a) * 33 - 2.5, 4.5, 1.8, a, 0, TAUx); ctx.fill(); }
    ctx.strokeStyle = '#3b2415'; ctx.lineWidth = 6; ctx.lineCap = 'round';                  // logs, crossed
    for (const a of [0.3, 1.9, 3.5, 5.0]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); ctx.lineTo(Math.cos(a + Math.PI) * 8, Math.sin(a + Math.PI) * 8); ctx.stroke(); }
    ctx.lineCap = 'butt';
    const h = on ? 1 : 0.55;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, 70 * h, '#fb923c', 0.55); drawGlow(0, 0, 30 * h, '#fde68a', 0.6); ctx.restore();
    for (let i = 0; i < 7; i++) {                                                           // flames, seen from above: tongues licking outward
      const a = i / 7 * TAUx + t * 0.7, f = (0.7 + 0.3 * Math.sin(t * 9 + i * 2)) * h;
      ctx.fillStyle = ['#f97316', '#fbbf24', '#fde68a'][i % 3];
      ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.3) * 6, Math.sin(a - 0.3) * 6);
      ctx.quadraticCurveTo(Math.cos(a) * 26 * f, Math.sin(a) * 26 * f, Math.cos(a + 0.25) * 6, Math.sin(a + 0.25) * 6); ctx.fill();
    }
    ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(0, 0, 6 * h + 2, 0, TAUx); ctx.fill();
    for (let i = 0; i < 6; i++) { const k = (t * 0.8 + i / 6) % 1, a = Hh(i + 7) * TAUx; ctx.fillStyle = `rgba(253,186,116,${1 - k})`; ctx.fillRect(Math.cos(a) * k * 40, Math.sin(a) * k * 40 - k * 20, 2, 2); }
  }
  window.fsArtChimney = function (C, t, warn) {
    const k = kindlingNow(), on = typeof Haul !== 'undefined' && Haul.line.length > 0 && !C.done, col = k ? '#fb923c' : '#fde68a';
    const R = typeof HAUL !== 'undefined' ? HAUL.chimR : 54;
    ctx.save(); ctx.translate(C.x, C.y);
    // the place to bring it: a ring on the snow, its arrows pointing in while there is a line to bring
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, R * 2.4, col, on ? 0.3 : 0.12); ctx.restore();
    const wa = warn ? 0.4 + 0.6 * Math.abs(Math.sin(t * 9)) : 1;
    ctx.globalAlpha *= wa;
    ctx.strokeStyle = rgba(col, on ? 0.95 : 0.45); ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 24;
    ctx.beginPath(); ctx.arc(0, 0, R + 18, 0, TAUx); ctx.stroke(); ctx.setLineDash([]);
    if (on) for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAUx + t * 0.3, d = R + 36 - ((t * 30) % 14);
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a + Math.PI);
      ctx.fillStyle = rgba(col, 0.85); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -6); ctx.lineTo(-1, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha /= wa;
    if (k) hearth(t, on); else legionTree(t, on);
    if (warn) {                                                                              // about to move: say so
      ctx.font = "700 11px 'JetBrains Mono', monospace"; ctx.letterSpacing = '0.14em'; ctx.textAlign = 'center';
      ctx.fillStyle = rgba(col, wa); ctx.fillText('MOVING', 0, -R - 30);
    }
    ctx.restore();
  };

  // ---------------------------------------------------------------- the HUD
  window.fsArtHaulHud = function (t) {
    const n = Haul.line.length, k = kindlingNow(), col = k ? '#fb923c' : '#fde68a';
    const z = camZoom, C = Haul.chim;
    const each = Math.round((HAUL.base + HAUL.per * n) * (1 + wave * 0.05));
    ctx.save();
    // a panel at the foot: what the line is worth, and what has been delivered
    const pw = 300, ph = 54, px = W / 2 - pw / 2, py = H - 92;
    ctx.fillStyle = 'rgba(5,7,12,0.72)'; ctx.beginPath(); roundRect(px, py, pw, ph, 6); ctx.fill();
    ctx.strokeStyle = rgba(col, n ? 0.55 : 0.2); ctx.lineWidth = 1; ctx.beginPath(); roundRect(px, py, pw, ph, 6); ctx.stroke();
    ctx.save(); ctx.translate(px + 30, py + ph / 2); ctx.rotate(Math.sin(t * 2) * 0.1); fsArtCargo(k, 1.15, 3); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = "800 22px 'JetBrains Mono', ui-monospace, monospace"; ctx.fillStyle = n ? col : '#64748b';
    ctx.fillText(n + ' × ' + each, px + 58, py + 26);
    ctx.font = "700 9.5px 'JetBrains Mono', ui-monospace, monospace"; ctx.letterSpacing = '0.14em'; ctx.fillStyle = '#94a3b8';
    ctx.fillText((k ? 'KINDLING' : 'PRESENTS') + ' IN THE LINE', px + 58, py + 42);
    ctx.textAlign = 'right'; ctx.fillStyle = '#cbd5e1'; ctx.fillText('DELIVERED', px + pw - 14, py + 22);
    ctx.font = "800 16px 'JetBrains Mono', ui-monospace, monospace"; ctx.letterSpacing = '0'; ctx.fillStyle = '#f8fafc';
    ctx.fillText(Haul.banked.toLocaleString(), px + pw - 14, py + 42);
    // the chimney off the screen: a pointer at the edge, with its sign in it
    if (C && !C.done) {
      const sx = (C.x - cam.x) * z + W / 2 + cam.sx, sy = (C.y - cam.y) * z + H / 2 + cam.sy, m = 40;
      if (sx < m || sx > W - m || sy < m || sy > H - m) {
        const a = Math.atan2(sy - H / 2, sx - W / 2);
        const kk = Math.min((W / 2 - m) / Math.max(1e-3, Math.abs(Math.cos(a))), (H / 2 - m) / Math.max(1e-3, Math.abs(Math.sin(a))));
        const qx = W / 2 + Math.cos(a) * kk, qy = H / 2 + Math.sin(a) * kk, pulse = 1 + 0.08 * Math.sin(t * 6);
        ctx.save(); ctx.translate(qx, qy);
        ctx.globalCompositeOperation = 'lighter'; drawGlow(0, 0, 30, col, n ? 0.5 : 0.2); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(5,7,12,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 17 * pulse, 0, TAUx); ctx.fill();
        ctx.strokeStyle = rgba(col, n ? 0.95 : 0.5); ctx.lineWidth = 2; ctx.stroke();
        ctx.save(); ctx.scale(0.3, 0.3); if (k) hearth(t, true); else legionTree(t, true); ctx.restore();
        ctx.rotate(a); ctx.fillStyle = rgba(col, n ? 0.95 : 0.5);
        ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(19, -7); ctx.lineTo(19, 7); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  };
})();
