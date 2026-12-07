#!/usr/bin/env node
/* ===========================================================================
   THE LOOKS' PICTURES — `node scripts/look-renders.mjs [id …] [--out DIR] [--sheet FILE]`

   ship-looks/<id>.webp is each pack look's picture: the card a pack turns
   over, CUSTOMIZE's tiles, RECENT, the aftermarket's listings. They are drawn
   here by the game itself, so a picture is always the look as it flies:

     1. the game is opened in a headless Chromium (Playwright, which the
        cloud sessions have; elsewhere `npx playwright install chromium`)
        from a tiny static server over this folder, and its art file
        (ship-art.js) loaded
     2. each look is put on its pilot (pilotSkin, as the other player's look
        is drawn) and drawPlayer draws the ship big, alone, on nothing
     3. that drawing is framed by what it covers (no nose or plume cut off at
        an edge), lit with a soft bloom of its own colours (the game's neon
        outline is a stack of strokes that reads as rings without the run's
        post pass), and set on a dark stage lit in its rarity's colour
     4. written at 552 × 456, the size the menu's CSS was laid out for

   With ids it draws only those; --sheet writes them all side by side as one
   PNG to look at. SHIP_SHOT_VER in index.html is what the game asks for the
   pictures by: written there when the repo's own ship-looks/ is redrawn.

   The pack kit (C:/voidrunner-xmas/packs/game) drew the first set, 7 Dec
   2026; this replaced them the same day (the user: "make better cosmetic
   renders").
   ========================================================================= */
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync, statSync, readFileSync, readdirSync } from 'node:fs';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = f => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const OUT = opt('--out') || join(ROOT, 'ship-looks');
const SHEET = opt('--sheet');
const ONLY = args.filter(a => !a.startsWith('--'));

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (e) {
  // installed globally (the cloud sessions' Playwright): require finds it where import does not
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); }
  catch (e2) { console.error('look-renders: needs Playwright (npm i -D playwright, or run where it is installed)'); process.exit(1); }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp',
               '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.opus': 'audio/ogg', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(ROOT, normalize(p).replace(/^(\.\.[\/\\])+/, ''));
  if (p.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{}'); return; }
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(await readFile(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('  page: ' + e.message));
await page.goto(`http://127.0.0.1:${port}/?intro=0`, { waitUntil: 'load' });
await page.waitForFunction(() => typeof ShipLook !== 'undefined' && typeof drawPlayer === 'function', null, { timeout: 30000 });
await page.evaluate(() => { Save.profile.name = 'RENDER'; Save.profile.gfxSeen = GFX_VER; Save.profile.logSeen = LOG_VER; ShipLook.ensureArt(); });
await page.waitForFunction(() => ShipLook.ready(), null, { timeout: 30000 });

/* ------------------------------ in the page ------------------------------ */
await page.evaluate(() => {
  const RAR = { common: '#cbd5e1', rare: '#38bdf8', epic: '#c084fc', legendary: '#fbbf24' };
  const W = 552, H = 456, SS = 2;                 // the picture, and how much bigger it is drawn first
  const RAW = 960;                                // the ship's own square, on the game's canvas
  const ANG = -Math.PI / 2 + 0.52;                // nose up and to the right, as the first set had it
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* The ship alone, as the game draws it wearing `id`, on `bg`. The game's
     canvas is opaque, so the ship is drawn twice, on black and on white: where
     the two agree it covers the floor, where they differ by all of it, it is
     clear (matte). The black one is the light it gives. */
  function ship(it, bg) {
    const ci = CHARS.findIndex(c => c.id === it.hull);
    const keep = { P, pilotSkin, sel: selectedChar, col: COL.player, bul: COL.bullet, t: uiTime };
    const layer = mk(RAW, RAW);
    try {
      selectedChar = ci < 0 ? 0 : ci;
      pilotSkin = { equip: '', doc: null, look: { [it.hull]: { [it.kind]: it.id } } };
      COL.player = skinCol('player', CHAR().col); COL.bullet = skinCol('bullet', CHAR().bullet);
      P = newPlayer();
      const sp = 240;                             // a trail is drawn flying, at cruise
      Object.assign(P, { x: 0, y: 0, ang: ANG, vx: Math.cos(ANG) * sp, vy: Math.sin(ANG) * sp,
                         iframe: 0, down: false, hurtFlash: 0, ghost: 0, dashT: 0 });
      uiTime = 2.4;                               // the same moment of every flicker, each time
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
      ctx.fillStyle = bg; ctx.fillRect(0, 0, RAW, RAW);
      const S = RAW / 70;
      ctx.setTransform(S, 0, 0, S, RAW / 2, RAW / 2);
      drawPlayer();
      ctx.restore();
      layer.getContext('2d').drawImage(cv, 0, 0, RAW, RAW, 0, 0, RAW, RAW);
    } finally {
      P = keep.P; pilotSkin = keep.pilotSkin; selectedChar = keep.sel; COL.player = keep.col; COL.bullet = keep.bul; uiTime = keep.t;
    }
    return layer;
  }
  // how much of the floor the ship covers, pixel by pixel, as black of that alpha (from the two drawings)
  function matte(K, Wt) {
    const k = K.getContext('2d').getImageData(0, 0, RAW, RAW), wd = Wt.getContext('2d').getImageData(0, 0, RAW, RAW).data;
    const kd = k.data, m = new ImageData(RAW, RAW), md = m.data;
    for (let i = 0; i < kd.length; i += 4) {
      const diff = ((wd[i] - kd[i]) + (wd[i + 1] - kd[i + 1]) + (wd[i + 2] - kd[i + 2])) / 765;
      md[i + 3] = Math.max(0, Math.min(255, Math.round((1 - diff) * 255)));
    }
    const c = mk(RAW, RAW); c.getContext('2d').putImageData(m, 0, 0);
    return c;
  }
  // what the drawing covers: its box, over a faint threshold
  function box(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
      const i = (y * c.width + x) * 4;
      if (d[i] + d[i + 1] + d[i + 2] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return x1 < 0 ? { x0: 0, y0: 0, x1: c.width, y1: c.height } : { x0, y0, x1, y1 };
  }
  // the ship's colour, for its bloom: the brightest saturated pixels it has
  function hue(c, fallback) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 7) {
      const a = d[i + 3]; if (a < 120) continue;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mx < 120 || mx - mn < 40) continue;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    }
    return n ? `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})` : fallback;
  }

  window.__renderLook = (id) => {
    const it = SHIP_ART.item(id);
    if (!it) throw new Error('no such look: ' + id);
    const rc = RAR[it.r] || RAR.common;
    const A = ship(it, '#000'), M = matte(A, ship(it, '#fff')), bx = box(A);
    const glow = hue(A, rc);
    const O = mk(W * SS, H * SS), g = O.getContext('2d');
    const w = O.width, h = O.height;

    // the stage: near black, lit from under the ship in its rarity's colour, a floor of faint lines, a vignette
    g.fillStyle = '#04060b'; g.fillRect(0, 0, w, h);
    let rg = g.createRadialGradient(w * 0.5, h * 0.56, 0, w * 0.5, h * 0.56, w * 0.62);
    rg.addColorStop(0, rc + '40'); rg.addColorStop(0.45, rc + '14'); rg.addColorStop(1, rc + '00');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    g.save();
    g.globalAlpha = 0.07; g.strokeStyle = rc; g.lineWidth = SS;
    for (let i = -12; i <= 12; i++) {                       // the floor's lines, toward a point above the picture
      g.beginPath(); g.moveTo(w * 0.5 + i * w * 0.012, h * 0.1); g.lineTo(w * 0.5 + i * w * 0.16, h * 1.1); g.stroke();
    }
    for (let j = 0; j < 9; j++) { const y = h * (0.62 + Math.pow(j / 8, 1.7) * 0.4); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.restore();
    if (it.r === 'legendary' || it.r === 'epic') {          // the rare ones: rays from behind
      g.save(); g.translate(w * 0.5, h * 0.5); g.globalCompositeOperation = 'lighter';
      const n = it.r === 'legendary' ? 14 : 9;
      for (let i = 0; i < n; i++) {
        g.rotate(Math.PI * 2 / n);
        const lg = g.createLinearGradient(0, 0, 0, -h * 0.8);
        lg.addColorStop(0, rc + '00'); lg.addColorStop(0.25, rc + (it.r === 'legendary' ? '22' : '14')); lg.addColorStop(1, rc + '00');
        g.fillStyle = lg; g.beginPath(); g.moveTo(-w * 0.012, 0); g.lineTo(-w * 0.05, -h * 0.8); g.lineTo(w * 0.05, -h * 0.8); g.lineTo(w * 0.012, 0); g.fill();
      }
      g.restore();
    }
    const vg = g.createRadialGradient(w * 0.5, h * 0.5, h * 0.35, w * 0.5, h * 0.5, w * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);

    // the ship, framed by what it covers: 76% of the width or 80% of the height at most, a little above the middle
    const bw = bx.x1 - bx.x0, bh = bx.y1 - bx.y0;
    const k = Math.min(w * 0.76 / bw, h * 0.8 / bh);
    const cx = (bx.x0 + bx.x1) / 2, cy = (bx.y0 + bx.y1) / 2;
    const put = (alpha, filter, op, src) => {
      g.save(); g.globalAlpha = alpha; g.filter = filter || 'none'; g.globalCompositeOperation = op || 'lighter';
      g.setTransform(k, 0, 0, k, w * 0.5 - cx * k, h * 0.47 - cy * k);
      g.drawImage(src || A, 0, 0); g.restore();
    };
    // a shadow on the floor
    g.save(); g.globalAlpha = 0.55; g.fillStyle = '#000';
    g.filter = `blur(${Math.round(16 * SS)}px)`; g.beginPath();
    g.ellipse(w * 0.5, h * 0.9, bw * k * 0.36, h * 0.035, 0, 0, Math.PI * 2); g.fill(); g.restore();
    // the bloom: wide and soft in the ship's colour (so a pale hull does not blow out white), then close in its own light
    const T = mk(RAW, RAW), tg = T.getContext('2d');
    tg.drawImage(M, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = glow; tg.fillRect(0, 0, RAW, RAW);
    put(0.55, `blur(${Math.round(36 * SS)}px)`, 'lighter', T);
    put(0.45, `blur(${Math.round(10 * SS)}px)`);
    put(1, 'none', 'source-over', M);       // the floor under the ship, put out
    put(1);                                 // and the ship's own light
    // a tint of its own colour over the bloom's middle
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.12;
    const cg = g.createRadialGradient(w * 0.5, h * 0.47, 0, w * 0.5, h * 0.47, w * 0.4);
    cg.addColorStop(0, glow); cg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = cg; g.fillRect(0, 0, w, h); g.restore();

    // down to size, smoothly
    const F = mk(W, H), f = F.getContext('2d');
    f.imageSmoothingEnabled = true; f.imageSmoothingQuality = 'high';
    f.drawImage(O, 0, 0, W, H);
    return { webp: F.toDataURL('image/webp', 0.92), png: F.toDataURL('image/png') };
  };
  window.__lookIds = () => Object.keys(SHIP_ART.items ? SHIP_ART.items() : {});
});

/* ------------------------------- the looks ------------------------------- */
const catalog = readFileSync(join(ROOT, 'src', 'pack-items.js'), 'utf8');
const all = [...catalog.matchAll(/L\('(skin|wing|trail)',\s*'([a-z0-9-]+)'/g)].map(m => m[2]);
const ids = ONLY.length ? ONLY : all;
const pngs = [];
for (const id of ids) {
  const r = await page.evaluate(id => window.__renderLook(id), id).catch(e => ({ err: e.message }));
  if (r.err) { console.error('  ' + id + ': ' + r.err); continue; }
  await writeFile(join(OUT, id + '.webp'), Buffer.from(r.webp.split(',')[1], 'base64'));
  pngs.push([id, r.png]);
  console.log('  ' + id);
}
if (SHEET && pngs.length) {
  const sheet = await page.evaluate(async list => {
    const cols = Math.min(5, list.length), rows = Math.ceil(list.length / cols), tw = 276, th = 228;
    const c = document.createElement('canvas'); c.width = cols * tw; c.height = rows * th;
    const g = c.getContext('2d');
    for (let i = 0; i < list.length; i++) {
      const im = new Image(); im.src = list[i][1]; await im.decode();
      g.drawImage(im, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
      g.fillStyle = '#fff'; g.font = '700 11px monospace'; g.fillText(list[i][0], (i % cols) * tw + 6, Math.floor(i / cols) * th + 14);
    }
    return c.toDataURL('image/png');
  }, pngs);
  await writeFile(SHEET, Buffer.from(sheet.split(',')[1], 'base64'));
  console.log('sheet: ' + SHEET);
}
await browser.close();
server.close();

// the pictures' version: what the game asks for them by (SHIP_SHOT_VER in index.html)
const hash = createHash('sha256');
for (const f of readdirSync(join(ROOT, 'ship-looks')).sort()) hash.update(readFileSync(join(ROOT, 'ship-looks', f)));
const ver = hash.digest('hex').slice(0, 10);
if (normalize(OUT) === normalize(join(ROOT, 'ship-looks'))) {
  const html = join(ROOT, 'index.html'), src = readFileSync(html, 'utf8');
  const next = src.replace(/const SHIP_SHOT_VER = '[0-9a-f]*';/, `const SHIP_SHOT_VER = '${ver}';`);
  if (next !== src) await writeFile(html, next);
}
console.log('SHIP_SHOT_VER = ' + ver);
