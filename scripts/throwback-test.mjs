/* ===========================================================================
   THROWBACK's test — `npm run test:throwback` (needs Playwright's Chromium)

   In a real browser, against the repo served as the site is:

   1. A save made by today's game, and a cookie, are on the machine.
   2. '/' goes to the throwback, which reads '/' in the address bar, boots
      1.6.4 on today's save, and runs:
        - a crowd of enemies, every one THE AMALGAM, the shots in the air capped;
        - every boss it converts, one at a time, as the old UNWRITTEN: two
          halves, the superbuffed pool, drawn, a death rewinds, a close kills
          the boss the ordinary way;
        - THE UNWRITTEN itself, from the library, with its superbuffed pool.
   3. Nothing it did was kept: localStorage, cookies and IndexedDB are
      exactly as they were, and not one request went to /api/ or esm.sh.
   4. ?noprank is today's game. Past UNTIL, '/' is today's game and the
      throwback sends you back to it.
   ========================================================================= */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { UNTIL } from './throwback-build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { console.log('throwback-test: Playwright is not installed here (npm i -D playwright)'); process.exit(1); }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.opus': 'audio/ogg',
  '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  if (p.startsWith('/api/')) { res.writeHead(503); res.end(); return; }   // the Worker is not here
  const f = join(ROOT, normalize(p).replace(/^(\.\.[\/\\])+/, ''));
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(await readFile(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

let fails = 0;
const ok = (cond, what) => { console.log((cond ? '  ok   ' : '  FAIL ') + what); if (!cond) fails++; };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e && e.stack || e)));
page.on('console', m => { if (m.type() === 'error' && /VOIDRUNNER frame error|TypeError|ReferenceError/.test(m.text())) errors.push(m.text()); });

// what is on the machine, read from a page that runs no game
async function machine() {
  await page.goto(ORIGIN + '/robots.txt');
  return page.evaluate(async () => {
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
    const dbs = indexedDB.databases ? (await indexedDB.databases()).map(d => d.name).sort() : [];
    return { ls, cookie: document.cookie, dbs };
  });
}

console.log('throwback-test: today\'s game makes a save');
await page.goto(ORIGIN + '/?noprank');
await page.waitForFunction(() => typeof Save !== 'undefined' && Save.profile, null, { timeout: 60000 });
await page.waitForTimeout(1500);
ok(!(await page.evaluate(() => typeof THROWBACK_SEAL !== 'undefined')), '?noprank is today\'s game');
await page.evaluate(() => {
  Save.profile.name = Save.profile.name || 'TESTPILOT';
  Save.profile.runs = (Save.profile.runs || 0) + 7; Save.profile.best = Math.max(Save.profile.best || 0, 123456);
  // a long-time player's: everything open, every evolution, today's newest pilot, a look 1.6.4 never had
  try { devUnlockAll(); } catch (e) {}
  try { devUnlockEvo(); } catch (e) {}
  Save.profile.charIdx = CHARS.length - 1;
  Save.profile.skinEquip = 'a-look-from-december';
  Save.writeLocal();
  document.cookie = 'vr_tut=off; Max-Age=86400; Path=/; SameSite=Lax';
});
await page.waitForTimeout(300);
const before = await machine();
ok(Object.keys(before.ls).length > 0, 'a save is on the machine (' + Object.keys(before.ls).length + ' keys)');

// the browser of a player: no webdriver flag, so the gate is live
await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
const asked = [], blocked = new Set();
page.on('request', r => asked.push({ url: r.url(), method: r.method() }));
// ONE POINT OH's first build import()s Fireproof from esm.sh; its frame's policy refuses it (opo-build.mjs)
page.on('requestfailed', r => { if (/csp/i.test(r.failure() && r.failure().errorText || '')) blocked.add(r.url()); });

console.log('throwback-test: \'/\' is the throwback');
await page.goto(ORIGIN + '/');
await page.waitForFunction(() => typeof THROWBACK_SEAL !== 'undefined' && typeof Save !== 'undefined' && Save.profile
                                  && typeof resetGame === 'function', null, { timeout: 60000 });
await page.waitForTimeout(1500);
ok(new URL(page.url()).pathname === '/', 'the address bar reads / (' + page.url() + ')');
ok(await page.evaluate(() => typeof PRANK === 'object' && UNW_POOL === 2200000 * PRANK.bossHp), 'it is 1.6.4, pranked: the pool is ' +
   (await page.evaluate(() => UNW_POOL)).toLocaleString());
ok(await page.evaluate(() => Save.profile.name === 'TESTPILOT' || !!Save.profile.name), 'it read today\'s save (callsign ' +
   (await page.evaluate(() => Save.profile.name)) + ')');
ok(await page.evaluate(() => Save.status === 'local'), 'no database: Save.status is local');
const flown = await page.evaluate(() => {
  Save.profile.gfxSeen = GFX_VER;
  startRun(); if (Tut.card) tutChoose(false);
  for (let i = 0; i < 180; i++) { update(STEP); if (i % 6 === 0) render(); }
  return { state, pilot: CHAR().n, trueEnd: !!Save.profile.trueEnd };
});
ok(flown.state === 'play' && flown.trueEnd, 'a run starts on a long-time player\'s save (' + flown.pilot + ', ' + flown.state + ')');

