#!/usr/bin/env node
/* ===========================================================================
   THE ENDGAME'S DOORS — the test: `npm run test:endgame` (10 Dec 2026)

   The long-standing bugs the user named, and the ones like them, in the game
   (index.html), booted in Node (scripts/lib/game-vm.mjs):

     THE SHOPKEEPER'S LIBRARY  left only where libraries are (THE FRACTURE
                   open), never in a rush; and it never opens THE UNWRITTEN
     THE UNWRITTEN'S DOOR      a library from NULL on (or ROOT's, or THE
                   FOUNDER's) and half the codex (UNW_CODEX); the Bookkeeper
                   says how far off half is; never in a daily or a challenge
     THE DEV'S QUESTION        only in an ordinary run: never a daily, a
                   rush, a challenge or an event, though the profile owes it
     THE AMALGAM, AGAIN        once he is down, offered in every run from
                   wave 25 (DEV_AGAIN); no puts it off for that run only;
                   never while a library's door stands (THE UNWRITTEN first)
     THE UNWRITTEN, THEN THE DEV  closing it always brings his question,
                   whatever came before in the run
     THE STANDS    THE FOUNDER, again: a door in the hub once THE TRIBUNAL
                   is won; a fight that records nothing and ends in the hub
     THE BOSS HALL every boss put down, fought again with a build picked by
                   hand: who is in it, the picker, the fight in its own sector,
                   won and lost back to the build, nothing recorded; and the
                   hall itself a room of statues with candles, walked as THE
                   HOLE's is
   ========================================================================= */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, canvasCalls } from './lib/game-vm.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const IDX = path.join(here, '..', 'index.html');
