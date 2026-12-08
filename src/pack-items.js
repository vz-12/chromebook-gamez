/* ===========================================================================
   THE PACKS AND WHAT IS IN THEM — the data (src/packs.js draws; src/looks.js
   lists the looks a pack can give beside every other look, owned the same
   way, in look_grants).

   Two packs in year one:
     YEAR 1 OG PACK            the year's own: its sectors, its bosses, its
                               firsts. Bought with VOID CREDITS, any time,
                               and behind most of the calendar's doors
     YEAR 1 CELEBRATION PACK   Christmas's: THE FIRST SNOW's. Never sold:
                               only behind the calendar's starred doors

   A pack is drawn on the server, never on a machine: each slot rolls a
   rarity by its weight, then a look of that rarity the account does not
   already hold. Nothing is ever drawn twice: a rarity with nothing left
   gives the nearest one that has something, and a slot with nothing left in
   the whole set pays DUPE_REFUND back instead. The odds are shown on every
   pack (the game reads them from here, through /api/packs).

   The looks are SHIP cosmetics (the user, 6-7 Dec 2026), twenty a pack at
   first; the OG pack has thirty-two since its second batch of skins (8 Dec):
     skin    a whole-hull finish, painted under the hull's own detail
     wing    art on both wings (a decal on the ship; 'decal' is a profile's)
     trail   the engines' plume
   Each belongs to one pilot, `hull` (the user: one reference render each,
   so they need not be universal). The game draws them from its art file
   (ship-art.js, built from the pack kit); the account owns them here, in
   look_grants, as '<kind>:<id>', and wears them per pilot in the game.
   ========================================================================= */
export const RARITIES = [
  { id: 'common',    n: 'COMMON',    w: 62,  col: '#cbd5e1' },
  { id: 'rare',      n: 'RARE',      w: 28,  col: '#38bdf8' },
  { id: 'epic',      n: 'EPIC',      w: 8.5, col: '#c084fc' },
  { id: 'legendary', n: 'LEGENDARY', w: 1.5, col: '#fbbf24' }
];
export const PACKS = {
  'og-y1':          { n: 'YEAR 1 OG PACK',          size: 3, price: 100, buy: true },
  // floor: its last slot is this rarity or better
  'celebration-y1': { n: 'YEAR 1 CELEBRATION PACK', size: 3, price: null, buy: false, floor: 'rare' }
};
export const DUPE_REFUND = 15;   // VOID CREDITS, for a slot the set has nothing left to give