// run steps without waiting on the clock; render now and then
const step = (secs, draw = 6) => page.evaluate(([secs, draw]) => {
  const n = Math.round(secs / STEP);
  let t0 = performance.now();
  for (let i = 0; i < n; i++) { update(STEP); if (i % draw === 0) render(); }
  return (performance.now() - t0) / n;
}, [secs, draw]);

console.log('throwback-test: every enemy is THE AMALGAM');
// 1.6.4 asks a save from today's game about its effects once (a newer GFX_VER): answered
await page.evaluate(() => { Save.profile.gfxSeen = GFX_VER; });
await page.evaluate(() => {
  Tut.card = false; runAssistNext = false;
  resetGame(); state = 'play';
  RUN.devTalkDue = false; devTalkT = 0;            // 1.6.4's story beat for this save (THE AMALGAM's), held off
  betweenWaves = 1e9; spawnBudget = 0; enemies.length = 0; ebullets.length = 0;
  P.iframe = 1e9;                                  // watching, not dying
  for (const t of ['grunt', 'brute', 'spitter', 'turret', 'swarmer', 'sentinel', 'phaser', 'wraith', 'mimic', 'prism'])
    spawnEnemy(t, P.x + 300 + Math.random() * 300, P.y + (Math.random() - 0.5) * 400);
});
const msCrowd = await step(6);
const crowd = await page.evaluate(() => ({
  amal: enemies.filter(e => !e.dead && e.amal).length,
  plain: enemies.filter(e => !e.dead && !e.amal && !(e.shadow > 0) && e.type !== 'boss').length,
  kids: enemies.filter(e => !e.dead && e.shadow > 0).length,
  shots: ebullets.length, max: PRANK.ebMax, n: enemies.length }));
ok(crowd.amal >= 10 && crowd.plain === 0, 'all ten fight as THE AMALGAM (' + crowd.amal + ' amalgams, ' + crowd.kids + ' of his swarmers)');
ok(crowd.shots > 400 && crowd.shots <= crowd.max, 'the air is full and capped: ' + crowd.shots + ' shots of ' + crowd.max);
ok(crowd.n <= 75, 'his swarmers are capped: ' + crowd.n + ' bodies');
console.log('       one step with all of it, drawn every 6th: ' + msCrowd.toFixed(2) + ' ms');

console.log('throwback-test: every boss is the old UNWRITTEN');
const keys = await page.evaluate(() => Object.keys(BOSSES).filter(k => !PRANK_KEEP.has(k)));
for (const key of keys) {
  const r = await page.evaluate(key => {
    resetGame(); state = 'play';
    RUN.devTalkDue = false; devTalkT = 0;
    betweenWaves = 1e9; spawnBudget = 0; enemies.length = 0; ebullets.length = 0;
    unwritten = null; unwTears = []; unwDeadT = 0;
    RUN.unwrittenDeaths = 0;                       // each death here shortens the next page (attrition)
    const e = spawnEnemy('boss', P.x + 360, P.y, { boss: key });
    bossAlive = true;
    return { hp: e.maxHp };
  }, key);
  await step(4);
  const s = await page.evaluate(key => {
    const u = unwritten;
    if (!u) return { up: false };
    const out = { up: true, prank: !!u.prank, a: u.a.boss, b: u.b.boss, pool: u.maxHp, want: UNW_POOL,
                  shots: ebullets.length, tears: unwTears.length };
    // the wound: one half alone banks, both at once lands
    const hp0 = u.hp;
    damageEnemy(u.a, 1000, false, u.a.x, u.a.y); damageEnemy(u.b, 1000, false, u.b.x, u.b.y);
    out.hurt = u.hp < hp0;
    // a death rewinds to the top of the same fight
    P.iframe = 0; hurtPlayer(1e9, { pure: true });
    out.failed = unwDeadT > 0;
    for (let i = 0; i < 200; i++) update(STEP);
    out.again = !!unwritten && unwritten.prank && unwritten.a.boss === key && unwritten.hp === unwritten.maxHp && P.hp > 0;
    // and closing it, with both halves hit at once, kills the boss the ordinary way
    P.iframe = 1e9;
    unwritten.hp = 1; unwritten.tok = 1e9;
    damageEnemy(unwritten.a, 1e6, false, unwritten.a.x, unwritten.a.y);
    damageEnemy(unwritten.b, 1e6, false, unwritten.b.x, unwritten.b.y);
    update(STEP);
    out.closed = !unwritten && !bossAlive;
    return out;
  }, key);
  ok(s.up && s.prank && s.a === key && s.b === key && s.pool === s.want && s.hurt && s.failed && s.again && s.closed,
     key.padEnd(12) + (s.up ? 'two halves, pool ' + Math.round(s.pool).toLocaleString() + ', ' + s.shots + ' shots, ' +
     s.tears + ' tears; wound ' + s.hurt + ', rewind ' + (s.failed && s.again) + ', close ' + s.closed : 'never became THE UNWRITTEN'));
}

