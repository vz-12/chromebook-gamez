#!/usr/bin/env node
/* Builds the KHEPRI: THE FUSION art board (khepri-art/README.md):
     node khepri-art/build.mjs [outDir]
   writes <outDir>/kh-bundle.js (everything the stages run: the game's own
   helpers, MOTION, the beetle's art, the fusion's physics and stand-ins, all
   sliced out of index.html, then the art and the stages) and
   <outDir>/board.html (a page that runs it). outDir defaults to
   khepri-art/_preview, which git ignores. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const outDir = process.argv[2] || path.join(here, '_preview');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');

const at = (s, from = 0) => {
  const a = html.indexOf('\n' + s, from);
  if (a < 0) throw new Error('build: no "' + s + '" in index.html');
  return a + 1;
};
const fn = name => { const a = at('function ' + name + '('); return html.slice(a, html.indexOf('\n}\n', a) + 2); };
const line = start => { const a = at(start); return html.slice(a, html.indexOf('\n', a)); };
const block = (start, end) => { const a = at(start); const b = html.indexOf('\n' + end, a); return html.slice(a, b + 1 + end.length); };

const motionAt = html.indexOf('   MOTION — smooth physics for the art');
const motionEnd = html.indexOf('/* ===================== end of MOTION ===================== */', motionAt);
if (motionAt < 0 || motionEnd < 0) throw new Error('build: MOTION is not in index.html');

const HELPERS = [
  line('const TAU ='), line('const rnd  ='), line('const clamp ='), line('const lerp ='), line('const len ='),
  'const _glowCache = new Map();', fn('rgba'), fn('glowSprite'), fn('drawGlow'), fn('roundRect'), fn('segCircle'), fn('amalMix'),
  line('const SU_KEYS'),
  // what the beetle's art reads at load (as beetle-art/build.mjs slices it)
  line('const VENT_BURN_AT ='), line('const OD_T_DIM ='), line('const OD_T_SPARK ='), line('const OD_T_WINGS ='), line('const osEase ='),
  ...html.match(/^const (SCORCH|SCAR|PYRO|STRIKE|BRAND|FUSION|STAR)_[A-Z_]+ += [0-9.]+;.*$/gm), fn('odClipSeg'), fn('odStrikeX')
].join('\n');
const MOTION = html.slice(html.lastIndexOf('/*', motionAt), motionEnd);
const BEETLE = ['beetle.js', 'kills.js', 'overdrive.js', 'kit.js', 'khepri.js', 'ui.js']
  .map(f => fs.readFileSync(path.join(root, 'beetle-art', f), 'utf8')).join('\n');
const FUSION = [
  block('const KH = {', '};'), block('const KH_KIT = [', '];'),
  (a => html.slice(a, html.indexOf('};', a) + 2))(at('const KH_MOD0 =')),
  line('const khMod ='), line('const khLenMax ='), line('const khMB ='), line('const khM0 ='), line('const khMMax ='), line('const khTop ='),
  fn('khMove'), fn('khSub'), fn('khBrace'), fn('khHullIn'), fn('khSunWalls'), fn('khImpact'), fn('khHoldSun'), fn('khCatch'),
  fn('khBat'), fn('khDash'), fn('khSunHits'), fn('khBlow'), line('const khMass ='), fn('khMovable'), line('const khVel ='),
  fn('khLaunch'), fn('khLand'), fn('khKnockFx'), fn('khFlyTick'), fn('khChainHits'), fn('khShed'), fn('khBroodTick'),
  fn('khDrawWorld'), line('const khFx ='),
  line('const KH_ART ='), line('const KH_LOOK ='), fn('khArt'), line('const KH_COL ='), block('const KH_STAND = {', '};')
].join('\n');
const ART = fs.readFileSync(path.join(here, 'fusion.js'), 'utf8');
const STAGE = fs.readFileSync(path.join(here, 'stage.js'), 'utf8');

// the stages' world comes first: the beetle's art and the fusion read P, ctx and the rest as globals
const stageHead = STAGE.slice(0, STAGE.indexOf('/* ------------------------- what the game would have'));
const stageRest = STAGE.slice(stageHead.length);
const bundle = ['/* KHEPRI: THE FUSION — the art board bundle. Built by khepri-art/build.mjs; do not edit. */',
  '(function () {', stageHead, HELPERS, MOTION, BEETLE, FUSION, ART, stageRest, '})();'].join('\n');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'kh-bundle.js'), bundle);
const page = fs.readFileSync(path.join(here, 'board.html'), 'utf8');
fs.writeFileSync(path.join(outDir, 'board.html'), page);
try { new Function(bundle); } catch (e) { console.error('build: the bundle does not parse:', e.message); process.exit(1); }
console.log('bundle:', path.join(outDir, 'kh-bundle.js'), Math.round(bundle.length / 1024) + ' KB');
