/* ===========================================================================
   No promise shared between requests (src/once.js).

   A Worker's promise belongs to the request that made it: if that request
   ends first, the promise never settles, and another request awaiting it
   fails ("This promise was created by a request that has since ended"). The
   tables' setup used to keep one such promise in module scope for every
   request, so one dropped request broke /api/quests, /api/snow and the rest
   for the whole isolate (9 Dec 2026).

   Here a request whose setup never settles stands in for the dropped one;
   the next request must still get through, on a database of its own.

     npm run test:once
   ========================================================================= */
import { readFileSync, readdirSync } from 'node:fs';
import { makeD1 } from './lib/d1-sqlite.mjs';
import { once } from '../src/once.js';

let fails = 0, passes = 0;
function ok(cond, what, extra) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FAIL  ' + what + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 400) : ''));
}
const section = t => console.log('· ' + t);

// a request cut off mid-setup: nothing it started ever settles
const never = () => new Promise(() => {});
const dropped = { batch: never, exec: never,
                  prepare: () => ({ bind() { return this; }, run: never, all: never, first: never }) };
// settles within `ms`, or says it did not
const within = (p, ms = 1000) => Promise.race([p.then(() => 'done', e => 'threw: ' + (e && e.message)),
                                               new Promise(r => setTimeout(() => r('hung'), ms))]);

/* ---------------------------------------------------------------------- */
section('once(): a flag, not a promise');
{
  let runs = 0;
  const step = once(async db => { runs++; if (db === 'dropped') await never(); if (db === 'bad') throw new Error('no'); });
  step('dropped');
  ok(await within(step('ok')) === 'done', 'a step cut off before it settled does not hold up the next request');
  ok(runs === 2, 'which ran the step itself', runs);
  ok(await within(step('ok')) === 'done' && runs === 2, 'once done, the step is skipped', runs);

  let tries = 0;
  const flaky = once(async () => { if (++tries === 1) throw new Error('D1 busy'); });
  ok(/D1 busy/.test(await within(flaky())), 'a step that fails says so');
  ok(await within(flaky()) === 'done' && tries === 2, 'and the next request tries it again', tries);
}

/* ---------------------------------------------------------------------- */
section('every table\'s setup, after a dropped request');
{
  const mods = {
    auth: 'ensureAuth', bug: 'ensureBugs', felled: 'ensureFelled', market: 'ensureMarket', packs: 'ensurePacks',
    quests: 'ensureQuests', snow: 'ensureSnow', survey: 'ensureSurvey', tales: 'ensureTales', vault: 'ensureVault',
    wallet: 'ensureWallet'
  };
  for (const [file, fn] of Object.entries(mods)) {
    const ensure = (await import(`../src/${file}.js`))[fn];
    ensure(dropped);                       // the first request in the isolate, cut off
    const DB = makeD1();
    const got = await within(ensure(DB));
    const tables = DB.sql.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'`).get().n;
    ok(got === 'done' && tables > 0, `${fn}: the next request sets the tables up itself`, { got, tables });
  }
}

/* ---------------------------------------------------------------------- */
section('no module keeps its setup as a promise');
{
  const src = new URL('../src/', import.meta.url);
  for (const f of readdirSync(src).filter(f => f.endsWith('.js'))) {
    const s = readFileSync(new URL(f, src), 'utf8');
    ok(!/\blet ready\b|\bif \(!ready\) ready =/.test(s), `src/${f}: setup goes through once()`);
  }
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
