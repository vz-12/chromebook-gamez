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
     AFFLICTIONS   the ten afflicters and their covens: what each puts on
                   you, how long, the combos, the beat they keep together,
                   and none of it outside 2.0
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
  inputSource = rec => { rec.mx = __mv[0]; rec.my = __mv[1]; rec.trig = !!globalThis.__trig; rec.lmb = rec.trig; rec.auto = false;
    rec.dash = !!globalThis.__dash; rec.touch = false; rec.taim = null; rec.local = false;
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

section('BUILDS');
// THE KILL: a piercing round that kills stops; one that only wounds goes on
const pierceRun = v2 => {
  enter({ v2 });
  return J(g, `(() => {
    P.pierce = 3; P.dmg = 1000; P.crit = 0;
    const a = spawnEnemy('grunt', P.x + 200, P.y, { elite: false }), b = spawnEnemy('grunt', P.x + 260, P.y, { elite: false });
    for (const e of [a, b]) { e.spd = 0; e.maxHp = e.hp = 10; e.dmg = 0; }
    fireBullet(P.x + 150, P.y, 0, 1, { gun: true });
    for (let i = 0; i < 40; i++) { if (state !== 'play') state = 'play'; update(1 / 60); }
    return [!!a.dead, !!b.dead];
  })()`);
};
ok(pierceRun(true).join() === 'true,false', '2.0: a round that kills stops there (one bullet, one body)', pierceRun(true));
ok(pierceRun(false).join() === 'true,true', 'the normal game: it pierces on through', pierceRun(false));
enter();
g.run(`P.count = 1; P.parallel = 0; P.back = 0;`);
const r0 = J(g, `v2RangeMul()`);
g.run(`P.count = 2;`); const r1 = J(g, `v2RangeMul()`);
g.run(`P.count = 5; P.parallel = 2;`); const r6 = J(g, `v2RangeMul()`);
ok(r0 === 1 && r1 > 0.85 && r6 < 0.5, 'THE BARRELS: one extra barrel costs a little range, six cost more than half', [r0, r1, r6]);
g.run(`P.v2c = { v2_choke: 3 };`);
ok(J(g, `v2RangeMul()`) > r6 + 0.15, 'and CHOKE buys some back', J(g, `v2RangeMul()`));
ok(J(g, `(() => { P.v2c = {}; fireBullet(P.x, P.y, 0, 1, { gun: true }); const b = bullets[bullets.length - 1]; return b.life < P.blife * 0.8; })()`), 'a gun round flies that much less far');
enter({ v2: false });
g.run(`P.count = 5; P.parallel = 2;`);
ok(J(g, `v2RangeMul()`) === 1, 'the normal game: no range cost');
// THE SLOTS
enter();
g.run(`for (const u of UPGRADES.filter(u => weaponOK(u) && !u.pilot).slice(0, V2_SLOTS)) applyUpgrade(u);`);
ok(J(g, `slotsUsed(P)`) === J(g, `V2_SLOTS`) && J(g, `V2_SLOTS`) === 16, 'sixteen different cards fill the slots', J(g, `slotsUsed(P)`));
ok(J(g, `offerPool().pool.every(u => cardHave(u) > 0)`), 'full: a level only deals cards already held', J(g, `offerPool().pool.map(u => u.id)`));
g.run(`for (const id in P.up) { const u = upOf(id); while (P.up[id] < u.max) applyUpgrade(u); }`);
ok(J(g, `offerUpgrades().every(u => u.spare)`) && J(g, `offerUpgrades().length`) === 3, 'all of them maxed: SPARES', J(g, `offerUpgrades().map(u => u.id)`));
g.run(`globalThis.__d0 = P.dmg; applyUpgrade(V2_SPARES.find(u => u.id === 'sp_tune'));`);
ok(Math.abs(J(g, `P.dmg / __d0`) - 1.04) < 1e-9 && J(g, `slotsUsed(P)`) === J(g, `V2_SLOTS`), 'a spare does what it says, and takes no slot');
enter({ v2: false });
g.run(`for (const u of UPGRADES.filter(u => weaponOK(u) && !u.pilot).slice(0, 14)) applyUpgrade(u);`);
ok(J(g, `offerPool().pool.some(u => !(P.up[u.id] > 0))`), 'the normal game: no slots');
// DOCTRINES
enter();
g.run(`P.level = 8;`);
const due = J(g, `(doctrineDue() || {}).id`);
ok(due && due.startsWith('dc_'), 'level 8: a doctrine is due', due);
g.run(`P.level = 9;`);
ok(!J(g, `!!doctrineDue()`), 'and not every level');
g.run(`P.level = 8; applyUpgrade(DOC_BY.dc_marksman);`);
ok(J(g, `P.doctrine`) === 'dc_marksman' && !J(g, `offerPool().pool.some(u => ['multi', 'para', 'back'].includes(u.id))`), 'MARKSMAN: Split Barrel, Twin Link and Backdraft struck from every offer');
ok(J(g, `v2GunMul()`) === 1.7 && J(g, `v2RangeMul()`) === 1.5, 'and the gun hits harder and further', [J(g, `v2GunMul()`), J(g, `v2RangeMul()`)]);
g.run(`P.level = 12;`);
ok(!J(g, `!!doctrineDue()`), 'one doctrine a run');
enter();
g.run(`applyUpgrade(UPGRADES.find(u => u.id === 'multi')); P.level = 8;`);
ok(!J(g, `DOC_BY.dc_marksman.ok(P)`), 'a doctrine is only offered while nothing it strikes is held');
g.run(`P.twoMinds = 1; P.level = 10; offers = [UPGRADES.find(u => u.id === 'rate'), DOC_BY.dc_ironclad]; state = 'levelup'; chooseOffer(0);`);
ok(!J(g, `!!P.doctrine`), 'TWO MINDS never hands over a doctrine you did not choose');
// SPECIALIST
enter();
g.run(`globalThis.__m0 = stanceMul(); applyUpgrade(V2_CARDS.find(u => u.id === 'v2_focus'));`);
ok(J(g, `stanceMul() / __m0`) > 1.5, 'SPECIALIST: few cards, more damage (11 empty slots: +55%)', J(g, `stanceMul() / __m0`));
ok(!J(g, `Codex.u.has ? Codex.u.has('v2_focus') : false`), 'and 2.0\'s own cards stay out of the codex');

section('ELITE BOSSES');
enter();
g.run(`stageIdx = normalIdx = 2; stage = STAGES[2]; wave = 15; ELITE_CHANCE[3] = 1;`);
g.run(`globalThis.__eb = spawnEnemy('boss', P.x + 400, P.y, { boss: stage.boss }); globalThis.__hp0 = __eb.maxHp; eliteRoll(__eb);`);
ok(!!J(g, `__eb.eliteBoss`) && Math.abs(J(g, `__eb.maxHp / __hp0`) - J(g, `V2.eliteHp`)) < 1e-9, 'from the third sector a boss may come ELITE, with 2.2 times the health', J(g, `__eb.eliteBoss`));
g.run(`__eb.eliteBoss = 'warded'; eliteWards(__eb); eliteTick(__eb, 0.016); __eb.hp = __eb.maxHp; __eb.armor = 0; __eb.absorb = 0; __eb.dr = 0; damageEnemy(__eb, 1000, false, P.x, P.y, { silent: true });`);
ok(Math.abs(J(g, `__eb.maxHp - __eb.hp`) - 300) < 1, 'WARDED: while its wards stand it takes 30%', J(g, `__eb.maxHp - __eb.hp`));
g.run(`for (const w of enemies) if (w.ward === __eb.id) { w.xp = 0; killEnemy(w); } eliteTick(__eb, 0.016); __eb.hp = __eb.maxHp; damageEnemy(__eb, 1000, false, P.x, P.y, { silent: true });`);
ok(Math.abs(J(g, `__eb.maxHp - __eb.hp`) - 1000) < 1, 'the wards broken: all of it', J(g, `__eb.maxHp - __eb.hp`));
g.run(`globalThis.__c0 = credits; globalThis.__x0 = P.xp; onBossDefeat(__eb);`);
ok(J(g, `P.xp - __x0`) > 0, 'down: a level', J(g, `P.xp - __x0`));
g.run(`ELITE_CHANCE[3] = 0.4;`);
enter({ v2: false });
g.run(`stageIdx = normalIdx = 4; stage = STAGES[4]; wave = 25; globalThis.__eb = spawnEnemy('boss', P.x + 400, P.y, { boss: stage.boss }); eliteRoll(__eb);`);
ok(!J(g, `!!__eb.eliteBoss`), 'the normal game: no elites');

section('SPECIAL CASES (the audit)');
// THE KILL and THE BARRELS are the gun's: a book's ring of piercing fire still pierces, and keeps its reach
enter();
const ring = J(g, `(() => {
  P.pierce = 0; P.dmg = 1000; P.crit = 0; P.count = 5; P.parallel = 2;
  const a = spawnEnemy('grunt', P.x + 200, P.y, { elite: false }), b = spawnEnemy('grunt', P.x + 260, P.y, { elite: false });
  for (const e of [a, b]) { e.spd = 0; e.maxHp = e.hp = 10; e.dmg = 0; }
  fireBullet(P.x + 150, P.y, 0, 2.4, { pierce: 8, lm: 2.4, rm: 1.6 });   // THE FORGE's book, as it fires
  const life = bullets[bullets.length - 1].life;
  for (let i = 0; i < 40; i++) { if (state !== 'play') state = 'play'; update(1 / 60); }
  return [!!a.dead, !!b.dead, life >= P.blife * 2.4 - 1e-9];
})()`);
ok(ring.join() === 'true,true,true', 'a book\'s piercing ring pierces through kills, at its full reach', ring);
// a doctrine's gun figure is the gun's: an evolution's own kit (IMAGO's armory) is not cut by HIVE MIND
enter();
g.run(`P.v2c = {}; P.doctrine = 'dc_hive'; P.crit = 0;`);
const hive = J(g, `(() => { const n = bullets.length; fireBullet(P.x, P.y, 0, 1, { gun: true }); const gunB = bullets[bullets.length - 1].dmg;
  fireBullet(P.x, P.y, 0, 1, {}); const kitB = bullets[bullets.length - 1].dmg; return [gunB, kitB]; })()`);
ok(Math.abs(hive[0] / hive[1] - 0.65) < 1e-6, 'HIVE MIND cuts the gun\'s rounds, not a kit\'s', hive);
// the lance: THE BARRELS shorten the beam, not OVERDRIVE's SCORCH (laserRange)
enter({}, 'ember');
g.run(`P.back = 4;`);
ok(J(g, `lanceReach() < laserRange() - 1`) && J(g, `laserRange()`) > 0, 'the lance\'s beam pays for its barrels; what reads laserRange (SCORCH) does not', [J(g, `lanceReach()`), J(g, `laserRange()`)]);
g.run(`P.level = 8; P.up.pierce = 1;`);
ok(!J(g, `DOC_BY.dc_buckshot.ok(P)`) && !J(g, `DOC_BY.dc_penetrator.ok(P)`), 'the lance is never dealt BUCKSHOT or PENETRATOR (one beam, no rounds)');
ok(J(g, `upDesc(UPGRADES.find(u => u.id === 'pierce'))`).indexOf('kill stops') < 0, 'and its Railshot (Focusing Lens) does not say a kill stops the round');
// THE AMALGAM: every hull is in 2.0's table (STITCHES' body took the old 95%)
enter({}, 'stitches');
g.run(`wave = 25; startAmalgam();`);
ok(J(g, `amalDRFor()`) === J(g, `AMAL_DR.bullet`), 'THE AMALGAM: STITCHES takes 2.0\'s cut, not the old 95%', J(g, `amalDRFor()`));
// the rites stay as they were, in a 2.0 run too: EMBER's AMALGAM keeps the decimal point
enter({}, 'ember');
g.run(`enterRite('ember');`);
ok(!J(g, `v2On()`), 'a rite is never 2.0 (an evolution\'s set piece)');
g.run(`P.iframe = 0; P.revive = 0; P.deadman = 0; P.shield = 0; P.hp = 1; amalgam && amalgam.rite && (amalgam.rite.clash = null); hurtPlayer(99999);`);
ok(J(g, `state`) !== 'dead' && J(g, `amalDec`) >= 1, 'EMBER\'s rite: a killing blow moves the decimal point, as it always did', [J(g, `state`), J(g, `amalDec`)]);
// a mode of its own is never 2.0 (even in the moment before it says what it is)
enter();
g.run(`FS.force = true; fsP().mode = 'event'; startSnow();`);
ok(!J(g, `!!RUN.v2`), 'THE TWELVE DAYS: a 2.0 save plays it as it is');
g.run(`fsP().mode = 'game'; Chal.on = null;`);
enter();
g.run(`startRush();`);
ok(!J(g, `!!RUN.v2`) && !J(g, `v2On()`), 'and so is a rush');
g.run(`Chal.on = null;`);
// ELITE BOSSES: never THE OTHER (its floor, its mirrors, its corruption)
enter();
g.run(`stageIdx = 0; altIdx = 1; stage = altPool()[1]; wave = 35; ELITE_CHANCE[7] = 1; globalThis.__eo = spawnEnemy('boss', P.x + 400, P.y, { boss: 'theother' }); eliteRoll(__eo);`);
ok(!J(g, `!!__eo.eliteBoss`), 'ELITE BOSSES: never THE OTHER');
// the slots hold at the shop and through TWO MINDS
enter();
g.run(`for (const u of UPGRADES.filter(u => weaponOK(u) && !u.pilot).slice(0, V2_SLOTS)) applyUpgrade(u); credits = 99999;
       globalThis.__new = UPGRADES.find(u => weaponOK(u) && !u.pilot && !(P.up[u.id] > 0));
       shopItems = [{ kind: 'up', up: __new, name: 'X', desc: '', rar: __new.rar, cost: 10 }]; buyShop(0);`);
ok(!J(g, `!!P.up[__new.id]`) && J(g, `slotsUsed(P)`) === J(g, `V2_SLOTS`), 'the shop will not sell a card past the slots', J(g, `slotsUsed(P)`));
g.run(`P.twoMinds = 1; P.level = 10; const held = UPGRADES.find(u => P.up[u.id] > 0 && P.up[u.id] < u.max);
       offers = [held || V2_SPARES[0], __new]; state = 'levelup'; chooseOffer(0);`);
ok(!J(g, `!!P.up[__new.id]`), 'and TWO MINDS will not hand one over');
// THE WAY UP's catch: in a 2.0 run, the room 2.0 asks for
enter();
g.run(`stageIdx = normalIdx = STAGES.length - 1; stage = STAGES[stageIdx]; wave = 25; upDue = true; portals.length = 0; upCatch();`);
ok(J(g, `portals.map(p => p.kind).join()`) === 'exit', 'THE WAY UP, let down at the end of a 2.0 run: the way out', J(g, `portals.map(p => p.kind)`));

section('THE FIRST BETA FEEDBACK (9 Dec)');
// a full hand: the shop still sells something (spares, and an EXPANSION SLOT)
enter();
g.run(`for (const u of UPGRADES.filter(u => weaponOK(u) && !u.pilot).slice(0, V2_SLOTS)) applyUpgrade(u);
       for (const id in P.up) { const u = upOf(id); while (P.up[id] < u.max) applyUpgrade(u); }
       credits = 99999; globalThis.__stock = makeShopStock();`);
ok(J(g, `__stock.some(it => it.kind === 'up' && it.up.spare)`), 'full slots, all maxed: the shop sells spares, not nothing', J(g, `__stock.map(it => it.name)`));
// THE COUNTER KNOWS WHAT YOU CARRY: a counter costs the purse ÷ 1.5, never below its list prices
enter();
g.run(`credits = 6000; P.insider = 0; openShop(); globalThis.__tot = shopItems.reduce((t, it) => t + it.cost, 0);`);
ok(Math.abs(J(g, `__tot`) - 4000) < 25 && J(g, `shopMul`) > 1, 'a 6,000 purse: the whole counter comes to about 4,000 (1.5 shops)', [J(g, `__tot`), J(g, `shopMul`)]);
ok(J(g, `rerollPrice()`) === J(g, `Math.round(30 * shopMul)`), 'and a reroll is marked up the same', J(g, `rerollPrice()`));
g.run(`credits = 5000; rerollShop(); globalThis.__tot2 = shopItems.reduce((t, it) => t + it.cost, 0);`);
ok(Math.abs(J(g, `__tot2`) - 4000) < 25, 'a rerolled counter keeps the purse it opened with', J(g, `__tot2`));
g.run(`state = 'play'; credits = 40; openShop(); globalThis.__poor = shopItems.map(it => it.cost);`);
ok(J(g, `shopMul`) === 1, 'a thin purse pays the list prices', J(g, `__poor`));
enter({ v2: false });
g.run(`credits = 6000; openShop();`);
ok(J(g, `shopMul`) === 1 && J(g, `shopItems.every(it => it.cost < 400)`), 'the normal game: list prices, whatever it carries', J(g, `shopItems.map(it => it.cost)`));
// a fusion welds its two cards into one slot
enter();
g.run(`for (let i = 0; i < 6; i++) applyUpgrade(UPGRADES.find(u => u.id === 'rate'));
       for (let i = 0; i < 4; i++) applyUpgrade(UPGRADES.find(u => u.id === 'multi'));
       globalThis.__s0 = slotsUsed(P); applyUpgrade(FUSIONS.find(u => u.id === 'fz_gatling'));`);
ok(J(g, `slotsUsed(P)`) === J(g, `__s0`) - 1, 'a FUSION frees a slot: its two cards become one', [J(g, `__s0`), J(g, `slotsUsed(P)`)]);
// a sector boss: softer, and more often; the normal game's is untouched
enter();
g.run(`stageIdx = normalIdx = 0; stage = STAGES[0]; wave = 5; globalThis.__b2 = spawnEnemy('boss', P.x + 400, P.y, { boss: 'warden' }); globalThis.__d2 = __b2.dmg; v2BossTune(__b2);`);
ok(Math.abs(J(g, `__b2.dmg / __d2`) - 0.7) < 1e-9 && J(g, `!!__b2.v2pace`), '2.0: a sector boss hits 30% softer and attacks 30% more often');
g.run(`globalThis.__bo = spawnEnemy('boss', P.x + 400, P.y, { boss: 'theother' }); globalThis.__do = __bo.dmg; v2BossTune(__bo);`);
ok(J(g, `__bo.dmg`) === J(g, `__do`) && !J(g, `!!__bo.v2pace`), 'THE OTHER keeps its own pace');
enter({ v2: false });
g.run(`globalThis.__b1 = spawnEnemy('boss', P.x + 400, P.y, { boss: 'warden' }); globalThis.__d1 = __b1.dmg; v2BossTune(__b1);`);
ok(J(g, `__b1.dmg`) === J(g, `__d1`) && !J(g, `!!__b1.v2pace`), 'the normal game: as it was');

section('AFFLICTIONS (10 Dec)');
ok(J(g, `Object.keys(AFX).length`) === 10 && J(g, `Object.keys(AFX).every(k => ETYPE[k] && AFF[AFX[k].aff])`), 'ten afflicters, each carrying its own affliction');
ok(J(g, `Object.keys(AFX).filter(k => AFX[k].cast).join()`) === 'veil,breach,anchor,seer', 'four of them casters, the later game\'s');
ok(J(g, `COVENS.every(c => COMBOS[c.co] && c.m.some(k => AFX[k].aff === COMBOS[c.co].a) && c.m.some(k => AFX[k].aff === COMBOS[c.co].b))`), 'every coven carries both halves of the combo it is named for');
ok(J(g, `COVENS.filter(c => c.m.some(k => AFX[k].cast)).every(c => c.from >= 4)`), 'the casters\' covens come from the fourth sector');
// when they come
enter();
g.run(`wave = 2; spawnBudget = 40; covenWaveStart(false); globalThis.__c2 = covenDue.length;
       wave = 3; covenWaveStart(false); globalThis.__c3 = covenDue.length;
       wave = 24; spawnBudget = 200; covenWaveStart(false); globalThis.__c24 = covenDue.length;
       wave = 10; covenWaveStart(true); globalThis.__cb = covenDue.length;`);
ok(J(g, `[__c2, __c3, __c24, __cb]`).join() === '0,1,2,0', 'none in the first two waves, one from the third, two on a late sector\'s last wave, none with a boss', J(g, `[__c2, __c3, __c24, __cb]`));
g.run(`wave = 3; spawnBudget = 40; covenWaveStart(false); spawnBudget = 20; covenWaveTick();`);
ok(J(g, `covens.length`) === 1 && J(g, `enemies.filter(e => e.cov === covens[0].id).length`) === 2, 'once its share of the wave is out, a coven of two arrives together');
enter({ v2: false });
g.run(`wave = 8; spawnBudget = 60; covenWaveStart(false);`);
ok(J(g, `covenDue.length`) === 0, 'the normal game sends none');
g.run(`betweenWaves = 0.01; spawnT = 0; P.iframe = 1e9;`); steps(60 * 30);
ok(!J(g, `afxAny`) && !J(g, `enemies.some(e => AFX[e.type])`) && J(g, `P.affN`) === 0, 'and in thirty seconds of its waves nothing of this is made');
// SILENCE
enter();
g.run(`wave = 3; globalThis.__h = spawnEnemy('hush', P.x + 300, P.y, { elite: false }); __h.spd = 0; __h.cd = 1e9; P.iframe = 0; hurtPlayer(5, { src: __h, shot: {} });`);
ok(J(g, `!!P.aff.silence`) && Math.abs(J(g, `P.aff.silence.t`) - 0.8) < 1e-9, 'a HUSH hit that lands: SILENCE, 0.8 s in the first sector', J(g, `P.aff`));
g.run(`wave = 21;`);
ok(Math.abs(J(g, `affDur('silence')`) - 1.6) < 1e-9 && J(g, `(wave = 60, affDur('silence'))`) === 3, 'longer the deeper: 1.6 s in the fifth, never past 3', J(g, `affDur('silence')`));
g.run(`wave = 3; affClear(); P.shield = 1; P.shieldMax = 1; P.iframe = 0; hurtPlayer(5, { src: __h, shot: {} });`);
ok(J(g, `P.affN`) === 0 && J(g, `P.shield`) === 0, 'a shield that takes the hit takes its affliction with it');
g.run(`affClear(); bullets.length = 0; P.fireT = 0; __trig = true;`); steps(30);
const shotsFree = J(g, `bullets.length`);
g.run(`affGive('silence', 2, 0, false); bullets.length = 0;`); steps(30);
ok(shotsFree > 0 && J(g, `bullets.length`) === 0, 'SILENCED, the gun does not fire', [shotsFree, J(g, `bullets.length`)]);
steps(150);
ok(J(g, `bullets.length`) > 0 && !J(g, `!!P.aff.silence`), 'and fires again once it lifts');
g.run(`__trig = false;`);
// DEEP CUT, EXPOSED, FLAYED
enter();
g.run(`P.armor = 0; P.iframe = 0; globalThis.__d1 = hurtPlayer(10); P.iframe = 0; affGive('deepcut', 3, 0, false); globalThis.__d2 = hurtPlayer(10);
       P.iframe = 0; affGive('expose', 1, 0, true); affTick(0); globalThis.__d3 = hurtPlayer(10);`);
ok(J(g, `__d2 / __d1`) === 2, 'DEEP CUT: a blow lands twice as hard', [J(g, `__d1`), J(g, `__d2`)]);
ok(J(g, `__d3 / __d1`) === 3 && J(g, `!!P.affCo.flayed`), 'and EXPOSED with it is FLAYED: three times', J(g, `__d3`));
g.run(`affClear(); affGive('expose', 1, 0, true); P.shield = 1; P.shieldMax = 1; P.armor = 50; P.iframe = 0; globalThis.__d4 = hurtPlayer(10);`);
ok(J(g, `__d4`) === 10 && J(g, `P.shield`) === 1, 'EXPOSED: the shield does not block, and armour takes nothing off', J(g, `__d4`));
// HEX
enter();
g.run(`wave = 3; globalThis.__t = spawnEnemy('brute', P.x + 300, P.y, { elite: false }); __t.maxHp = __t.hp = 1e6; __t.spd = 0;
       damageEnemy(__t, 100, false, P.x, P.y, { silent: true, noChain: true }); globalThis.__l1 = 1e6 - __t.hp;
       affGive('hex', 3, 0, false); damageEnemy(__t, 100, false, P.x, P.y, { silent: true, noChain: true }); globalThis.__l2 = 1e6 - __t.hp - __l1;`);
ok(Math.abs(J(g, `__l2 / __l1`) - 0.6) < 1e-9, 'HEX: what you hit with lands 40% softer', [J(g, `__l1`), J(g, `__l2`)]);
// MIRE, JAM, PINNED
enter();
g.run(`__mv = [1, 0]; globalThis.__x0 = P.x;`); steps(40);
const free = J(g, `P.x - __x0`);
g.run(`P.x = __x0; P.vx = 0; affGive('mire', 3, 0, false);`); steps(40);
const mired = J(g, `P.x - __x0`);
ok(mired < free * 0.6 && mired > free * 0.35, 'MIRE: half speed', [free, mired]);
g.run(`affClear(); affGive('jam', 3, 0, false); P.dashCh = P.dashMax; __dash = true;`); steps(5);
ok(J(g, `P.dashCh`) === J(g, `P.dashMax`) && J(g, `P.dashT`) <= 0, 'JAM: no dash');
g.run(`__dash = false; affGive('mire', 3, 0, false); affTick(0); P.x = __x0; P.vx = 0;`); steps(30);
ok(J(g, `!!P.affCo.pinned`) && Math.abs(J(g, `P.x - __x0`)) < 6, 'MIRE and JAM together: PINNED, rooted where it stands', J(g, `P.x - __x0`));
g.run(`__mv = [0, 0];`);
// WITHER, ROT
enter();
g.run(`P.hp = 200; affGive('wither', 6, 0, false); P.hp = 300; affTick(1 / 60); globalThis.__w1 = P.hp;
       P.hp = 150; affTick(1 / 60); P.hp = 190; affTick(1 / 60); globalThis.__w2 = P.hp;`);
ok(J(g, `__w1`) === 200 && J(g, `__w2`) === 150, 'WITHER: nothing heals, and a blow lowers the ceiling', [J(g, `__w1`), J(g, `__w2`)]);
g.run(`affClear(); P.hp = P.maxHp = 400; affGive('wither', 6, 0, false); affGive('hex', 6, 0, false); globalThis.__r0 = P.hp;`); steps(121);
ok(Math.abs(J(g, `__r0 - P.hp`) - 20) < 0.5 && J(g, `!!P.affCo.rot`), 'WITHER and HEX: ROT, two and a half per cent a second', J(g, `__r0 - P.hp`));
g.run(`P.revive = 1; P.iframe = 0; P.hp = 1; hurtPlayer(9999);`); steps(2);
ok(J(g, `state`) === 'play' && J(g, `P.affN`) === 0 && J(g, `P.hp`) === J(g, `P.maxHp * 0.5`), 'a death cheated (SECOND WIND) takes it all off, WITHER\'s ceiling too', [J(g, `P.affN`), J(g, `P.hp`)]);
// EXECUTION
enter();
g.run(`P.hp = P.maxHp = 400; P.armor = 0; P.iframe = 0; affGive('silence', 3, 0, false); affGive('deepcut', 3, 0, false); affTick(0);`);
ok(J(g, `!!P.affCo.execution && !!P.affExec`), 'SILENCE and DEEP CUT: EXECUTION marks you');
steps(85);
ok(Math.abs(J(g, `400 - P.hp`) - 128) < 1 && J(g, `P.hitBy`) === 'EXECUTION', 'stand in it and it falls: a sixth of your health, doubled by the cut', [J(g, `400 - P.hp`), J(g, `P.hitBy`)]);
g.run(`affClear(); P.hp = 400; P.iframe = 0; affGive('silence', 3, 0, false); affGive('deepcut', 3, 0, false); affTick(0);`);
steps(30); g.run(`__mv = [1, 0];`); steps(55); g.run(`__mv = [0, 0];`);
ok(J(g, `P.hp`) === 400, 'move once it has set, and it misses', J(g, `P.hp`));
// BLACKOUT
enter();
g.run(`P.drones = 2; globalThis.__da = P.droneAng; affGive('silence', 3, 0, false); affGive('shroud', 3, 0, true); affTick(0);`); steps(10);
ok(J(g, `!!P.affCo.blackout`) && J(g, `P.droneAng`) === J(g, `__da`), 'SILENCE and SHROUD: BLACKOUT, the drones stop too');
// the casters
enter();
g.run(`wave = 16; globalThis.__v = spawnEnemy('veil', P.x + 300, P.y, { elite: false }); __v.spd = 0; __v.cd = 1e9; P.iframe = 1e9;`); steps(2);
ok(J(g, `!!P.aff.shroud && P.aff.shroud.held === 1`), 'a caster\'s curse is on you the moment it arrives (SHROUD, from a VEIL)');
steps(120);
ok(J(g, `!!P.aff.shroud`), 'and holds while it stands');
g.run(`killEnemy(__v);`); steps(30);
ok(!J(g, `!!P.aff.shroud`), 'kill it and the curse lifts');
g.run(`globalThis.__v2 = spawnEnemy('breach', P.x + 300, P.y, { elite: false }); __v2.spd = 0; __v2.cd = 1e9; __v2.hacked = true;`); steps(5);
ok(!J(g, `!!P.aff.expose`), 'a caster taken (THE HACKER) curses nobody');
g.run(`__v2.dead = true;`); steps(2);
// TETHER
enter();
g.run(`wave = 16; globalThis.__a = spawnEnemy('anchor', P.x - 60, P.y, { elite: false }); __a.spd = 0; __a.cd = 1e9; P.iframe = 1e9; __mv = [1, 0];`); steps(180);
ok(J(g, `Math.hypot(P.x - __a.x, P.y - __a.y)`) < J(g, `TETHER_LEN + 25`) && J(g, `!!P.aff.tether`), 'TETHER: chained, no further than the chain', J(g, `Math.hypot(P.x - __a.x, P.y - __a.y)`));
g.run(`__mv = [0, 0];`);
// MARKED
enter();
const bend = mark => J(g, `(() => {
  ${mark ? `const s = spawnEnemy('seer', P.x - 600, P.y - 300, { elite: false }); s.spd = 0; s.cd = 1e9;` : ''}
  P.iframe = 1e9; ebullets.length = 0;
  ebullets.push({ x: P.x + 160, y: P.y - 300, vx: 0, vy: 300, r: 6, dmg: 1, life: 5, col: '#fff' });
  const b = ebullets[0];
  for (let i = 0; i < 40; i++) update(1 / 60);
  return b.x - P.x;
})()`);
const straight = bend(false), bent = bend(true);
ok(Math.abs(straight - 160) < 1 && bent < 150, 'MARKED: their rounds bend toward you (a SEER stands)', [straight, bent]);
// THE BEAT
enter();
g.run(`wave = 8; globalThis.__c = covenSpawn(COVENS.find(c => c.k === 'quiet'));
       let i = 0; for (const e of enemies) if (e.cov === __c.id) { e.x = P.x + 220 + i * 60; e.y = P.y + 40 * i; i++; }
       P.iframe = 1e9; __c.t = 1.2;`);
steps(30);
ok(J(g, `enemies.filter(e => e.cov === __c.id).every(e => e.tele > 0)`), 'a coven lights up together before it strikes');
g.run(`globalThis.__hit = null; for (let i = 0; i < 90; i++) { update(1 / 60); if (ebullets.some(b => b.aff === 'silence')) { __hit = enemies.filter(e => e.type === 'flayer' && e.cov === __c.id).map(e => e.lungeT > 0); break; } }`);
ok(J(g, `__hit`) && J(g, `__hit`).length && J(g, `__hit`).every(Boolean), 'and strikes together: the HUSH\'s bolt and the FLAYER\'s lunge on the same beat', J(g, `__hit`));
g.run(`globalThis.__cr = credits; for (const e of enemies) if (e.cov === __c.id) killEnemy(e);`); steps(3);
ok(J(g, `covens.length`) === 0 && J(g, `credits - __cr`) > 0, 'a coven put down entirely pays', J(g, `credits - __cr`));
// names on the report
ok(J(g, `hitName(spawnEnemy('flayer', P.x + 300, P.y, { elite: false }))`) === 'FLAYER', 'what killed you is named, though it has no codex entry yet');
ok(!J(g, `Codex.e.has('flayer')`), 'and nothing is written in the codex for it');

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
  wave = 1;                              // (the normal game's curve reads wave 0 as loop -1: health below zero)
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
