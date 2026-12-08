#!/usr/bin/env node
/* ===========================================================================
   VOIDRUNNER 2.0 — its test: `npm run test:v2` (VOIDRUNNER-2-PLAN.md)

   The game in Node (scripts/lib/game-vm.mjs), no browser. Each part sets up
   a run and checks what 2.0 says it does:

     THE RUN ENDS  the rooms between sectors: nothing to choose until the
                   fifth, then THE WAY OUT (and THE FRACTURE, once it is
                   open); the way out wins the run, banked with its bonus
     THE FRACTURE  two clears open it
     ROOT          a run that put ROOT down leaves by ROOT's ending
     INFINITE      opened by any final boss; a run that never ends
     THE AMALGAM   sized to the run, one piece at a time, mortal, asks again
                   after a loss, and his win is a victory
     FUSIONS       two maxed cards that belong together deal a fusion, once
     HEALERS       mend the pack, never each other
     THE ARCHIVIST four decoys at most
     THE BETA      2.0 is opt-in while it is a beta: asked once on the menu,
                   a run is 2.0 only when its save said yes, a co-op guest
                   plays the host's, a daily never is, and a save that said
                   no plays the normal game exactly as it was
   ========================================================================= */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './lib/game-vm.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const IDX = path.join(here, '..', 'index.html');
