/* ===========================================================================
   THROWBACK — `node scripts/throwback-build.mjs` (a one-day prank)

   For one day the game is 1.6.4 again (14 Oct 2026, 485315e: the last build
   with the first UNWRITTEN), with every boss superbuffed and turned into that
   UNWRITTEN, and every enemy turned into THE AMALGAM. Nothing a player does
   in it is kept, and nothing is sent to the Worker.

   How it is served: the gate at the top of index.html sends '/' to
   throwback.html until UNTIL (below, and in the gate: the two must agree).
   throwback.html puts '/' back in the address bar. After UNTIL the gate does
   nothing and throwback.html sends anyone still on it back to '/', so the
   prank ends by itself even if nobody deploys again. ?noprank skips it.

   This writes, from 485315e:

     throwback.html                    1.6.4's index.html, sealed and pranked
     onepointoh/first-throwback.html   ONE POINT OH's copy, sealed the same way
     hl-art-throwback.js               1.6.4's ALL HALLOWS art
     music/manifest-throwback.json     1.6.4's music manifest (one cover renamed since)

   scripts/throwback/seal.js is the seal (what keeps saves and the Worker
   safe) and scripts/throwback/prank.js the prank; the patches below are
   every other change made to 1.6.4, each found exactly once.

     node scripts/throwback-build.mjs            write the files
     node scripts/throwback-build.mjs --check    the files are what this writes

   Taking it down: delete the gate in index.html and the four files above (or
   just let UNTIL pass).
   ========================================================================= */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FROM = '485315e';                           // 1.6.4, 14 Oct 2026
export const UNTIL = '2026-12-11T17:00:00Z';             // the end of the day (11 AM in Chicago)
const SEAL = join(ROOT, 'scripts', 'throwback', 'seal.js');
const PRANK = join(ROOT, 'scripts', 'throwback', 'prank.js');

