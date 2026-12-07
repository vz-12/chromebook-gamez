#!/usr/bin/env node
/* VOIDRUNNER — SHIP LOOKS on the other player's ship (the user, 7 Dec 2026:
   "make the co-op partner see each other's pack looks").

   Two copies of the game. A owns and wears pack looks; its hello goes to B,
   and B draws A's pilot in them. Checks: the hello carries only what A owns
   and wears; B keeps only known pilots and well-formed ids (nothing it is
   sent reaches a prototype); the art is fetched for it; B's own looks never
   go on A's ship and A's never on B's; A's ship is drawn with its glow, paint,
   decals and trail; and CUSTOMIZE's award thumbnails stay bare.

     node scripts/shiplooks.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './lib/game-vm.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const IDX = path.join(here, '..', 'index.html');
const ART = fs.readFileSync(path.join(here, '..', 'ship-art.js'), 'utf8');
let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('· ' + t);
// the same, in any key order (the cleaned look lists pilots in the roster's order)
const norm = v => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, k) => (o[k] = norm(v[k]), o), {}) : v);
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

function boot() {
  return loadGame(IDX, { search: '?intro=0', before: win => {
    win.__appended = [];
    win.document.head.appendChild = el => { win.__appended.push(el); return el; };
  } });
}
const J = (g, code) => JSON.parse(g.run('JSON.stringify(' + code + ')') ?? 'null');
// a hello from the other machine, as mpOnEvent reads it (its version is this build's)
const hello = (g, look) => g.run(`(() => {
  const m = JSON.parse(${JSON.stringify(JSON.stringify({ t: 'hello', name: 'A', skin: {}, equip: '' }))});
  m.look = JSON.parse(${JSON.stringify(look === undefined ? 'null' : JSON.stringify(look))});
  if (m.look === null) delete m.look;
  m.sig = NET_SIG(); m.build = buildId(); m.cid = CHARS[0].id; m.char = 0;
  mpOnEvent(m);
})()`);
const fly = (g, hull) => g.run(`selectedChar = CHARS.findIndex(c => c.id === '${hull}'); applyChar(selectedChar, true);
  P = newPlayer(); P.x = 300; P.y = 300; P.iframe = 0; P.hurtFlash = 0;`);

section('the hello: what is worn, of what is owned');
const A = boot();
ok(same(J(A, 'skinHello().look'), {}), 'nothing worn: an empty look', J(A, 'skinHello().look'));
A.run(`Save.profile.shipOwned = ['skin:og-gunmetal', 'wing:og-first-flight', 'trail:og-forgeheart', 'skin:og-carbon'];
  Save.profile.shipLook = { ember: { skin: 'og-gunmetal', wing: 'og-first-flight', trail: 'og-forgeheart' },
                            runner: { skin: 'og-carbon', trail: 'og-cold-start' }, hacker: { skin: 'og-grid', wing: '' } };`);
const H = J(A, 'skinHello()');
ok(same(H.look, { ember: { skin: 'og-gunmetal', wing: 'og-first-flight', trail: 'og-forgeheart' }, runner: { skin: 'og-carbon' } }),
   'each pilot\'s picks, without the ones not owned (COLD START, THE GRID) or left empty', H.look);
ok(H.equip === '' && same(H.skin, {}), 'the award skin and the editor skin travel as before', H);

section('the other machine keeps it');
const B = boot();
B.run(`Save.profile.shipOwned = ['trail:og-cold-start']; Save.profile.shipLook = { runner: { trail: 'og-cold-start' } };`);
ok(B.run('ShipLook.art') === 'none', 'no looks seen yet: the art is not fetched');
hello(B, H.look);
ok(same(J(B, 'MP.peerSkin.look'), H.look), 'MP.peerSkin.look: as sent', J(B, 'MP.peerSkin.look'));
ok(same(J(B, 'pilotPeerSkin().look'), H.look), 'and pilotPeerSkin hands it to their pilot');
ok(B.run('ShipLook.art') === 'loading' && B.win.__appended.some(el => /^ship-art\.js\?v=/.test(el.src || '')),
   'their looks: ship-art.js is fetched', B.win.__appended.map(el => el.src));

const C = boot();
hello(C, {});
ok(C.run('ShipLook.art') === 'none' && same(J(C, 'MP.peerSkin.look'), {}), 'a hello with no looks: nothing fetched, an empty look');
hello(C, undefined);
ok(same(J(C, 'MP.peerSkin.look'), {}), 'a hello without the field at all: an empty look');
hello(C, ['og-gunmetal']);
ok(same(J(C, 'MP.peerSkin.look'), {}), 'an array: an empty look');
C.run(`(() => {
  const m = JSON.parse('{"t":"hello","name":"A","skin":{},"equip":"","look":{"__proto__":{"skin":"og-gunmetal"},"constructor":{"skin":"og-carbon"},"ember":{"skin":"og-gunmetal ","wing":["og-first-flight"],"trail":"og-forgeheart","x":"og-grid"},"nobody":{"skin":"og-carbon"},"runner":"og-carbon","melee":{"skin":"OG-WARDEN"},"hacker":{"wing":"${'a'.repeat(41)}"}}}');
  m.sig = NET_SIG(); m.build = buildId(); m.cid = CHARS[0].id; m.char = 0;
  mpOnEvent(m);
})()`);
ok(same(J(C, 'MP.peerSkin.look'), { ember: { trail: 'og-forgeheart' } }),
   'only known pilots, only skin / wing / trail, only well-formed ids', J(C, 'MP.peerSkin.look'));
ok(C.run('({}).skin === undefined && Object.getPrototypeOf(MP.peerSkin.look) === Object.prototype'), 'nothing reaches a prototype');

section('before the art is in: their glow only');
B.run('pilotSkin = MP.peerSkin');
fly(B, 'ember');
ok(B.run(`ShipLook.worn('ember', 'skin')`) === 'og-gunmetal' && B.run(`ShipLook.worn('ember', 'trail')`) === '',
   'their skin (for its glow); nothing to draw yet');
ok(B.run(`ShipLook.col('player')`) === B.run(`SHIP_GLOW['og-gunmetal']`) && B.run(`skinCol('player', '#000')`) === B.run(`SHIP_GLOW['og-gunmetal']`),
   'their pilot glows in their skin\'s colour', B.run(`skinCol('player', '#000')`));
ok(B.run(`ShipLook.worn('runner', 'trail')`) === '', 'and never in what this machine wears (COLD START, B\'s own)');
B.run('pilotSkin = null');
ok(B.run(`ShipLook.worn('ember', 'skin')`) === '' && B.run(`ShipLook.col('player')`) === null, 'this machine\'s own EMBER wears nothing of theirs');
ok(B.run(`ShipLook.worn('runner', 'trail')`) === 'og-cold-start', 'and its own picks are its own');

section('the art in: their ship drawn in it');
B.run(ART, 'ship-art.js');
B.run(`ShipLook.art = 'ready';
  globalThis.__calls = [];
  for (const f of ['paint', 'over', 'trail']) { const o = SHIP_ART[f]; SHIP_ART[f] = (id, ...a) => { __calls.push(f + ':' + id); return o(id, ...a); }; }`);
B.run('pilotSkin = MP.peerSkin');
ok(B.run(`ShipLook.worn('ember', 'trail')`) === 'og-forgeheart' && B.run(`ShipLook.worn('ember', 'wing')`) === 'og-first-flight', 'their trail and decal, now there is art');
fly(B, 'ember');
B.run('pilotSkin = MP.peerSkin; __calls.length = 0; drawPlayer();');
const drawn = J(B, '__calls');
ok(['trail:og-forgeheart', 'paint:og-gunmetal', 'over:og-gunmetal', 'over:og-first-flight'].every(c => drawn.includes(c)),
   'their EMBER: trail, paint and decals', drawn);
B.run('pilotSkin = null; __calls.length = 0; drawPlayer();');
ok(same(J(B, '__calls'), []), 'this machine\'s own EMBER, drawn: none of it', J(B, '__calls'));
B.run(`pilotSkin = { equip: '', doc: null }; __calls.length = 0; drawPlayer(); pilotSkin = null;`);
ok(same(J(B, '__calls'), []), 'CUSTOMIZE\'s award thumbnails (a pilotSkin with no look): bare', J(B, '__calls'));

hello(B, { ember: { skin: 'og-forgeheart', trail: 'og-gunmetal', wing: 'og-no-such-look' } });
B.run('pilotSkin = MP.peerSkin');
ok(B.run(`ShipLook.worn('ember', 'skin')`) === '' && B.run(`ShipLook.worn('ember', 'trail')`) === '' && B.run(`ShipLook.worn('ember', 'wing')`) === '',
   'a look of the wrong kind, or none there is: not worn');
B.run('__calls.length = 0; drawPlayer(); pilotSkin = null;');
ok(same(J(B, '__calls'), []), 'and nothing drawn for them', J(B, '__calls'));

console.log(fails ? `\n${fails} FAILED, ${passes} passed` : `\n${passes} passed, 0 failed`);
process.exit(fails ? 1 : 0);