console.log('throwback-test: THE UNWRITTEN itself');
const real = await page.evaluate(() => {
  resetGame(); state = 'play'; P.iframe = 1e9; RUN.unwrittenDeaths = 0; RUN.devTalkDue = false; devTalkT = 0;
  startUnwritten();
  for (let i = 0; i < 240; i++) { update(STEP); if (i % 6 === 0) render(); }
  return { prank: !!unwritten.prank, a: unwritten.a.boss, pool: unwritten.maxHp };
});
ok(!real.prank && real.a === 'unwritten' && real.pool === 2200000 * 5, 'its own fight, pool ' + real.pool.toLocaleString());

await page.evaluate(() => { unwritten = null; quitToMenu && quitToMenu(); });
await page.waitForTimeout(500);
ok(errors.length === 0, 'no errors in the page' + (errors.length ? ':\n' + errors.slice(0, 5).join('\n') : ''));
const seal = await page.evaluate(() => THROWBACK_SEAL.kept);
console.log('       kept from the browser: ' + seal.storage + ' storage writes, ' + seal.cookies + ' cookie writes, ' +
            seal.refused.length + ' requests refused');

console.log('throwback-test: ONE POINT OH\'s copy, in its frame');
await page.goto(ORIGIN + '/robots.txt');
await page.evaluate(() => new Promise(r => {
  const f = document.createElement('iframe');
  f.src = '/onepointoh/first-throwback.html'; f.onload = () => setTimeout(r, 1500);
  document.body.appendChild(f);
}));
const opo = await page.evaluate(() => {
  const w = document.querySelector('iframe').contentWindow;
  w.localStorage.setItem('voidrunner_save_v1', '{"name":"FRAME"}');   // the first build's key, sealed to the lock's
  return { sealed: !!w.THROWBACK_SEAL && !!w.OPO_SEAL, frameKeys: w.THROWBACK_SEAL.kept.storage,
           mine: w.localStorage.getItem('voidrunner_save_v1'), real: localStorage.getItem('voidrunner_opo_save_v1') };
});
ok(opo.sealed && opo.mine === '{"name":"FRAME"}' && opo.real === (before.ls.voidrunner_opo_save_v1 ?? null),
   'both seals run in the frame, and what it writes stays in it (' + opo.frameKeys + ' writes kept)');

console.log('throwback-test: nothing was kept or sent');
const sent = asked.filter(r => { const u = new URL(r.url); if (blocked.has(r.url)) return false;
                                 return /^\/api(\/|$)/.test(u.pathname) || /esm\.sh$/.test(u.hostname) ||
                                   (u.origin === ORIGIN && !['GET', 'HEAD'].includes(r.method)); });
ok(sent.length === 0, 'no request reached /api/ or esm.sh (' + blocked.size + ' refused by ONE POINT OH\'s policy)' + (sent.length ? ': ' + sent.slice(0, 5).map(r => r.method + ' ' + r.url).join(', ') : ''));
const after = await machine();
const lsSame = JSON.stringify(before.ls) === JSON.stringify(after.ls);
ok(lsSame, 'localStorage is exactly as it was' + (lsSame ? '' : ': ' + Object.keys(after.ls).filter(k => before.ls[k] !== after.ls[k]).join(', ')));
ok(before.cookie === after.cookie, 'cookies are exactly as they were (' + after.cookie + ')');
ok(JSON.stringify(before.dbs) === JSON.stringify(after.dbs), 'IndexedDB is exactly as it was (' + after.dbs.join(', ') + ')');

console.log('throwback-test: ?noprank, and past UNTIL');
await page.goto(ORIGIN + '/?noprank');
await page.waitForTimeout(800);
ok(new URL(page.url()).pathname === '/' && !(await page.evaluate(() => typeof THROWBACK_SEAL !== 'undefined')), '?noprank is today\'s game');
const late = await browser.newContext();
await late.addInitScript(until => {
  Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
  const now = Date.now, skew = Date.parse(until) + 3600e3 - now();
  Date.now = () => now() + skew;
}, UNTIL);
const lp = await late.newPage();
await lp.goto(ORIGIN + '/');
await lp.waitForTimeout(800);
ok(new URL(lp.url()).pathname === '/' && !(await lp.evaluate(() => typeof THROWBACK_SEAL !== 'undefined')), 'past UNTIL, / is today\'s game');
await lp.goto(ORIGIN + '/throwback.html?x=1');
await lp.waitForURL(u => new URL(u).pathname === '/', { timeout: 10000 }).catch(() => {});
await lp.waitForTimeout(800);
ok(new URL(lp.url()).pathname === '/' && new URL(lp.url()).search === '?x=1' &&
   !(await lp.evaluate(() => typeof THROWBACK_SEAL !== 'undefined')), 'past UNTIL, the throwback sends you back (' + lp.url() + ')');

await browser.close();
server.close();
console.log(fails ? 'throwback-test: ' + fails + ' FAILED' : 'throwback-test: all good');
process.exit(fails ? 1 : 0);