const git = path => execFileSync('git', ['show', FROM + ':' + path],
  { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).replace(/\r\n/g, '\n');

function sealText() {
  const s = readFileSync(SEAL, 'utf8');
  if (!s.includes('__THROWBACK_UNTIL__')) throw new Error('throwback-build: the seal has no UNTIL to fill in');
  if (s.includes('</script')) throw new Error('throwback-build: the seal would end its own script tag');
  return s.replace('__THROWBACK_UNTIL__', UNTIL);
}

function patch(text, edits, what) {
  for (const [find, repl, why] of edits) {
    const n = text.split(find).length - 1;
    if (n !== 1) throw new Error('throwback-build: ' + what + ': "' + why + '" found ' + n + ' times, not once');
    text = text.replace(find, () => repl);
  }
  return text;
}

const T = '   // THROWBACK';
export function buildPage(html) {
  const seal = sealText();
  const prank = readFileSync(PRANK, 'utf8');
  return patch(html, [
    ['<meta charset="utf-8">\n',
     '<meta charset="utf-8">\n<!-- THROWBACK: 1.6.4 for a day (scripts/throwback-build.mjs). Its seal runs first: nothing here is kept or sent. -->\n' +
     '<script>\n' + seal + '</script>\n', 'the seal, first'],
    ['const BOSSES = {\n', prank + 'const BOSSES = {\n', 'the prank, ahead of BOSSES'],
    // 1. superbuffed
    ['  e.hp = e.maxHp;\n  // Set at spawn, not lazily in the AI',
     '  if (type === \'boss\') { e.maxHp *= PRANK.bossHp; e.dmg *= PRANK.bossDmg; }' + T + ': superbuffed\n' +
     '  e.hp = e.maxHp;\n  // Set at spawn, not lazily in the AI', 'boss health and damage'],
    ['const UNW_POOL = 2200000;', 'const UNW_POOL = 2200000 * PRANK.bossHp;' + T + ': superbuffed', 'the pool'],
    ['  const rage = Math.min(2.3, 1 + u.t / 65);',
     '  const rage = Math.min(2.3, 1 + u.t / 65) * PRANK.bossRage;' + T + ': superbuffed', 'the rage'],
    // 2. every boss the old UNWRITTEN
    ['  if (e.amalPart) return;\n  const frac = e.hp / e.maxHp;',
     '  if (e.amalPart) return;\n  if (prankBoss(e, dt)) return;' + T + ': the old UNWRITTEN has it\n  const frac = e.hp / e.maxHp;', 'the boss shell'],
    ['  if (e.boss === \'unwritten\' && unwritten) {',
     '  if (unwritten && (e === unwritten.a || e === unwritten.b)) {' + T + ': any boss can be its halves', 'the wound'],
    ['    const unwCut = boss.boss === \'unwritten\'',
     '    const unwCut = unwritten && (boss === unwritten.a || boss === unwritten.b)' + T, 'the boss bar'],
    ['  if (e.boss === \'unwritten\' || e.boss === \'amalgam\' || e.boss === \'onepointoh\') return false;',
     '  if (unwritten && (e === unwritten.a || e === unwritten.b)) return false;' + T + '\n' +
     '  if (e.boss === \'unwritten\' || e.boss === \'amalgam\' || e.boss === \'onepointoh\') return false;', 'THE HACKER'],
    ['function unwRewind() {\n  restorePlayer(unwSnap);',
     'function unwRewind() {\n  if (unwritten && unwritten.prank) { prankRewind(); return; }' + T + '\n  restorePlayer(unwSnap);', 'the rewind'],
    ['function unwWin() {\n  const u = unwritten;\n  if (!u) return;\n',
     'function unwWin() {\n  const u = unwritten;\n  if (!u) return;\n  if (u.prank) { prankWin(u); return; }' + T + '\n', 'the close'],
    ['    if (unwritten && (e === unwritten.a || e === unwritten.b)) continue;',
     '    if (unwritten && !unwritten.prank && (e === unwritten.a || e === unwritten.b)) continue;' + T + ': drawn as itself', 'the body'],
    ['  unwSheet(u.a, u, u.aHitT);\n  unwSheet(u.b, u, u.bHitT);',
     '  if (!u.prank) { unwSheet(u.a, u, u.aHitT); unwSheet(u.b, u, u.bHitT); }\n  else prankOpenGlow(u);' + T, 'the paper'],
    // 3. every enemy THE AMALGAM
    ['    } else if (e.stagger > 0 && e.type !== \'boss\') {\n      if (bladeStaggerTick(e, dt)) continue;\n    } else switch (e.type) {',
     '    } else if (e.stagger > 0 && e.type !== \'boss\') {\n      if (bladeStaggerTick(e, dt)) continue;\n' +
     '    } else if (prankAmalOk(e)) {' + T + ': every enemy is THE AMALGAM\n      prankAmal(e, dt, TG, ux, uy);\n' +
     '    } else switch (e.type) {', 'the enemies'],
    // and the seal's other half: what 1.6.4 reaches for that is not October's any more
    ['    if (location.protocol === \'file:\') { Save.status = \'local\'; return; }',
     '    Save.status = \'local\'; return;' + T + ': no database, nothing kept', 'Fireproof'],
    ['    fetch(MUSIC_DIR + \'manifest.json\', { cache: \'no-cache\' })',
     '    fetch(MUSIC_DIR + \'manifest-throwback.json\', { cache: \'no-cache\' })', 'the music'],
    ['  el.src = \'hl-art.js?v=\' + HL_ART_VER;', '  el.src = \'hl-art-throwback.js?v=\' + HL_ART_VER;', 'the ALL HALLOWS art'],
    ['const OPO_COPY_URL = \'onepointoh/first.html\';', 'const OPO_COPY_URL = \'onepointoh/first-throwback.html\';', 'ONE POINT OH']
  ], 'throwback.html');
}

export function buildOpo(first) {
  return patch(first, [
    ['<script src="seal.js"></script>\n',
     '<!-- THROWBACK (scripts/throwback-build.mjs): this frame\'s storage is kept in memory, ahead of the seal -->\n' +
     '<script>\n' + sealText() + '</script>\n<script src="seal.js"></script>\n', 'the seal']
  ], 'onepointoh/first-throwback.html');
}

export function buildManifest(json) {
  const out = patch(json, [['"covers/amalgam-1e3c1a.webp"', '"covers/amalgam-cab469.webp"', 'THE AMALGAM\'s cover']],
                    'music/manifest-throwback.json');
  // every file it names is still in music/
  const missing = [];
  JSON.stringify(JSON.parse(out), (k, v) => {
    if ((k === 'f' || k === 'cover') && typeof v === 'string' && !existsSync(join(ROOT, 'music', v))) missing.push(v);
    return v;
  });
  if (missing.length) throw new Error('throwback-build: the manifest names files music/ no longer has: ' + missing.join(', '));
  return out;
}

export function outputs() {
  return {
    'throwback.html': buildPage(git('index.html')),
    'onepointoh/first-throwback.html': buildOpo(readFileSync(join(ROOT, 'onepointoh', 'first.html'), 'utf8')),
    'hl-art-throwback.js': git('hl-art.js'),
    'music/manifest-throwback.json': buildManifest(git('music/manifest.json'))
  };
}

// the gate at the top of index.html must close when the seal does
export function gateUntil() {
  const m = /var UNTIL = '([^']+)';\s*\/\/ THROWBACK/.exec(readFileSync(join(ROOT, 'index.html'), 'utf8'));
  return m ? m[1] : null;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let out;
  try { out = outputs(); }
  catch (e) {
    console.log(/not a valid object|unknown revision|bad revision|Command failed/.test(String(e.message))
      ? 'throwback-build: ' + FROM + ' is not in this checkout (git fetch --unshallow)' : e.message);
    process.exit(1);
  }
  const gate = gateUntil();
  if (gate !== UNTIL) { console.log('throwback-build: index.html\'s gate says ' + gate + ', the seal ' + UNTIL); process.exit(1); }
  if (process.argv.includes('--check')) {
    const bad = Object.keys(out).filter(f => !existsSync(join(ROOT, f)) || readFileSync(join(ROOT, f), 'utf8') !== out[f]);
    if (bad.length) { console.log('throwback-build: not what this writes: ' + bad.join(', ')); process.exit(1); }
    console.log('throwback-build: the four files are ' + FROM + ', sealed and pranked, until ' + UNTIL);
    process.exit(0);
  }
  for (const [f, s] of Object.entries(out)) {
    writeFileSync(join(ROOT, f), s);
    console.log('throwback-build: wrote ' + f + ' (' + Math.round(s.length / 1024) + ' KB)');
  }
}