const L = (kind, id, n, set, r, hull) => ({ kind, id, n, set, r, hull });
export const SHIP_KINDS = ['skin', 'wing', 'trail'];
export const PACK_ITEMS = [
  // YEAR 1 OG: the year's sectors, its bosses, its firsts
  L('skin',  'og-gunmetal',         'GUNMETAL',            'og-y1',           'common',    'ember'),
  L('skin',  'og-grid',             'THE GRID',            'og-y1',           'common',    'hacker'),
  L('wing',  'og-shard',            'SHARD',               'og-y1',           'common',    'runner'),
  L('wing',  'og-first-flight',     'FIRST FLIGHT',        'og-y1',           'common',    'ember'),
  L('skin',  'og-carbon',           'CARBON',              'og-y1',           'common',    'runner'),
  L('wing',  'og-hazard',           'HAZARD',              'og-y1',           'common',    'melee'),
  L('trail', 'og-cold-start',       'COLD START',          'og-y1',           'common',    'runner'),
  L('skin',  'og-warden',           'THE WARDEN',          'og-y1',           'common',    'melee'),
  L('skin',  'og-lancer',           'LANCER',              'og-y1',           'common',    'ember'),
  L('skin',  'og-sentinel',         'SENTINEL',            'og-y1',           'common',    'runner'),
  L('skin',  'og-tripwire',         'TRIPWIRE',            'og-y1',           'common',    'hacker'),
  L('skin',  'og-acid-wash',        'ACID WASH',           'og-y1',           'common',    'melee'),
  L('skin',  'og-foundry',          'THE FOUNDRY',         'og-y1',           'rare',      'ember'),
  L('skin',  'og-hive',             'THE HIVE',            'og-y1',           'rare',      'hacker'),
  L('trail', 'og-forgeheart',       'FORGEHEART',          'og-y1',           'rare',      'ember'),
  L('wing',  'og-one-loop',         'ONE LOOP',            'og-y1',           'rare',      'runner'),
  L('skin',  'og-mirror',           'THE MIRROR',          'og-y1',           'rare',      'runner'),
  L('skin',  'og-broodmother',      'BROODMOTHER',         'og-y1',           'rare',      'melee'),
  L('skin',  'og-shopkeeper',       'THE SHOPKEEPER',      'og-y1',           'rare',      'hacker'),
  L('skin',  'og-wraith',           'WRAITH',              'og-y1',           'rare',      'runner'),
  L('skin',  'og-bookkeeper',       'THE BOOKKEEPER',      'og-y1',           'rare',      'ember'),
  L('skin',  'og-vault',            'THE VAULT',           'og-y1',           'epic',      'hacker'),
  L('skin',  'og-null',             'NULL',                'og-y1',           'epic',      'runner'),
  L('trail', 'og-well',             'THE WELL',            'og-y1',           'epic',      'hacker'),
  L('skin',  'og-fracture',         'THE FRACTURE',        'og-y1',           'epic',      'melee'),
  L('skin',  'og-archivist',        'THE ARCHIVIST',       'og-y1',           'epic',      'melee'),
  L('skin',  'og-the-other',        'THE OTHER',           'og-y1',           'epic',      'hacker'),
  L('skin',  'og-curator',          'THE CURATOR',         'og-y1',           'epic',      'ember'),
  L('skin',  'og-the-void',         'THE VOID',            'og-y1',           'legendary', 'ember'),
  L('skin',  'og-year-one',         'YEAR ONE',            'og-y1',           'legendary', 'runner'),
  L('skin',  'og-unwritten',        'THE UNWRITTEN',       'og-y1',           'legendary', 'runner'),
  L('skin',  'og-amalgam',          'THE AMALGAM',         'og-y1',           'legendary', 'melee'),
  // YEAR 1 CELEBRATION: THE FIRST SNOW
  L('wing',  'cel-snowflake',       'SNOWFLAKE',           'celebration-y1',  'common',    'runner'),
  L('wing',  'cel-present',         'A PRESENT',           'celebration-y1',  'common',    'ember'),
  L('wing',  'cel-puff',            'PUFF',                'celebration-y1',  'common',    'hacker'),
  L('skin',  'cel-frostbite',       'FROSTBITE',           'celebration-y1',  'common',    'melee'),
  L('wing',  'cel-holly',           'HOLLY',               'celebration-y1',  'common',    'melee'),
  L('skin',  'cel-cocoa',           'COCOA',               'celebration-y1',  'common',    'runner'),
  L('trail', 'cel-sleigh-bells',    'SLEIGH BELLS',        'celebration-y1',  'common',    'runner'),
  L('skin',  'cel-evergreen',       'EVERGREEN',           'celebration-y1',  'common',    'hacker'),
  L('skin',  'cel-aurora',          'AURORA',              'celebration-y1',  'rare',      'runner'),
  L('trail', 'cel-campfire',        'THE CAMPFIRE',        'celebration-y1',  'rare',      'ember'),
  L('skin',  'cel-prowler',         'PROWLER',             'celebration-y1',  'rare',      'hacker'),
  L('skin',  'cel-candy-cane',      'CANDY CANE',          'celebration-y1',  'rare',      'ember'),
  L('skin',  'cel-gingerbread',     'GINGERBREAD',         'celebration-y1',  'rare',      'melee'),
  L('trail', 'cel-tinsel',          'TINSEL',              'celebration-y1',  'rare',      'hacker'),
  L('skin',  'cel-wolf',            'WOLF IN STITCHES',    'celebration-y1',  'epic',      'stitches'),
  L('skin',  'cel-first-snow',      'THE FIRST SNOW',      'celebration-y1',  'epic',      'runner'),
  L('skin',  'cel-ugly-sweater',    'UGLY SWEATER',        'celebration-y1',  'epic',      'melee'),
  L('skin',  'cel-wrapped',         'WRAPPED',             'celebration-y1',  'epic',      'hacker'),
  L('skin',  'cel-giant',           'THE GIANT’S EYES',    'celebration-y1',  'legendary', 'runner'),
  L('skin',  'cel-general-frost',   'GENERAL FROST',       'celebration-y1',  'legendary', 'runner')
];
