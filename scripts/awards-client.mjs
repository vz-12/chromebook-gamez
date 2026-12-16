/* ===========================================================================
   THE GAME'S SIDE OF AN AWARD SYNC — `npm run test:awards-client`
   (index.html: Awards.sync; the server's side is scripts/awards.mjs)

   The game loaded in plain Node (scripts/lib/game-vm.mjs), its network a
   reply this test chooses. A skin the SERVER handed out (via 'GRANTED') and
   a well-formed reply no longer lists is taken back, so a grant removed on
   the server (a dev account's cosmetics, 7 Dec 2026) leaves the profile on
   its next sync. Nothing else is: not a podium, not a skin earned in the
   game, not anything on a reply that is not a list.
   ========================================================================= */
import { loadGame } from './lib/game-vm.mjs';

let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('· ' + t);

let reply;
const g = loadGame('index.html', { search: '?beta=1', before: w => {
  w.fetch = async () => ({ ok: true, status: 200, json: async () => reply });
} });
const R = c => g.run(c);
const tick = () => new Promise(r => setImmediate(r));
const held = () => R(`Awards.list().map(a => a.skin ? 'skin:' + a.skin : a.perk ? 'perk:' + a.perk : 'podium:' + a.season)`).slice().sort();
const seed = () => R(`Save.profile.awards = Awards.clean([
  { season: '2026-08', rank: 2, name: 'x' },
  { skin: 'draft', via: 'GRANTED' }, { skin: 'laurel', via: 'GRANTED' }, { skin: 'void-sovereign', via: 'GRANTED' },
  { skin: 'rush-king', via: 'BOSS RUSH' }, { perk: 'unlock-all', via: 'GRANTED' }])`);
async function sync() { await R('Awards.sync()'); for (let i = 0; i < 5; i++) await tick(); }

section('a grant the server still lists stays; one it has taken back goes');
{
  seed();
  reply = { awards: [{ skin: 'draft', via: 'GRANTED' }, { perk: 'unlock-all', via: 'GRANTED' }] };
  await sync();
  const h = held();
  ok(h.includes('skin:draft'), 'a skin still granted stays', h);
  ok(!h.includes('skin:laurel') && !h.includes('skin:void-sovereign'), 'skins no longer granted are gone', h);
  ok(h.includes('skin:rush-king'), 'a skin earned in the game stays', h);
  ok(h.includes('podium:2026-08'), 'a podium stays', h);
  ok(R('devHeld("laurel")') === false && R('devHeld("draft")') === true, 'and the game agrees on what is held');
}

section('a reply that is not a list takes nothing');
{
  seed();
  reply = { nope: 1 };
  await sync();
  const h = held();
  ok(['skin:draft', 'skin:laurel', 'skin:void-sovereign', 'skin:rush-king', 'podium:2026-08'].every(x => h.includes(x)), 'every award still held', h);
}

section('an empty list (signed out, or nothing granted): the server\'s grants go, the rest stays');
{
  seed();
  reply = { awards: [] };
  await sync();
  const h = held();
  ok(!h.some(x => ['skin:draft', 'skin:laurel', 'skin:void-sovereign'].includes(x)), 'no granted skin is left', h);
  ok(h.includes('skin:rush-king') && h.includes('podium:2026-08'), 'the earned skin and the podium are', h);
}

section('a skin wanted again is given again');
{
  reply = { awards: [{ skin: 'laurel', via: 'GRANTED' }] };
  await sync();
  ok(held().includes('skin:laurel'), 'a skin granted after it was taken back comes back', held());
}

section('a SECRET skin written into a save by hand goes on the next sync that does not list it');
{
  R(`Save.profile.awards = Awards.clean([{ skin: 'ember-gift', via: 'BOSS RUSH' }, { skin: 'rush-king', via: 'BOSS RUSH' }])`);
  ok(R('devHeld("ember-gift")') === true, 'held until the server is asked');
  reply = { awards: [] };
  await sync();
  const h = held();
  ok(!h.includes('skin:ember-gift'), 'KHEPRI, which only the server hands out, is gone', h);
  ok(h.includes('skin:rush-king'), 'a skin earned in the game, written the same way, stays', h);
  reply = { awards: [{ skin: 'ember-gift', via: 'GRANTED' }] };
  await sync();
  ok(held().includes('skin:ember-gift'), 'and the profile it is granted to keeps it', held());
  reply = { nope: 1 };
  await sync();
  ok(held().includes('skin:ember-gift'), 'a reply that is not a list takes nothing', held());
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
