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

   The looks are banners, pictures and decals for now, the kinds a profile
   already wears; hull skins can join when they are owned on the server.
   Every name is a working name, and every look draws as the default until
   its art is made (leaderboard/art.js, and the game).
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

const L = (kind, id, n, set, r) => ({ kind, id, n, set, r });
export const PACK_ITEMS = [
  // YEAR 1 OG: the year's sectors, its bosses, its firsts
  L('banner',  'og-grid',        'THE GRID',          'og-y1', 'common'),
  L('picture', 'og-warden',      'THE WARDEN',        'og-y1', 'common'),
  L('decal',   'og-shard',       'SHARD',             'og-y1', 'common'),
  L('decal',   'og-first-flight','FIRST FLIGHT',      'og-y1', 'common'),
  L('banner',  'og-foundry',     'THE FOUNDRY',       'og-y1', 'rare'),
  L('banner',  'og-hive',        'THE HIVE',          'og-y1', 'rare'),
  L('picture', 'og-forgeheart',  'FORGEHEART',        'og-y1', 'rare'),
  L('decal',   'og-one-loop',    'ONE LOOP',          'og-y1', 'rare'),
  L('banner',  'og-vault',       'THE VAULT',         'og-y1', 'epic'),
  L('picture', 'og-broodmother', 'BROODMOTHER',       'og-y1', 'epic'),
  L('picture', 'og-null',        'NULL',              'og-y1', 'epic'),
  L('banner',  'og-the-void',    'THE VOID',          'og-y1', 'legendary'),
  // YEAR 1 CELEBRATION: THE FIRST SNOW
  L('decal',   'cel-snowflake',  'SNOWFLAKE',         'celebration-y1', 'common'),
  L('decal',   'cel-present',    'A PRESENT',         'celebration-y1', 'common'),
  L('picture', 'cel-puff',       'PUFF',              'celebration-y1', 'common'),
  L('banner',  'cel-aurora',     'AURORA',            'celebration-y1', 'rare'),
  L('banner',  'cel-campfire',   'THE CAMPFIRE',      'celebration-y1', 'rare'),
  L('picture', 'cel-prowler',    'PROWLER',           'celebration-y1', 'rare'),
  L('picture', 'cel-wolf',       'WOLF IN STITCHES',  'celebration-y1', 'epic'),
  L('banner',  'cel-first-snow', 'THE FIRST SNOW',    'celebration-y1', 'epic'),
  L('decal',   'cel-giant',      'THE GIANT’S EYES', 'celebration-y1', 'legendary')
];
