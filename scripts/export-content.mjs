#!/usr/bin/env node
/* ===========================================================================
   THE CONTENT, EXPORTED — `node scripts/export-content.mjs --out DIR`

   The Steam port (STEAM-PLAN.md, §3) reads the game's content from JSON made
   here, never retyped: the pilots, the enemies, the bosses, the sectors, the
   cards, the shop, the codex and the tales. It is read out of the live engine
   (scripts/lib/game-vm.mjs), so what is exported is what the web game plays.

   A function in a table cannot be JSON. Two kinds are written instead:
     { "$ref": "bossWarden" }        a named function of the game's (a boss's AI,
                                     ported by hand, found under that name)
     { "$src": "p => p.dmg *= 1.22" } an inline one (a card's effect), its source
                                     kept beside its figures for the port to read
   A Set becomes an array. Nothing is timestamped, so exporting twice from the
   same commit writes the same bytes, and a re-export shows only what changed.

   The music, voice and effects manifests are copied as they are, and
   meta.json names the commit the export was made from.
   ========================================================================= */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadGame } from './lib/game-vm.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const OUT = opt('--out');
if (!OUT) { console.error('usage: node scripts/export-content.mjs --out DIR'); process.exit(2); }

/* Each file, and the expression in the game's own scope that makes it. */
const FILES = {
  'pilots.json':       'CHARS',
  'enemies.json':      '({ types: ETYPE, event: Object.keys(FS_ETYPES) })',
  'bosses.json':       'BOSSES',
  'stages.json':       '({ main: STAGES, fracture: ALT_STAGES, loopWaves: LOOP_WAVES })',
  'cards.json':        '({ rarity: RARITY, cards: UPGRADES, fusionColour: FUSION_COL, fusions: FUSIONS,' +
                       '   doctrines: DOCTRINES, v2: { slots: V2_SLOTS, cards: V2_CARDS, spares: V2_SPARES } })',
  'shop.json':         'SHOP_SVC',
  'v2.json':           'V2',
  'malware.json':      'MALWARE',
  'books.json':        'BOOKS',
  'signs.json':        'SIGNS',
  'achievements.json': '({ acts: ACH_ACTS, goals: ACHIEVEMENTS })',
  'codex.json':        '({ enemies: CODEX_E, upgrades: CODEX_UP, bosses: CODEX_B })',
  'tales.json':        'TALE_TEXT',
  'engine.json':       '({ step: STEP, stepsPerFrame: STEPS_PER_FRAME, accMax: ACC_MAX, world: WORLD,' +
                       '   bulletMax: BULLET_MAX, colours: COL })',
};
const COPIES = { 'music/manifest.json': 'music-manifest.json', 'voice/manifest.json': 'voice-manifest.json',
                 'sfx/manifest.json': 'sfx-manifest.json' };

const g = loadGame(path.join(ROOT, 'index.html'));
g.run(`globalThis.__exportJSON = v => {
  const seen = new WeakSet();
  return JSON.stringify(v, function (k, x) {
    if (typeof x === 'function') {
      const s = String(x);
      return x.name && s.startsWith('function ' + x.name + '(') ? { $ref: x.name } : { $src: s };
    }
    if (x instanceof Set) return [...x];
    if (x && typeof x === 'object') { if (seen.has(x)) return { $cycle: true }; seen.add(x); }
    return x;
  }, 1);
};`);

fs.mkdirSync(OUT, { recursive: true });
for (const [file, expr] of Object.entries(FILES)) {
  const text = g.run(`__exportJSON(${expr})`, 'export ' + file);
  fs.writeFileSync(path.join(OUT, file), text + '\n');
  console.log(`${file.padEnd(20)} ${(text.length / 1024).toFixed(1).padStart(7)} KB`);
}
for (const [from, to] of Object.entries(COPIES)) {
  fs.copyFileSync(path.join(ROOT, from), path.join(OUT, to));
  console.log(`${to.padEnd(20)} copied from ${from}`);
}
let commit = 'unknown';
try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) {}
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({
  source: 'vz-12/chromebook-gamez', commit, files: [...Object.keys(FILES), ...Object.values(COPIES)],
}, null, 1) + '\n');
console.log(`meta.json            commit ${commit.slice(0, 7)}`);