const STEP = 1 / 60;
let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; console.log('  ✓ ' + what); return; }
  fails++;
  console.log('  ✗ ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const section = t => console.log('\n' + t);

const g = loadGame(IDX, { w: 1280, h: 720 });
g.run(`pageDead = true; Save.profile.name = 'PILOT'; Save.profile.gfxSeen = GFX_VER; Save.profile.logSeen = LOG_VER;
  Save.profile.tutDone = true; Save.profile.firstFlight = 'no'; state = 'menu';
  globalThis.__mv = [0, 0];
  inputSource = rec => { rec.mx = __mv[0]; rec.my = __mv[1]; rec.trig = false; rec.lmb = false; rec.auto = false;
    rec.dash = false; rec.touch = false; rec.taim = null; rec.local = false;
    rec.press = inputQueue.splice(0); rec.held = ''; rec.ax = P.x + 300; rec.ay = P.y; };`);

// a fresh standard run on a save with the given flags (in the 2.0 beta unless v2: false); the room emptied
function enter(flags = {}, pilot = 'runner', seed = 7) {
  g.run(`(() => {
    const f = ${JSON.stringify(flags)};
    Save.profile.v2beta = f.v2 === false ? 'out' : 'in';
    for (const k of ['altPath', 'deepFracture', 'opoDone', 'amalgamDone', 'rootDone', 'tribunalDone', 'devTalkDue', 'trueEnd'])
      Save.profile[k] = !!f[k];
    Save.profile.clears = f.clears || 0;
    infiniteNext = !!f.infinite;
    runCharNext = CHARS.findIndex(c => c.id === '${pilot}'); runSeedNext = ${seed}; resetGame(); state = 'play';
    enemies.length = 0; ebullets.length = 0; bullets.length = 0; hazards.length = 0; spawnBudget = 0; spawnT = 1e9;
    betweenWaves = 1e9; bossAlive = false; P.maxHp = P.hp = 400;
    P.x = (arena.x0 + arena.x1) / 2; P.y = (arena.y0 + arena.y1) / 2;
  })()`);
}
const steps = n => g.run(`for (let i = 0; i < ${n}; i++) { if (state === 'dead') break; update(${STEP}); }`);
const toLastSector = () => g.run(`stageIdx = STAGES.length - 1; normalIdx = stageIdx; stage = STAGES[stageIdx]; wave = 25;`);

console.log('VOIDRUNNER 2.0');

section('THE RUN ENDS');
enter();
ok(J(g, `runEnds()`), 'a standard run is a run that ends');
ok(J(g, `gatesFor()`).join() === 'normal', 'between the first sectors, nothing to choose', J(g, `gatesFor()`));
toLastSector();
ok(J(g, `gatesFor()`).join() === 'exit', 'after the fifth, THE WAY OUT (THE FRACTURE still shut)', J(g, `gatesFor()`));
g.run(`runSet('altPath', true)`);
ok(J(g, `gatesFor()`).join() === 'exit,alt', 'and with THE FRACTURE open, out or into it', J(g, `gatesFor()`));
g.run(`openPortalRoom(gatesFor())`);
ok(J(g, `portals.map(p => p.kind).join()`) === 'exit,alt', 'the room opens both gates', J(g, `portals.map(p => p.kind)`));
g.run(`globalThis.__s0 = score; elapsed = 1200; takePortal(portals.find(p => p.kind === 'exit'))`);
ok(J(g, `state`) === 'dead' && J(g, `runWon`) === 'clear', 'THE WAY OUT wins the run', [J(g, `state`), J(g, `runWon`)]);
ok(J(g, `lastStats && lastStats.victory`) === 'clear' && J(g, `score - __s0`) > 60000, 'banked with its victory and its bonus (faster pays more)', [J(g, `lastStats && lastStats.victory`), J(g, `score - __s0`)]);

section('THE FRACTURE');
enter();
g.run(`noteClear()`);
ok(!J(g, `!!RUN.altPath`), 'one clear does not open it');
g.run(`noteClear()`);
ok(J(g, `!!RUN.altPath`), 'two clears do');

section('ROOT');
enter({ altPath: true, clears: 2, deepFracture: true });
g.run(`altIdx = altPool().length - 1; stage = altPool()[altIdx]; wave = 50; rootThisRun = true;`);
ok(J(g, `gatesFor()`).join() === 'exit', 'a run that put ROOT down has one gate', J(g, `gatesFor()`));
g.run(`openPortalRoom(gatesFor()); takePortal(portals[0])`);
ok(J(g, `runWon`) === 'root' && J(g, `state`) === 'dead', 'and it is ROOT\'s ending', J(g, `runWon`));
enter({ altPath: true, clears: 2 });
g.run(`altIdx = 0; stage = altPool()[0]; wave = 30;`);
ok(J(g, `gatesFor()`).join() === 'exit,alt', 'in the fracture, out or deeper', J(g, `gatesFor()`));
g.run(`openPortalRoom(gatesFor()); takePortal(portals.find(p => p.kind === 'exit'))`);
ok(J(g, `runWon`) === 'fracture', 'and out of it is its own victory', J(g, `runWon`));

section('INFINITE');
enter();
ok(!J(g, `infiniteOpen()`), 'shut until a final boss is down');
for (const f of ['opoDone', 'amalgamDone', 'rootDone', 'tribunalDone']) {
  g.run(`Save.profile.opoDone = Save.profile.amalgamDone = Save.profile.rootDone = Save.profile.tribunalDone = false; Save.profile.${f} = true;`);
  ok(J(g, `infiniteOpen()`), 'opened by ' + f);
}
enter({ infinite: true, amalgamDone: true });
ok(J(g, `!!RUN.infinite`) && !J(g, `runEnds()`), 'an INFINITE run never ends by a gate');
ok(J(g, `gatesFor()`).join() === 'normal,alt', 'its rooms are the old rooms', J(g, `gatesFor()`));
ok(J(g, `hpCurve(40) > hpCurve(25) * 5`) && J(g, `dmgCurve(40) > dmgCurve(25)`), 'past wave 25 the room keeps climbing, health and damage both');

section('THE AMALGAM');
enter();
g.run(`wave = 25; P.revive = 0; startAmalgam();`);
const amHp = J(g, `amalgam.maxHp`), want = J(g, `amalPartHp(25) * 9.1`);
ok(Math.abs(amHp - want) / want < 1e-6, 'sized to the run that meets him', [amHp, want]);
ok(amHp < 200000, 'and nowhere near the old 3.6 million', amHp);
ok(J(g, `AMAL_DR.bullet`) <= 0.5, 'a bullet build is not shut out of the fight', J(g, `AMAL_DR`));
g.run(`P.iframe = 1e9;`);   // untouchable while the piece rotation is watched
steps(150);
ok(J(g, `ebullets.length`) === 0, 'nothing fires before the first piece takes its turn', J(g, `ebullets.length`));
steps(120);
const leads = J(g, `amalgam.parts.filter(p => p.e && p.e.leading).map(p => p.id)`);
ok(leads.length === 1, 'then one piece leads, and only one', leads);
const owners = J(g, `[...new Set(ebullets.filter(b => b.owner && b.owner.amalPart).map(b => b.owner.amalPart))]`);
ok(owners.every(o => o === leads[0] || o === 'armL' || o === 'armR' || o === 'legL' || o === 'legR'), 'and the rounds in the air are its own (or a fist\'s, or the floor\'s)', [leads, owners]);
ok(J(g, `ebullets.every(b => b.dmg <= P.maxHp * 0.08)`), 'every round a share of the hull, not a flat figure', J(g, `ebullets.map(b => b.dmg).slice(0, 5)`));
// tear the leader off: its pattern goes with it
g.run(`(() => { const p = amalgam.parts.find(z => z.e && z.e.leading); p.e.hp = 0; p.e.dead = true; })()`);
steps(30);
const lead2 = J(g, `amalgam.parts.filter(p => p.e && !p.e.dead && p.e.leading).map(p => p.id)`);
ok(lead2.length === 1 && lead2[0] !== leads[0], 'a piece torn off hands the turn on', [leads, lead2]);
// mortal
g.run(`P.iframe = 0; P.revive = 0; P.deadman = 0; P.shield = 0; P.hp = 1; hurtPlayer(9999);`);
ok(J(g, `state`) === 'dead', 'he can kill you', J(g, `state`));
ok(J(g, `!!RUN.devTalkDue`), 'and losing to him means he asks again another run');
ok(J(g, `amalDec`) === 0, 'and no decimal point on the way');
// winning
enter();
g.run(`wave = 25; startAmalgam(); P.iframe = 1e9; globalThis.__s0 = score; elapsed = 1500;
  for (const p of amalgam.parts) { p.e.hp = 0; p.e.dead = true; }`);
steps(2);
ok(!J(g, `!!amalgam`) && J(g, `runWon`) === 'amalgam', 'his win is a victory', J(g, `runWon`));
ok(J(g, `score - __s0`) >= 250000 && J(g, `score - __s0`) < 1000000, 'worth ROOT\'s, not a flat million', J(g, `score - __s0`));
ok(J(g, `!!outro`), 'and the page still goes down with him');
// the question waits for the end of the fifth sector
enter({ devTalkDue: true, trueEnd: true });
g.run(`wave = 3; devTalkT = 0; betweenWaves = 1e9;`);
steps(30);
ok(J(g, `state`) === 'play' && !J(g, `!!devAsk`), 'a carried-over question does not land on wave three', [J(g, `state`), J(g, `!!devAsk`)]);

section('FUSIONS');
enter();
ok(J(g, `fusionsDue().length`) === 0, 'none due on a fresh hull');
g.run(`for (let i = 0; i < 6; i++) applyUpgrade(UPGRADES.find(u => u.id === 'rate'));
       for (let i = 0; i < 4; i++) applyUpgrade(UPGRADES.find(u => u.id === 'multi'));`);
ok(J(g, `fusionsDue().map(u => u.id).join()`) === 'fz_gatling', 'Overclock and Split Barrel maxed: GATLING is due', J(g, `fusionsDue().map(u => u.id)`));
g.run(`P.xp = P.xpNext; checkLevel();`);
ok(J(g, `state`) === 'levelup' && J(g, `offers.some(o => o.id === 'fz_gatling')`), 'the next level deals it', J(g, `offers.map(o => o.id)`));
g.run(`globalThis.__c0 = P.count; globalThis.__r0 = P.fireRate; chooseOffer(offers.findIndex(o => o.id === 'fz_gatling'))`);
ok(J(g, `P.count`) === J(g, `__c0`) + 1 && J(g, `P.fireRate / __r0`) > 1.24, 'and it does what it says', [J(g, `P.count`), J(g, `__c0`)]);
ok(J(g, `fusionsDue().length`) === 0 && J(g, `!!P.fused.fz_gatling`), 'once a run');
ok(J(g, `runBuild(P).some(c => c.t.includes('GATLING'))`), 'and it is on the run\'s build');
ok(J(g, `!UPGRADES.some(u => u.fusion)`), 'kept out of UPGRADES, so a full codex stays full');

section('HEALERS');
enter();
g.run(`(() => {
  const a = spawnEnemy('healer', P.x + 300, P.y, { elite: false }), b = spawnEnemy('healer', P.x + 340, P.y, { elite: false });
  const c = spawnEnemy('grunt', P.x + 320, P.y + 40, { elite: false });
  for (const e of [a, b, c]) { e.spd = 0; e.cd = 1e9; e.dmg = 0; e.healT = 0; }
  b.hp = b.maxHp * 0.3; c.maxHp = c.hp = 1000; c.hp = 300;
  globalThis.__h = [a.id, b.id, c.id, b.hp, c.hp];
})()`);
g.run(`P.iframe = 1e9;`);
steps(20);
ok(J(g, `enemies.find(e => e.id === __h[1]).hp`) === J(g, `__h[3]`), 'a healer does not mend a healer');
ok(J(g, `enemies.find(e => e.id === __h[2]).hp`) > J(g, `__h[4]`), 'it still mends the pack');

section('THE ARCHIVIST');
enter();
g.run(`(() => {
  const e = spawnEnemy('boss', P.x + 400, P.y, { boss: 'archivist' });
  for (let i = 0; i < 12; i++) { e.atkT = 0; e.atk = 2; bossArchivist(e, 0.016, 1, 0, 400, 2); }
})()`);
ok(J(g, `enemies.filter(e => !e.dead && e.type === 'phaser').length`) <= 4, 'four decoys at most, however long the fight', J(g, `enemies.filter(e => !e.dead && e.type === 'phaser').length`));

section('THE BETA');
g.run(`state = 'menu'; delete Save.profile.v2beta; fsSee('film'); Save.profile.logSeen = LOG_VER; Packs.on = false; Quests.on = false; Save.profile.runs = 0;`);
ok(!J(g, `v2CardDue()`), 'a new pilot flies the game first: not asked before a first run');
g.run(`Save.profile.runs = 3;`);
ok(J(g, `v2CardDue()`), 'a save never asked is asked, on the menu');
g.run(`uiArm = 0; v2CardKey('escape')`);
ok(J(g, `Save.profile.v2beta`) === 'out' && !J(g, `v2CardDue()`), 'ESC: the normal game, and not asked again');
g.run(`NM.act('v2beta')`);
ok(J(g, `v2CardDue()`), 'the chip under PLAY asks again');
g.run(`uiArm = 0; v2CardKey('enter')`);
ok(J(g, `Save.profile.v2beta`) === 'in' && !J(g, `v2CardDue()`), 'ENTER: in the beta');
ok(/claim=v2beta/.test(J(g, `String(Wallet.load)`)), 'and the wallet\'s reads ask for the gift');
enter({ v2: false });
ok(!J(g, `v2On()`) && !J(g, `runEnds()`), 'a save that said no: a run that does not end');
ok(J(g, `hpCurve(26) / hpCurve(25)`) > 5, 'the normal curve, the loop\'s jump and all', J(g, `hpCurve(26) / hpCurve(25)`));
g.run(`toLastSector = 0; stageIdx = STAGES.length - 1; normalIdx = stageIdx; stage = STAGES[stageIdx]; wave = 25; runSet('altPath', true); afterReward();`);
ok(J(g, `portals.map(p => p.kind).join()`) === 'normal,alt', 'the old gates, no way out', J(g, `portals.map(p => p.kind)`));
g.run(`for (let i = 0; i < 6; i++) applyUpgrade(UPGRADES.find(u => u.id === 'rate'));
       for (let i = 0; i < 4; i++) applyUpgrade(UPGRADES.find(u => u.id === 'multi'));`);
ok(J(g, `fusionsDue().length`) === 0, 'no fusions');
enter({ v2: false });
g.run(`wave = 25; P.revive = 0; startAmalgam(); P.iframe = 0; P.hp = 1; hurtPlayer(9999);`);
ok(J(g, `state`) === 'play' && J(g, `P.hp`) === 1 && J(g, `amalDec`) === 1, 'THE AMALGAM as he was: the decimal point, not death', [J(g, `state`), J(g, `P.hp`)]);
g.run(`P.iframe = 0; hurtPlayer(9999);`);
ok(J(g, `state`) === 'play' && Math.abs(J(g, `P.hp`) - 0.1) < 1e-9, 'then 0.1', J(g, `P.hp`));
ok(Math.abs(J(g, `amalgam.maxHp`) - J(g, `AMAL_PART_HP * 9.1`)) < 1, 'and his four hundred thousand a piece', J(g, `amalgam.maxHp`));
g.run(`P.iframe = 1e9;`); steps(240);
ok(J(g, `amalgam.parts.filter(p => p.e && p.e.leading).length`) === 0, 'every piece on its own clock, no turns');
enter({ v2: false });
g.run(`(() => {
  const a = spawnEnemy('healer', P.x + 300, P.y, { elite: false }), b = spawnEnemy('healer', P.x + 340, P.y, { elite: false });
  for (const e of [a, b]) { e.spd = 0; e.cd = 1e9; e.dmg = 0; e.healT = 0; }
  b.hp = b.maxHp * 0.3; globalThis.__h = [b.id, b.hp]; P.iframe = 1e9;
})()`);
steps(20);
ok(J(g, `enemies.find(e => e.id === __h[0]).hp`) > J(g, `__h[1]`), 'healers mend each other, as they did');
// co-op: the guest plays the host's rules, whatever its own save said
g.run(`Save.profile.v2beta = 'out'; runFlagsNext = Object.assign({}, RUN, { v2: true, codex: {} }); runTake();`);
ok(J(g, `!!RUN.v2`), 'a co-op guest plays the host\'s 2.0');
g.run(`Save.profile.v2beta = 'in'; runFlagsNext = Object.assign({}, RUN, { v2: false, codex: {} }); runTake();`);
ok(!J(g, `!!RUN.v2`), 'and the host\'s normal game');
g.run(`RUN.v2 = true; Chal.on = { daily: true, m: {} };`);
ok(!J(g, `v2On()`), 'a daily is the normal game while 2.0 is a beta');
g.run(`Chal.on = null;`);
// the merge of two machines' saves keeps the later answer
ok(J(g, `Save.merge ? Save.merge({ v2beta: 'in', v2betaAt: 5 }, { v2beta: 'out', v2betaAt: 9 }).v2beta : 'out'`) === 'out', 'two machines: the later answer wins');

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
