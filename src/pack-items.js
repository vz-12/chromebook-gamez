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
   rarity by its weight, then any look of that rarity in the set, owned or
   not (never the same look twice in one pack). Two slots a pack.

   DUPLICATES (the user, 9 Dec 2026: "tone down pulls to 2 per pack and turn
   on dupes"). A look the account already holds can come out again. It is
   shown as a DUPLICATE and pays DUPE_CREDITS for its rarity instead: half
   the least it could sell for on the aftermarket (src/market.js, BOUNDS),
   so a duplicate is never worth more than a sale. The odds are shown on
   every pack (the game reads them from here, through /api/packs).

   The looks are SHIP cosmetics (the user, 6-7 Dec 2026), twenty a pack at
   first; the OG pack had thirty-two after its second batch of skins (8 Dec),
   and has two hundred and thirty-two since its third (9 Dec: two hundred
   skins, fifty a pilot, below the first two batches):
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
  'og-y1':          { n: 'YEAR 1 OG PACK',          size: 2, price: 100, buy: true },
  // floor: its last slot is this rarity or better
  'celebration-y1': { n: 'YEAR 1 CELEBRATION PACK', size: 2, price: null, buy: false, floor: 'rare' }
};
// VOID CREDITS a DUPLICATE pays, by its rarity: half the aftermarket's floor for it (src/market.js, BOUNDS)
export const DUPE_CREDITS = { common: 5, rare: 12, epic: 30, legendary: 75 };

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
  /* the third batch (9 Dec 2026): two hundred, twenty collections of ten (ship-art.js, OG3) */
  // GRAND PRIX
  L('skin',  'og-pole-position',   'POLE POSITION',      'og-y1',           'common',    'runner'),
  L('skin',  'og-pit-lane',        'PIT LANE',           'og-y1',           'common',    'ember'),
  L('skin',  'og-slipstream',      'SLIPSTREAM',         'og-y1',           'common',    'hacker'),
  L('skin',  'og-hairpin',         'HAIRPIN',            'og-y1',           'common',    'melee'),
  L('skin',  'og-paddock',         'PADDOCK',            'og-y1',           'rare',      'runner'),
  L('skin',  'og-green-flag',      'GREEN FLAG',         'og-y1',           'common',    'ember'),
  L('skin',  'og-apex',            'APEX',               'og-y1',           'rare',      'hacker'),
  L('skin',  'og-chequered',       'CHEQUERED',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-last-lap',        'LAST LAP',           'og-y1',           'rare',      'runner'),
  L('skin',  'og-podium',          'PODIUM',             'og-y1',           'epic',      'ember'),
  // SQUADRON
  L('skin',  'og-field-grey',      'FIELD GREY',         'og-y1',           'common',    'hacker'),
  L('skin',  'og-olive-drab',      'OLIVE DRAB',         'og-y1',           'common',    'melee'),
  L('skin',  'og-sand-runner',     'SAND RUNNER',        'og-y1',           'common',    'runner'),
  L('skin',  'og-arctic-patrol',   'ARCTIC PATROL',      'og-y1',           'common',    'ember'),
  L('skin',  'og-sea-wolf',        'SEA WOLF',           'og-y1',           'rare',      'hacker'),
  L('skin',  'og-night-watch',     'NIGHT WATCH',        'og-y1',           'common',    'melee'),
  L('skin',  'og-dogfight',        'DOGFIGHT',           'og-y1',           'rare',      'runner'),
  L('skin',  'og-tail-gunner',     'TAIL GUNNER',        'og-y1',           'common',    'ember'),
  L('skin',  'og-wingman',         'WINGMAN',            'og-y1',           'rare',      'hacker'),
  L('skin',  'og-ace',             'ACE',                'og-y1',           'epic',      'melee'),
  // GEMSTONE
  L('skin',  'og-ruby',            'RUBY',               'og-y1',           'common',    'ember'),
  L('skin',  'og-sapphire',        'SAPPHIRE',           'og-y1',           'common',    'runner'),
  L('skin',  'og-emerald',         'EMERALD',            'og-y1',           'rare',      'hacker'),
  L('skin',  'og-amethyst',        'AMETHYST',           'og-y1',           'common',    'melee'),
  L('skin',  'og-topaz',           'TOPAZ',              'og-y1',           'common',    'runner'),
  L('skin',  'og-peridot',         'PERIDOT',            'og-y1',           'common',    'ember'),
  L('skin',  'og-garnet',          'GARNET',             'og-y1',           'rare',      'hacker'),
  L('skin',  'og-jade',            'JADE',               'og-y1',           'rare',      'melee'),
  L('skin',  'og-onyx',            'ONYX',               'og-y1',           'common',    'runner'),
  L('skin',  'og-opal',            'OPAL',               'og-y1',           'legendary', 'ember'),
  // FORGED
  L('skin',  'og-copper',          'COPPER',             'og-y1',           'common',    'melee'),
  L('skin',  'og-bronze',          'BRONZE',             'og-y1',           'common',    'hacker'),
  L('skin',  'og-titanium',        'TITANIUM',           'og-y1',           'common',    'runner'),
  L('skin',  'og-pewter',          'PEWTER',             'og-y1',           'common',    'ember'),
  L('skin',  'og-tungsten',        'TUNGSTEN',           'og-y1',           'common',    'melee'),
  L('skin',  'og-cobalt',          'COBALT',             'og-y1',           'rare',      'hacker'),
  L('skin',  'og-ironclad',        'IRONCLAD',           'og-y1',           'rare',      'runner'),
  L('skin',  'og-rust-bucket',     'RUST BUCKET',        'og-y1',           'rare',      'ember'),
  L('skin',  'og-brass-knuckle',   'BRASS KNUCKLE',      'og-y1',           'common',    'melee'),
  L('skin',  'og-quench',          'QUENCH',             'og-y1',           'epic',      'hacker'),
  // SIGNAL
  L('skin',  'og-night-drive',     'NIGHT DRIVE',        'og-y1',           'common',    'runner'),
  L('skin',  'og-live-wire',       'LIVE WIRE',          'og-y1',           'common',    'ember'),
  L('skin',  'og-afterglow',       'AFTERGLOW',          'og-y1',           'common',    'hacker'),
  L('skin',  'og-blacklight',      'BLACKLIGHT',         'og-y1',           'common',    'melee'),
  L('skin',  'og-strobe',          'STROBE',             'og-y1',           'rare',      'runner'),
  L('skin',  'og-laser-tag',       'LASER TAG',          'og-y1',           'common',    'ember'),
  L('skin',  'og-synthwave',       'SYNTHWAVE',          'og-y1',           'epic',      'hacker'),
  L('skin',  'og-overclock',       'OVERCLOCK',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-high-voltage',    'HIGH VOLTAGE',       'og-y1',           'rare',      'ember'),
  L('skin',  'og-broadcast',       'BROADCAST',          'og-y1',           'common',    'runner'),
  // WEATHER
  L('skin',  'og-squall',          'SQUALL',             'og-y1',           'common',    'hacker'),
  L('skin',  'og-heatwave',        'HEATWAVE',           'og-y1',           'rare',      'melee'),
  L('skin',  'og-fog-bank',        'FOG BANK',           'og-y1',           'common',    'runner'),
  L('skin',  'og-dust-devil',      'DUST DEVIL',         'og-y1',           'common',    'ember'),
  L('skin',  'og-hailstone',       'HAILSTONE',          'og-y1',           'common',    'hacker'),
  L('skin',  'og-monsoon',         'MONSOON',            'og-y1',           'common',    'melee'),
  L('skin',  'og-thunderhead',     'THUNDERHEAD',        'og-y1',           'epic',      'runner'),
  L('skin',  'og-whiteout',        'WHITEOUT',           'og-y1',           'rare',      'ember'),
  L('skin',  'og-cyclone',         'CYCLONE',            'og-y1',           'epic',      'hacker'),
  L('skin',  'og-stormfront',      'STORMFRONT',         'og-y1',           'rare',      'melee'),
  // DEEP SPACE
  L('skin',  'og-red-giant',       'RED GIANT',          'og-y1',           'common',    'ember'),
  L('skin',  'og-white-dwarf',     'WHITE DWARF',        'og-y1',           'common',    'runner'),
  L('skin',  'og-pulsar',          'PULSAR',             'og-y1',           'common',    'hacker'),
  L('skin',  'og-comet-tail',      'COMET TAIL',         'og-y1',           'rare',      'melee'),
  L('skin',  'og-oort-cloud',      'OORT CLOUD',         'og-y1',           'rare',      'ember'),
  L('skin',  'og-dark-matter',     'DARK MATTER',        'og-y1',           'rare',      'ember'),
  L('skin',  'og-quasar',          'QUASAR',             'og-y1',           'epic',      'hacker'),
  L('skin',  'og-event-horizon',   'EVENT HORIZON',      'og-y1',           'epic',      'melee'),
  L('skin',  'og-stardust',        'STARDUST',           'og-y1',           'rare',      'runner'),
  L('skin',  'og-supernova',       'SUPERNOVA',          'og-y1',           'legendary', 'ember'),
  // MAINFRAME
  L('skin',  'og-mainframe',       'MAINFRAME',          'og-y1',           'common',    'hacker'),
  L('skin',  'og-firewall',        'FIREWALL',           'og-y1',           'common',    'melee'),
  L('skin',  'og-backdoor',        'BACKDOOR',           'og-y1',           'common',    'runner'),
  L('skin',  'og-kernel',          'KERNEL',             'og-y1',           'common',    'ember'),
  L('skin',  'og-packet-loss',     'PACKET LOSS',        'og-y1',           'common',    'melee'),
  L('skin',  'og-checksum',        'CHECKSUM',           'og-y1',           'common',    'melee'),
  L('skin',  'og-rootkit',         'ROOTKIT',            'og-y1',           'rare',      'runner'),
  L('skin',  'og-stack-trace',     'STACK TRACE',        'og-y1',           'rare',      'ember'),
  L('skin',  'og-sandbox',         'SANDBOX',            'og-y1',           'rare',      'hacker'),
  L('skin',  'og-zero-day',        'ZERO DAY',           'og-y1',           'epic',      'melee'),
  // WILDLIFE
  L('skin',  'og-viper',           'VIPER',              'og-y1',           'common',    'runner'),
  L('skin',  'og-hornet',          'HORNET',             'og-y1',           'common',    'ember'),
  L('skin',  'og-kingfisher',      'KINGFISHER',         'og-y1',           'common',    'hacker'),
  L('skin',  'og-orca',            'ORCA',               'og-y1',           'common',    'melee'),
  L('skin',  'og-magpie',          'MAGPIE',             'og-y1',           'common',    'runner'),
  L('skin',  'og-moth',            'MOTH',               'og-y1',           'common',    'ember'),
  L('skin',  'og-cobra',           'COBRA',              'og-y1',           'rare',      'hacker'),
  L('skin',  'og-barracuda',       'BARRACUDA',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-manta',           'MANTA',              'og-y1',           'rare',      'runner'),
  L('skin',  'og-firefly',         'FIREFLY',            'og-y1',           'epic',      'ember'),
  // SWEET SHOP
  L('skin',  'og-bubblegum',       'BUBBLEGUM',          'og-y1',           'common',    'hacker'),
  L('skin',  'og-sherbet',         'SHERBET',            'og-y1',           'common',    'melee'),
  L('skin',  'og-mint-chip',       'MINT CHIP',          'og-y1',           'common',    'runner'),
  L('skin',  'og-soda-pop',        'SODA POP',           'og-y1',           'common',    'ember'),
  L('skin',  'og-lemon-drop',      'LEMON DROP',         'og-y1',           'common',    'hacker'),
  L('skin',  'og-liquorice',       'LIQUORICE',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-candy-floss',     'CANDY FLOSS',        'og-y1',           'rare',      'runner'),
  L('skin',  'og-taffy',           'TAFFY',              'og-y1',           'rare',      'ember'),
  L('skin',  'og-gumdrop',         'GUMDROP',            'og-y1',           'common',    'hacker'),
  L('skin',  'og-rock-candy',      'ROCK CANDY',         'og-y1',           'epic',      'melee'),
  // HAZMAT
  L('skin',  'og-caution',         'CAUTION',            'og-y1',           'common',    'runner'),
  L('skin',  'og-high-vis',        'HIGH VIS',           'og-y1',           'common',    'ember'),
  L('skin',  'og-safety-orange',   'SAFETY ORANGE',      'og-y1',           'common',    'hacker'),
  L('skin',  'og-forklift',        'FORKLIFT',           'og-y1',           'common',    'melee'),
  L('skin',  'og-scaffold',        'SCAFFOLD',           'og-y1',           'common',    'runner'),
  L('skin',  'og-rivet',           'RIVET',              'og-y1',           'common',    'ember'),
  L('skin',  'og-quarantine',      'QUARANTINE',         'og-y1',           'rare',      'hacker'),
  L('skin',  'og-biohazard',       'BIOHAZARD',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-containment',     'CONTAINMENT',        'og-y1',           'rare',      'runner'),
  L('skin',  'og-meltdown',        'MELTDOWN',           'og-y1',           'epic',      'ember'),
  // PENTHOUSE
  L('skin',  'og-tuxedo',          'TUXEDO',             'og-y1',           'rare',      'hacker'),
  L('skin',  'og-champagne',       'CHAMPAGNE',          'og-y1',           'common',    'melee'),
  L('skin',  'og-velvet-rope',     'VELVET ROPE',        'og-y1',           'common',    'runner'),
  L('skin',  'og-casino',          'CASINO',             'og-y1',           'common',    'ember'),
  L('skin',  'og-jazz-age',        'JAZZ AGE',           'og-y1',           'common',    'hacker'),
  L('skin',  'og-penthouse',       'PENTHOUSE',          'og-y1',           'common',    'melee'),
  L('skin',  'og-midnight-suit',   'MIDNIGHT SUIT',      'og-y1',           'rare',      'runner'),
  L('skin',  'og-gilded',          'GILDED',             'og-y1',           'epic',      'ember'),
  L('skin',  'og-palace',          'PALACE',             'og-y1',           'rare',      'hacker'),
  L('skin',  'og-high-roller',     'HIGH ROLLER',        'og-y1',           'legendary', 'melee'),
  // THE ELEMENTS
  L('skin',  'og-magma',           'MAGMA',              'og-y1',           'epic',      'melee'),
  L('skin',  'og-glacier',         'GLACIER',            'og-y1',           'rare',      'hacker'),
  L('skin',  'og-tide',            'TIDE',               'og-y1',           'common',    'hacker'),
  L('skin',  'og-gale',            'GALE',               'og-y1',           'common',    'melee'),
  L('skin',  'og-quake',           'QUAKE',              'og-y1',           'common',    'runner'),
  L('skin',  'og-spark',           'SPARK',              'og-y1',           'rare',      'ember'),
  L('skin',  'og-ash',             'ASH',                'og-y1',           'common',    'runner'),
  L('skin',  'og-sulfur',          'SULFUR',             'og-y1',           'rare',      'ember'),
  L('skin',  'og-frostfire',       'FROSTFIRE',          'og-y1',           'rare',      'runner'),
  L('skin',  'og-obsidian',        'OBSIDIAN',           'og-y1',           'epic',      'hacker'),
  // QUARRY
  L('skin',  'og-slate',           'SLATE',              'og-y1',           'common',    'melee'),
  L('skin',  'og-granite',         'GRANITE',            'og-y1',           'common',    'runner'),
  L('skin',  'og-travertine',      'TRAVERTINE',         'og-y1',           'common',    'ember'),
  L('skin',  'og-basalt',          'BASALT',             'og-y1',           'common',    'hacker'),
  L('skin',  'og-sandstone',       'SANDSTONE',          'og-y1',           'common',    'melee'),
  L('skin',  'og-soapstone',       'SOAPSTONE',          'og-y1',           'common',    'runner'),
  L('skin',  'og-malachite',       'MALACHITE',          'og-y1',           'rare',      'ember'),
  L('skin',  'og-lapis',           'LAPIS',              'og-y1',           'epic',      'hacker'),
  L('skin',  'og-quartz',          'QUARTZ',             'og-y1',           'rare',      'melee'),
  L('skin',  'og-alabaster',       'ALABASTER',          'og-y1',           'epic',      'runner'),
  // CAMOUFLAGE
  L('skin',  'og-woodland',        'WOODLAND',           'og-y1',           'common',    'ember'),
  L('skin',  'og-splinter',        'SPLINTER',           'og-y1',           'common',    'hacker'),
  L('skin',  'og-urban',           'URBAN',              'og-y1',           'common',    'melee'),
  L('skin',  'og-dune',            'DUNE',               'og-y1',           'common',    'runner'),
  L('skin',  'og-tundra',          'TUNDRA',             'og-y1',           'common',    'ember'),
  L('skin',  'og-swamp',           'SWAMP',              'og-y1',           'common',    'hacker'),
  L('skin',  'og-nightfall',       'NIGHTFALL',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-reef',            'REEF',               'og-y1',           'rare',      'runner'),
  L('skin',  'og-autumn',          'AUTUMN',             'og-y1',           'rare',      'ember'),
  L('skin',  'og-dazzle',          'DAZZLE',             'og-y1',           'epic',      'hacker'),
  // HERALDRY
  L('skin',  'og-per-pale',        'PER PALE',           'og-y1',           'common',    'runner'),
  L('skin',  'og-per-bend',        'PER BEND',           'og-y1',           'common',    'ember'),
  L('skin',  'og-chevronel',       'CHEVRONEL',          'og-y1',           'common',    'hacker'),
  L('skin',  'og-fess',            'FESS',               'og-y1',           'common',    'melee'),
  L('skin',  'og-chief',           'CHIEF',              'og-y1',           'common',    'runner'),
  L('skin',  'og-bordure',         'BORDURE',            'og-y1',           'common',    'ember'),
  L('skin',  'og-quarterly',       'QUARTERLY',          'og-y1',           'rare',      'hacker'),
  L('skin',  'og-saltire',         'SALTIRE',            'og-y1',           'rare',      'melee'),
  L('skin',  'og-pale',            'PALE',               'og-y1',           'rare',      'runner'),
  L('skin',  'og-bend-sinister',   'BEND SINISTER',      'og-y1',           'legendary', 'ember'),
  // FIRST TEAM
  L('skin',  'og-home-kit',        'HOME KIT',           'og-y1',           'common',    'hacker'),
  L('skin',  'og-away-kit',        'AWAY KIT',           'og-y1',           'common',    'melee'),
  L('skin',  'og-third-kit',       'THIRD KIT',          'og-y1',           'common',    'runner'),
  L('skin',  'og-derby',           'DERBY',              'og-y1',           'common',    'ember'),
  L('skin',  'og-varsity',         'VARSITY',            'og-y1',           'common',    'hacker'),
  L('skin',  'og-keeper',          'KEEPER',             'og-y1',           'common',    'melee'),
  L('skin',  'og-captain',         'CAPTAIN',            'og-y1',           'rare',      'runner'),
  L('skin',  'og-golden-boot',     'GOLDEN BOOT',        'og-y1',           'rare',      'ember'),
  L('skin',  'og-hat-trick',       'HAT TRICK',          'og-y1',           'rare',      'hacker'),
  L('skin',  'og-final-whistle',   'FINAL WHISTLE',      'og-y1',           'epic',      'melee'),
  // THE SEA
  L('skin',  'og-deep-sea',        'DEEP SEA',           'og-y1',           'common',    'runner'),
  L('skin',  'og-coral',           'CORAL',              'og-y1',           'common',    'ember'),
  L('skin',  'og-kelp',            'KELP',               'og-y1',           'common',    'hacker'),
  L('skin',  'og-lagoon',          'LAGOON',             'og-y1',           'common',    'melee'),
  L('skin',  'og-seafoam',         'SEAFOAM',            'og-y1',           'common',    'runner'),
  L('skin',  'og-tidepool',        'TIDEPOOL',           'og-y1',           'common',    'ember'),
  L('skin',  'og-riptide',         'RIPTIDE',            'og-y1',           'rare',      'hacker'),
  L('skin',  'og-shipwreck',       'SHIPWRECK',          'og-y1',           'rare',      'melee'),
  L('skin',  'og-lighthouse',      'LIGHTHOUSE',         'og-y1',           'rare',      'runner'),
  L('skin',  'og-abyss',           'THE ABYSS',          'og-y1',           'epic',      'ember'),
  // ARCADE
  L('skin',  'og-player-one',      'PLAYER ONE',         'og-y1',           'common',    'hacker'),
  L('skin',  'og-player-two',      'PLAYER TWO',         'og-y1',           'common',    'melee'),
  L('skin',  'og-insert-coin',     'INSERT COIN',        'og-y1',           'common',    'runner'),
  L('skin',  'og-extra-life',      'EXTRA LIFE',         'og-y1',           'common',    'ember'),
  L('skin',  'og-combo',           'COMBO',              'og-y1',           'common',    'hacker'),
  L('skin',  'og-continue',        'CONTINUE?',          'og-y1',           'common',    'melee'),
  L('skin',  'og-high-score',      'HIGH SCORE',         'og-y1',           'epic',      'runner'),
  L('skin',  'og-new-record',      'NEW RECORD',         'og-y1',           'rare',      'ember'),
  L('skin',  'og-game-over',       'GAME OVER',          'og-y1',           'rare',      'hacker'),
  L('skin',  'og-perfect',         'PERFECT',            'og-y1',           'legendary', 'melee'),
  // GOLDEN HOUR
  L('skin',  'og-dawn',            'DAWN',               'og-y1',           'common',    'runner'),
  L('skin',  'og-dusk',            'DUSK',               'og-y1',           'common',    'ember'),
  L('skin',  'og-blue-hour',       'BLUE HOUR',          'og-y1',           'common',    'hacker'),
  L('skin',  'og-twilight',        'TWILIGHT',           'og-y1',           'common',    'melee'),
  L('skin',  'og-long-afternoon',  'LONG AFTERNOON',     'og-y1',           'common',    'runner'),
  L('skin',  'og-midsummer',       'MIDSUMMER',          'og-y1',           'common',    'ember'),
  L('skin',  'og-golden-hour',     'GOLDEN HOUR',        'og-y1',           'epic',      'hacker'),
  L('skin',  'og-solstice',        'SOLSTICE',           'og-y1',           'rare',      'melee'),
  L('skin',  'og-equinox',         'EQUINOX',            'og-y1',           'rare',      'runner'),
  L('skin',  'og-zenith',          'ZENITH',             'og-y1',           'legendary', 'hacker'),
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