const STEP = 1 / 60;
let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; console.log('  ✓ ' + what); return; }
  fails++;
  console.log('  ✗ ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('\n' + t);

const g = loadGame(IDX, { w: 1280, h: 720 });
const J = code => JSON.parse(g.run(`JSON.stringify(${code})`));
g.run(`pageDead = true; Save.profile.name = 'PILOT'; Save.profile.gfxSeen = GFX_VER; Save.profile.logSeen = LOG_VER;
  Save.profile.tutDone = true; Save.profile.firstFlight = 'no'; Save.profile.runs = 5; state = 'menu';
  globalThis.__mv = [0, 0];
  inputSource = rec => { rec.mx = __mv[0]; rec.my = __mv[1]; rec.trig = false; rec.lmb = false; rec.auto = false;
    rec.dash = false; rec.touch = false; rec.taim = null; rec.local = false;
    rec.press = inputQueue.splice(0); rec.held = ''; rec.ax = P.x + 300; rec.ay = P.y; };
  // a codex holding the first share of what a full one owes (Codex.need), enemies and bosses first, then cards
  globalThis.__codex = (share, less = 0) => {
    const c = { e: new Set(), u: new Set(), m: new Set(), b: new Set(), z: new Set() };
    const all = Object.keys(CODEX_E).filter(k => codexOwed(k)).map(k => ['e', k])
      .concat(Object.keys(BOSSES).filter(k => !BOSSES[k].secret && !BOSSES[k].up).map(k => ['e', k]))
      .concat(UPGRADES.filter(x => !x.lock && !x.pilot).map(x => ['u', x.id]));
    for (const [s, k] of all.slice(0, Math.max(0, Math.ceil(all.length * share) - less))) c[s].add(k);
    return c;
  };`);

// a fresh run on a save with these flags, the room emptied and nothing coming
function enter(flags = {}, pilot = 'runner') {
  g.run(`(() => {
    const f = ${JSON.stringify(flags)};
    Save.profile.v2beta = f.v2 ? 'in' : 'out';
    for (const k of ['altPath', 'amalgamDone', 'devTalkDue', 'trueEnd', 'tribunalDone', 'metFounder', 'outsiderIn', 'keeperDone'])
      Save.profile[k] = !!f[k];
    Chal.on = null;
    runCharNext = CHARS.findIndex(c => c.id === '${pilot}'); runSeedNext = 11; resetGame(); state = 'play';
    enemies.length = 0; ebullets.length = 0; bullets.length = 0; hazards.length = 0; spawnBudget = 0; spawnT = 1e9;
    betweenWaves = 1e9; bossAlive = false; libraryPortal = null; portals.length = 0; awaitingPortal = false;
    P.x = (arena.x0 + arena.x1) / 2; P.y = (arena.y0 + arena.y1) / 2; P.iframe = 1e9;
  })()`);
}
const steps = n => g.run(`for (let i = 0; i < ${n}; i++) { if (state === 'dead' || state === 'devtalk') break; update(${STEP}); }`);

console.log('THE ENDGAME\'S DOORS');

section('THE SHOPKEEPER\'S LIBRARY');
const shopkeeperDown = () => g.run(`(() => {
  const e = spawnEnemy('boss', P.x + 300, P.y, { boss: 'shopkeeper' }); e.took = 0; e.dead = true;
  bossAlive = true; libraryPortal = null; onBossDefeat(e);
})()`);
enter();
shopkeeperDown();
ok(J(`libraryPortal`) === null, 'no portals yet (THE FRACTURE shut): he leaves no library', J(`libraryPortal`));
enter({ altPath: true });
shopkeeperDown();
ok(J(`libraryPortal && libraryPortal.boss`) === 'shopkeeper', 'THE FRACTURE open: his ledger is left, as any boss\'s library is');
enter({ altPath: true });
g.run(`Chal.on = { rush: true, m: {} };`);
shopkeeperDown();
ok(J(`libraryPortal`) === null, 'and never in a rush, whose bosses leave none');
g.run(`Chal.on = null;`);

section('THE UNWRITTEN\'S DOOR');
enter({ altPath: true });
const talks = (book, share, less = 0) => J(`(() => {
  RUN.codex = __codex(${share}, ${less}); state = 'library'; malwareOffer = null; libraryBook = BOOKS['${book}'];
  const t = keeperTalks(); const line = keeperLine(); state = 'play'; libraryBook = null; return { t, line };
})()`);
ok(J(`UNW_CODEX`) === 0.5, 'it asks for half the codex (UNW_CODEX)');
ok(!talks('shopkeeper', 1).t, 'THE SHOPKEEPER\'s library never opens it, even with the whole codex: he can be called out of any shop');
ok(!talks('archivist', 1).t, 'nor a library from before NULL');
const nullEmpty = talks('nullcore', 0);
ok(!nullEmpty.t && /to go/.test(nullEmpty.line), 'NULL\'s library with an empty codex: shut, and he says how far off half is', nullEmpty.line);
ok(!talks('nullcore', 0.5, 1).t, 'one entry short of half: still shut');
ok(talks('nullcore', 0.5).t, 'half the codex, at NULL\'s library: the door');
ok(talks('root', 0.5).t && talks('founder', 0.5).t, 'and at ROOT\'s and THE FOUNDER\'s');
ok(J(`Codex.halfLeft(__codex(0))`) === J(`(() => { const h = Codex.have(__codex(0)); return Math.ceil((h.needE + h.needU) * 0.5); })()`),
   'an empty codex is the whole half away');
const daily = J(`(() => {
  RUN.codex = __codex(1); Chal.on = { daily: true, m: {} }; state = 'library'; malwareOffer = null; libraryBook = BOOKS.nullcore;
  const r = { t: keeperTalks(), w: keeperWants(), line: keeperLine() }; Chal.on = null; state = 'play'; libraryBook = null; return r;
})()`);
ok(!daily.t && !daily.w, 'in a daily (a shared rule sheet), neither his door nor his fight, whatever the codex', daily);
g.run(`RUN.codex = __codex(0.5); state = 'library'; libraryBook = BOOKS.nullcore; startTalk(); talkAsk = true; uiArm = 0; talkAnswer(true);`);
ok(J(`!!unwritten`), 'through it, THE UNWRITTEN');
g.run(`unwritten = null; enemies.length = 0; bossAlive = false;`);

section('THE DEV\'S QUESTION: ONLY IN AN ORDINARY RUN');
enter({ devTalkDue: true });
steps(60 * 6);
ok(J(`state`) === 'devtalk' && !J(`devAgain`), 'an ordinary run owed it (THE UNWRITTEN closed): he asks, with his first question');
g.run(`state = 'menu'; Save.profile.devTalkDue = true; Save.profile.amalgamDone = false; Save.profile.v2beta = 'out';
       startDaily(); state = 'play'; enemies.length = 0; ebullets.length = 0; spawnBudget = 0; spawnT = 1e9; betweenWaves = 1e9; bossAlive = false; P.iframe = 1e9;`);
steps(60 * 8);
ok(J(`state`) === 'play' && !!J(`Chal.on && Chal.on.daily`), 'a daily owed it too: he says nothing', J(`state`));
g.run(`Chal.on = null;`);
enter({ devTalkDue: true });
g.run(`Chal.on = { rush: true, m: {} };`);
steps(60 * 8);
ok(J(`state`) === 'play', 'nor in a rush');
g.run(`Chal.on = null;`);

section('THE AMALGAM, AGAIN');
enter({ amalgamDone: true });
g.run(`wave = 3;`);
steps(60 * 8);
ok(J(`state`) === 'play', 'beaten once: not before wave 25');
g.run(`wave = 25; devTalkT = 3.2;`);
steps(60 * 6);
ok(J(`state`) === 'devtalk' && J(`devAgain`), 'from wave 25, the dev offers him again (DEV_AGAIN)');
ok(J(`devLines() === DEV_AGAIN`) && J(`DEV_AGAIN.length`) >= 3, 'his rematch lines, not his first question');
g.run(`devAsk = true; uiArm = 0; devAnswer(false);`);
ok(J(`state`) === 'play' && J(`devTalkSaidNo`), 'no: he goes quiet');
g.run(`devTalkT = 3.2;`); steps(60 * 8);
ok(J(`state`) === 'play', 'for the rest of that run');
enter({ amalgamDone: true });
g.run(`wave = 25; devTalkT = 3.2;`); steps(60 * 6);
ok(J(`state`) === 'devtalk' && J(`devAgain`), 'and the next run that comes as far, he asks again');
g.run(`devAsk = true; uiArm = 0; devAnswer(true);`);
ok(J(`state`) === 'amalcut', 'yes: THE AMALGAM is built again');
g.run(`amalCut = null; state = 'play';`);
enter({ amalgamDone: true, v2: true });
g.run(`wave = 25; devTalkT = 3.2;`); steps(60 * 6);
ok(J(`state`) === 'devtalk' && J(`devAgain`), 'the same in a 2.0 run');
enter({ amalgamDone: false });
g.run(`wave = 25; devTalkT = 3.2;`); steps(60 * 6);
ok(J(`state`) === 'play', 'never beaten and never owed: nothing');

section('THE UNWRITTEN, THEN THE DEV (the user, 10 Dec: "i just faught unwritten and the devtalk didn\'t start")');
// THE AMALGAM beaten, NULL down at wave 25, its library standing
enter({ amalgamDone: true, altPath: true });
g.run(`wave = 25; placePortal({ kind: 'library', boss: 'nullcore' }); devTalkT = 3.2;`);
steps(60 * 6);
ok(J(`state`) === 'play', 'a library door standing in the room: no offer cuts in ahead of it', J(`state`));
g.run(`libraryPortal = null; devTalkT = 3.2;`);
steps(60 * 6);
ok(J(`state`) === 'devtalk' && J(`devAgain`), 'the door gone: the rematch is offered');
g.run(`devAsk = true; uiArm = 0; devAnswer(false);`);
ok(J(`devTalkSaidNo`), 'and turned down');
g.run(`RUN.codex = __codex(1); state = 'library'; malwareOffer = null; libraryBook = BOOKS.nullcore; startTalk(); talkAsk = true; uiArm = 0; talkAnswer(true);`);
ok(J(`!!unwritten`), 'then THE UNWRITTEN, through NULL\'s library');
g.run(`unwWin();`);
steps(60 * 5);
ok(J(`state`) === 'devtalk' && !J(`devAgain`), 'closed: the dev speaks, his own question, though THE AMALGAM was beaten and the rematch turned down', [J(`state`), J(`devAgain`)]);
g.run(`devAsk = true; uiArm = 0; devAnswer(true);`);
ok(J(`state`) === 'amalcut', 'and yes is THE AMALGAM');
g.run(`amalCut = null; state = 'play';`);
enter({ altPath: true });
g.run(`wave = 25; RUN.codex = __codex(1); state = 'library'; malwareOffer = null; libraryBook = BOOKS.nullcore; startTalk(); talkAsk = true; uiArm = 0; talkAnswer(true); unwWin();`);
steps(60 * 5);
ok(J(`state`) === 'devtalk' && !J(`devAgain`), 'the first time through, the same');

section('THE STANDS: THE FOUNDER, AGAIN');
const toDoor = () => g.run(`(() => { const sd = hubPos(STANDS_AT); P.x = sd.x; P.y = sd.y + 10; hubNear(P); })()`);
g.run(`state = 'menu'; Save.profile.tribunalDone = false; Save.profile.outsiderIn = true; enterHub();`);
toDoor();
ok(J(`hub.kind`) !== 'stands', 'no door before THE TRIBUNAL is won');
g.run(`exitHub(); Save.profile.tribunalDone = true; enterHub();`);
toDoor();
ok(J(`hub.kind`) === 'stands', 'won once: a door in the hub, across the floor from THE OUTSIDER');
const runs0 = J(`Save.profile.runs`), best0 = J(`Save.profile.best || 0`);
g.run(`globalThis.__hp0 = CHAR().hp; hub.met = true; hubTut.on = false; hubInteract(P);`);   // (his first-visit lesson, done)
ok(J(`!!RUN.stands`) && J(`!!tribunal`) && J(`bossAlive`) && !J(`inHub`) && J(`state`) === 'play', 'through it: his room, straight away', [J(`!!RUN.stands`), J(`!!tribunal`), J(`state`)]);
ok(J(`P.maxHp`) === J(`Math.round(__hp0 * STANDS_HULL)`), 'a fresh hull, come in at three times its health', [J(`P.maxHp`), J(`__hp0`)]);
ok(!J(`runSaveable()`), 'a rematch is no run to keep (CONTINUE)');
g.run(`tribunal.over = 7.3; P.iframe = 1e9;`);
g.run(`update(${STEP})`);
ok(J(`tribunal`) === null && J(`libraryPortal`) === null && J(`!!RUN.stands`), 'won: no library, no level, he sits there');
g.run(`for (let i = 0; i < 300; i++) update(${STEP});`);
ok(J(`inHub`) && !J(`!!RUN.stands`), 'and back to the hub');
ok(J(`Save.profile.runs`) === runs0 && J(`Save.profile.best || 0`) === best0, 'nothing recorded', [J(`Save.profile.runs`), runs0]);
toDoor();
g.run(`hub.met = true; hubTut.on = false; hubInteract(P); P.iframe = 0; P.revive = 0; P.hp = 1; hurtPlayer(9999);`);
ok(J(`state`) === 'dead' && J(`lastStats && lastStats.stands`), 'lost: no run, no death screen of its own', J(`state`));
g.run(`handleKey('enter');`);
ok(J(`state`) === 'dead', 'a key on the way out does not start a run');
g.run(`for (let i = 0; i < 200; i++) update(${STEP});`);
ok(J(`inHub`) && J(`state`) === 'play', 'a beat, and back to the hub', J(`state`));
ok(J(`Save.profile.runs`) === runs0, 'and still nothing recorded');
g.run(`exitHub();`);

section('THE BOSS HALL (the user, 10 Dec: "fight all the bosses you\'ve defeated with upgrades you can pick by hand")');
g.run(`state = 'menu'; for (const k of ['trueEnd', 'amalgamDone', 'rootDone', 'tribunalDone', 'keeperDone']) Save.profile[k] = false;
       Save.profile.bestWave = 0; Save.profile.otherKills = 0; for (const k of Object.keys(Tales.n)) if (k.startsWith('k:')) delete Tales.n[k];`);
ok(!J(`hallAny()`), 'nothing put down yet: nobody in the hall');
g.run(`Save.profile.bestWave = 12;`);
ok(J(`[hallBeaten('warden'), hallBeaten('forgeheart'), hallBeaten('broodmother')]`).join() === 'true,true,false', 'a run past wave 12: THE WARDEN and FORGEHEART are in it, BROODMOTHER is not');
ok(!J(`hallBeaten('shopkeeper')`), 'but not THE SHOPKEEPER: getting past wave 10 says nothing about him');
g.run(`Tales.n['k:curator'] = 1; Save.profile.amalgamDone = true; Save.profile.tribunalDone = true;`);
ok(J(`hallBeaten('curator') && hallBeaten('amalgam') && hallBeaten('founder')`) && !J(`hallBeaten('root')`), 'felled once (FORGOTTEN TALES\' count), or its ending won: in it');
ok(!J(`HALL.some(h => h.k === 'onepointoh')`), 'never ONE POINT OH: his fight takes the whole game back');
// THE BOSS HALL, AS A HALL (the user, 10 Dec: "make it into a hall of statues with candles instead, like 'the hole'")
const stand = k => g.run(`(() => { const q = hallPos(HALL.findIndex(h => h.k === '${k}')); P.x = q.x; P.y = q.y + 100; P.vx = P.vy = 0; })();
  for (let i = 0; i < 90; i++) update(1 / 60);`);
g.run(`Tales.n['k:warden'] = 14; openHall(); for (let i = 0; i < 130; i++) update(1 / 60);`);
ok(J(`state === 'play' && inHub && hubHall && wave === 0 && !enemies.length && !RUN.hall`), 'BOSS HALL is a room, walked as THE HOLE\'s is: no wave, nothing in it');
ok(J(`HALL.every((h, i) => (hallRoom.rise[i] > 0.99) === hallBeaten(h.k) && (hallBeaten(h.k) || hallRoom.rise[i] === 0))`),
   'the ones put down stand up on their plinths; the rest stay down in the floor', J(`hallRoom.rise`));
ok(J(`[hallCandleN('curator'), hallCandleN('warden'), hallCandleN('founder')].join()`) === '1,9,1', 'a candle for every time it was put down, nine at most (one, for one put down by its ending)');
const drew = canvasCalls(); g.run(`render();`);
ok(canvasCalls() - drew > 2000, 'the room draws: floor, candles, plinths, and each statue as the game draws it', canvasCalls() - drew);
ok(J(`codexLiveBare`) === false, 'and the fight\'s glow is back on for the fight');
stand('broodmother');
ok(J(`hallRoom.kind === 'statue' && HALL[hallRoom.near].k === 'broodmother'`), 'standing at one: the prompt is for it');
ok(J(`hallRoom.rise[HALL.findIndex(h => h.k === 'broodmother')]`) > 0.3 && J(`hallRoom.rise[HALL.findIndex(h => h.k === 'broodmother')]`) < 0.45,
   'not put down: it strains halfway up and no further, as the hole\'s sealed ones do');
g.run(`handleKey('e');`);
ok(J(`state === 'play' && hubHall`) && /RUN FIRST/.test(J(`Hall.msg`)), 'E at it: it will not open, and says why');
stand('warden');
ok(J(`hallRoom.open[HALL.findIndex(h => h.k === 'warden')]`) > 0.9 && J(`hallRoom.flare[HALL.findIndex(h => h.k === 'warden')]`) > 0.9,
   'one put down: its candles flare and the door in its base opens while you stand at it');
g.run(`handleKey('e'); uiArm = 0; Hall.kits[CHAR().id] = {};`);
ok(J(`state`) === 'hallkit' && J(`Hall.wave`) === 5 && !J(`inHub || hubHall`), 'E at it: its build, at the wave a run meets it (out of the room, to the page)');
g.run(`hallKitKey('escape'); for (let i = 0; i < 40; i++) update(1 / 60);`);
ok(J(`state === 'play' && inHub && hubHall && hallRoom.near >= 0 && HALL[hallRoom.near].k === 'warden'`), 'ESC from the build: back in the hall, standing at it');
ok(J(`hallRoom.rise[0]`) === 1, 'with the statues already up');
g.run(`handleKey('e'); uiArm = 0; Hall.kits[CHAR().id] = {};`);
ok(J(`state`) === 'hallkit' && J(`Hall.k`) === 'warden', 'and E again is its build');
const u0 = J(`(() => { const u = hallPool(CHAR().id).find(x => (x.max || 1) >= 3); return { id: u.id, max: u.max }; })()`);
g.run(`(() => { const u = UPGRADES.find(x => x.id === '${u0.id}'); for (let i = 0; i < ${u0.max}; i++) hallCard(u, 1); })()`);
ok(J(`hallKit()['${u0.id}'] | 0`) === u0.max, 'a card, clicked up to its cap');
g.run(`hallCard(UPGRADES.find(x => x.id === '${u0.id}'), 1);`);
ok(J(`hallKit()['${u0.id}'] | 0`) === 0, 'and once more, round to none');
g.run(`hallCard(UPGRADES.find(x => x.id === '${u0.id}'), -1);`);
ok(J(`hallKit()['${u0.id}'] | 0`) === u0.max, 'one less from none: back to the cap');
ok(J(`hallPool('stitches').every(u => u.pilot === 'stitches')`) && J(`hallPool('ember').every(u => !LANCE_DEAD.includes(u.id))`), 'each pilot is offered only what it could be dealt');
g.run(`hallWaveBy(3); Hall.kits[CHAR().id] = { '${u0.id}': 2 };`);
const c0 = J(`Codex.e.size`), runs1 = J(`Save.profile.runs`), best1 = J(`Save.profile.best || 0`);
g.run(`hallKitKey('enter');`);
ok(J(`!!RUN.hall && freeRun && bossAlive && stage.boss === 'warden' && wave === 8`), 'FIGHT: THE WARDEN, in THE GRID, at the wave chosen, in a sandbox', [J(`stage.name`), J(`wave`)]);
ok(J(`P.up['${u0.id}']`) === 2 && J(`Object.keys(P.up).length`) === 1, 'the hull carries what was picked, and nothing else', J(`P.up`));
g.run(`handleKey('\\\\');`);
ok(!J(`freeOpen`), 'and not the sandbox\'s console');
g.run(`for (const e of enemies) if (e.type === 'boss' && !e.dead) { e.floor = undefined; damageEnemy(e, 1e9, false, P.x, P.y); }`);
ok(J(`RUN.hall && RUN.hall.done`) && !J(`bossAlive`) && J(`libraryPortal`) === null && J(`state`) === 'play', 'put down: no shop, no gate, no library');
g.run(`for (let i = 0; i < 260; i++) update(1 / 60);`);
ok(J(`state`) === 'hallkit' && !J(`RUN.hall`) && !J(`freeRun`), 'and back to the build', J(`state`));
ok(J(`Hall.last && Hall.last.won && Hall.last.k === 'warden'`), 'its card says so');
ok(J(`Codex.e.size`) === c0 && J(`Save.profile.runs`) === runs1 && J(`(Save.profile.best || 0)`) === best1, 'nothing recorded: the codex, the runs, the best');
g.run(`hallKitKey('enter'); P.iframe = 0; P.revive = 0; P.hp = 1; hurtPlayer(9999);`);
ok(J(`state`) === 'dead' && J(`lastStats && lastStats.hall`), 'lost: no run, no death screen of its own');
g.run(`handleKey('enter');`);
ok(J(`state`) === 'dead', 'a key on the way out starts nothing');
g.run(`for (let i = 0; i < 200; i++) update(1 / 60);`);
ok(J(`state`) === 'hallkit' && J(`Hall.last && !Hall.last.won`), 'a beat, and back to the build');
g.run(`hallKitKey('enter'); state = 'pause'; quitToMenu();`);
ok(J(`state`) === 'hallkit' && !J(`RUN.hall`), 'left from the pause screen: back to the build too');
for (const [k, has] of [['keeper', `bossAlive`], ['shopkeeper', `bossAlive`], ['unwritten', `!!unwritten`], ['amalgam', `!!amalgam`], ['root', `!!root`], ['founder', `!!tribunal`]]) {
  g.run(`Save.profile.keeperDone = Save.profile.trueEnd = Save.profile.rootDone = true; Tales.n['k:shopkeeper'] = 1;
         openHallKit(HALL.findIndex(h => h.k === '${k}')); uiArm = 0; hallGo();`);
  ok(J(`!!RUN.hall`) && J(has), k + ': its own fight, straight away');
  g.run(`hallBack();`);
}
g.run(`Save.profile.amalgamDone = true; openHallKit(HALL.findIndex(h => h.k === 'amalgam')); uiArm = 0; hallGo();
       for (const p of amalgam.parts) { p.e.hp = 0; p.e.dead = true; }`);
g.run(`for (let i = 0; i < 6; i++) update(1 / 60);`);
ok(!J(`!!outro`) && J(`RUN.hall && RUN.hall.done`) && J(`Save.profile.amalgamDone`) === true, 'THE AMALGAM put down in it: no ending, the page stays up');
g.run(`hallBack(); state = 'menu';`);
g.run(`openHallKit(HALL.findIndex(h => h.k === 'founder')); uiArm = 0; hallGo(); for (let i = 0; i < 30; i++) update(1 / 60); state = 'pause'; quitToMenu(); uiArm = 0; hallKitKey('escape');
       for (let i = 0; i < 40; i++) update(1 / 60);`);
ok(J(`state === 'play' && hubHall && HALL[hallRoom.near].k === 'founder' && !tribunal && !RUN.hall`), 'a fight left, then ESC from its build: back in the hall, at THE FOUNDER\'s dais');
g.run(`P.x = HUB_ORIGIN.x + HALL_DOOR.x; P.y = HUB_ORIGIN.y + HALL_DOOR.y - 30; update(1 / 60); handleKey('e');`);
ok(J(`state === 'menu' && !inHub && !hubHall`), 'the arch you came in by: back to the menu');
g.run(`openHall(); update(1 / 60); state = 'pause'; quitToMenu();`);
ok(J(`state === 'menu' && !inHub && !hubHall`), 'quit from the pause screen in the hall: out of it');
g.run(`openHall(); update(1 / 60); enterHub(); for (let i = 0; i < 30; i++) update(1 / 60);`);
ok(J(`inHub && !hubHall && hub.near !== undefined`), 'and THE HOLE\'s room after it is THE HOLE\'s again');
g.run(`exitHub();`);

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
